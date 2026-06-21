package supabase

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"park-easy-backend/internal/config"
)

type Client struct {
	url        string
	anonKey    string
	serviceKey string
	httpClient *http.Client
}

type loginResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	User         struct {
		ID    string `json:"id"`
		Email string `json:"email"`
	} `json:"user"`
}

type roleRow struct {
	Role      string `json:"role"`
	FullName  string `json:"full_name"`
	Email     string `json:"email"`
	UserID    string `json:"user_id"`
	AvatarURL string `json:"avatar_url"`
}

// UserInfo holds the verified user identity and role from the database.
type UserInfo struct {
	UserID    string `json:"user_id"`
	Email     string `json:"email"`
	FullName  string `json:"full_name"`
	Role      string `json:"role"`
	AvatarURL string `json:"avatar_url"`
}

func NewClient(cfg config.Config) *Client {
	return &Client{
		url:        strings.TrimRight(cfg.SupabaseURL, "/"),
		anonKey:    cfg.SupabaseAnonKey,
		serviceKey: cfg.SupabaseServiceKey,
		httpClient: &http.Client{Timeout: 15 * time.Second},
	}
}

func (c *Client) Login(email, password string) (loginResponse, string, error) {
	payload := map[string]string{
		"email":    email,
		"password": password,
	}
	body, _ := json.Marshal(payload)

	req, err := http.NewRequest(http.MethodPost, c.url+"/auth/v1/token?grant_type=password", bytes.NewBuffer(body))
	if err != nil {
		return loginResponse{}, "", err
	}
	req.Header.Set("apikey", c.anonKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return loginResponse{}, "", err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return loginResponse{}, "", fmt.Errorf("auth failed: %s", string(respBody))
	}

	var auth loginResponse
	if err := json.Unmarshal(respBody, &auth); err != nil {
		return loginResponse{}, "", err
	}

	role, err := c.getUserRole(auth.User.ID)
	if err != nil || role == "" {
		role = "USER"
	}

	return auth, role, nil
}

func (c *Client) getUserInfo(userID string) (UserInfo, error) {
	queryURL := fmt.Sprintf(
		"%s/rest/v1/users?select=user_id,full_name,email,role,avatar_url&user_id=eq.%s&limit=1",
		c.url, url.QueryEscape(userID),
	)
	req, err := http.NewRequest(http.MethodGet, queryURL, nil)
	if err != nil {
		return UserInfo{}, err
	}
	req.Header.Set("apikey", c.serviceKey)
	req.Header.Set("Authorization", "Bearer "+c.serviceKey)
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return UserInfo{}, err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return UserInfo{}, fmt.Errorf("user query failed: %s", string(respBody))
	}

	var rows []roleRow
	if err := json.Unmarshal(respBody, &rows); err != nil || len(rows) == 0 {
		return UserInfo{}, fmt.Errorf("user not found")
	}

	return UserInfo{
		UserID:    rows[0].UserID,
		Email:     rows[0].Email,
		FullName:  rows[0].FullName,
		Role:      strings.ToUpper(rows[0].Role),
		AvatarURL: rows[0].AvatarURL,
	}, nil
}

func (c *Client) getUserRole(userID string) (string, error) {
	info, err := c.getUserInfo(userID)
	if err != nil {
		return "USER", err
	}
	return info.Role, nil
}

// GetUserFromToken verifies the JWT with Supabase Auth and returns the user's
// real role from the public.users table. This cannot be spoofed via localStorage.
func (c *Client) GetUserFromToken(token string) (UserInfo, error) {
	// 1. Verify token and get auth user ID from Supabase
	req, err := http.NewRequest(http.MethodGet, c.url+"/auth/v1/user", nil)
	if err != nil {
		return UserInfo{}, err
	}
	req.Header.Set("apikey", c.anonKey)
	req.Header.Set("Authorization", "Bearer "+token)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return UserInfo{}, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return UserInfo{}, fmt.Errorf("invalid token")
	}

	var authUser struct {
		ID    string `json:"id"`
		Email string `json:"email"`
	}
	body, _ := io.ReadAll(resp.Body)
	if err := json.Unmarshal(body, &authUser); err != nil || authUser.ID == "" {
		return UserInfo{}, fmt.Errorf("failed to parse auth user")
	}

	// 2. Fetch real role from public.users using service key (tamper-proof)
	return c.getUserInfo(authUser.ID)
}


// CreateAuthUser creates a new user in Supabase Auth via the Admin API.
// Returns the new auth user ID.
func (c *Client) CreateAuthUser(email, password string) (string, error) {
	payload := map[string]interface{}{
		"email":    email,
		"password": password,
		"email_confirm": true, // auto-confirm email so user can login immediately
	}
	body, _ := json.Marshal(payload)

	req, err := http.NewRequest(http.MethodPost, c.url+"/auth/v1/admin/users", bytes.NewBuffer(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("apikey", c.serviceKey)
	req.Header.Set("Authorization", "Bearer "+c.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return "", fmt.Errorf("gagal membuat akun auth: %s", string(respBody))
	}

	var result struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(respBody, &result); err != nil {
		return "", fmt.Errorf("gagal parse response auth: %s", string(respBody))
	}
	return result.ID, nil
}

func (c *Client) DoReq(method, path string, body []byte) ([]byte, error) {
	fullURL := fmt.Sprintf("%s/rest/v1/%s", c.url, path)
	var bodyReader io.Reader
	if body != nil {
		bodyReader = bytes.NewBuffer(body)
	}

	req, err := http.NewRequest(method, fullURL, bodyReader)
	if err != nil {
		return nil, err
	}

	req.Header.Set("apikey", c.serviceKey)
	req.Header.Set("Authorization", "Bearer "+c.serviceKey)
	req.Header.Set("Content-Type", "application/json")
	if method == http.MethodPatch || method == http.MethodPost {
		req.Header.Set("Prefer", "return=representation")
	}

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("request failed [%d]: %s", resp.StatusCode, string(respBody))
	}

	return respBody, nil
}

func (c *Client) VerifyToken(token string) error {
	req, err := http.NewRequest(http.MethodGet, c.url+"/auth/v1/user", nil)
	if err != nil {
		return err
	}
	req.Header.Set("apikey", c.anonKey)
	req.Header.Set("Authorization", "Bearer "+token)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("invalid token")
	}
	return nil
}

// UpdateAuthUserPassword updates the password of an existing user in Supabase Auth via Admin API.
func (c *Client) UpdateAuthUserPassword(authID, newPassword string) error {
	payload := map[string]interface{}{
		"password": newPassword,
	}
	body, _ := json.Marshal(payload)

	req, err := http.NewRequest(http.MethodPut, c.url+"/auth/v1/admin/users/"+authID, bytes.NewBuffer(body))
	if err != nil {
		return err
	}
	req.Header.Set("apikey", c.serviceKey)
	req.Header.Set("Authorization", "Bearer "+c.serviceKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 400 {
		return fmt.Errorf("gagal mereset kata sandi: %s", string(respBody))
	}

	return nil
}
