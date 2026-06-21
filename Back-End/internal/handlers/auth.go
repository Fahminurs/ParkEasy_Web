package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type AuthHandler struct {
	sb *supabase.Client
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func NewAuthHandler(sb *supabase.Client) *AuthHandler {
	return &AuthHandler{sb: sb}
}

func (h *AuthHandler) Login(c *fiber.Ctx) error {
	var req loginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"success": false,
			"message": "Format request tidak valid",
		})
	}

	req.Email = strings.TrimSpace(req.Email)
	if req.Email == "" || req.Password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"success": false,
			"message": "Email dan password wajib diisi",
		})
	}

	authResult, role, err := h.sb.Login(req.Email, req.Password)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"success": false,
			"message": "Email atau password salah",
		})
	}

	return c.JSON(fiber.Map{
		"success": true,
		"message": "Login berhasil",
		"data": fiber.Map{
			"user": fiber.Map{
				"id":    authResult.User.ID,
				"email": authResult.User.Email,
				"role":  role,
			},
			"session": fiber.Map{
				"access_token":  authResult.AccessToken,
				"refresh_token": authResult.RefreshToken,
			},
		},
	})
}
