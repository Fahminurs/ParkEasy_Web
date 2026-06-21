package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type SettingsHandler struct {
	sb *supabase.Client
}

func NewSettingsHandler(sb *supabase.Client) *SettingsHandler {
	return &SettingsHandler{sb: sb}
}

// GetAdmins fetches all users with role ADMIN or OPERATOR
func (h *SettingsHandler) GetAdmins(c *fiber.Ctx) error {
	resp, err := h.sb.DoReq(http.MethodGet, "users?role=in.(ADMIN,OPERATOR)", nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	var admins []map[string]interface{}
	if err := json.Unmarshal(resp, &admins); err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Failed to parse admins"})
	}

	return c.JSON(admins)
}

// CreateAdmin creates a new admin/operator account in Supabase Auth then inserts into public.users.
func (h *SettingsHandler) CreateAdmin(c *fiber.Ctx) error {
	var req struct {
		FullName string `json:"full_name"`
		Email    string `json:"email"`
		Password string `json:"password"`
		Role     string `json:"role"`
	}

	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"error": "Request tidak valid"})
	}

	// Basic validation
	if req.Email == "" || req.Password == "" || req.FullName == "" {
		return c.Status(400).JSON(fiber.Map{"error": "Nama, surel, dan password wajib diisi"})
	}
	if len(req.Password) < 6 {
		return c.Status(400).JSON(fiber.Map{"error": "Password minimal 6 karakter"})
	}

	// 1. Create auth user in Supabase Auth (so they can actually login)
	authID, err := h.sb.CreateAuthUser(req.Email, req.Password)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Gagal membuat akun: " + err.Error()})
	}

	// 2. Insert into public.users table with the same UUID from auth
	role := req.Role
	if role == "" {
		role = "OPERATOR"
	}

	userPayload, _ := json.Marshal(map[string]interface{}{
		"user_id":   authID,
		"full_name": req.FullName,
		"email":     req.Email,
		"role":      role,
	})

	resp, err := h.sb.DoReq(http.MethodPost, "users", userPayload)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": "Akun auth dibuat tapi gagal simpan profil: " + err.Error()})
	}

	var result []map[string]interface{}
	json.Unmarshal(resp, &result)
	return c.Status(201).JSON(fiber.Map{"success": true, "data": result})
}

// UpdateAdmin updates an existing admin user
func (h *SettingsHandler) UpdateAdmin(c *fiber.Ctx) error {
	id := c.Params("id")
	body := c.Body()
	resp, err := h.sb.DoReq(http.MethodPatch, "users?user_id=eq."+id, body)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	var result []map[string]interface{}
	json.Unmarshal(resp, &result)
	return c.JSON(result)
}

// DeleteAdmin deletes an admin user
func (h *SettingsHandler) DeleteAdmin(c *fiber.Ctx) error {
	id := c.Params("id")
	_, err := h.sb.DoReq(http.MethodDelete, "users?user_id=eq."+id, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"error": err.Error()})
	}

	return c.SendStatus(200)
}
