package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type MeHandler struct {
	sb *supabase.Client
}

func NewMeHandler(sb *supabase.Client) *MeHandler {
	return &MeHandler{sb: sb}
}

// GetMe verifies the JWT and returns the real user identity + role from the database.
// The frontend uses this to set role state — localStorage cannot spoof this.
func (h *MeHandler) GetMe(c *fiber.Ctx) error {
	authHeader := c.Get("Authorization")
	parts := strings.Split(authHeader, " ")
	if len(parts) != 2 {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"success": false,
			"message": "Token tidak ditemukan",
		})
	}

	user, err := h.sb.GetUserFromToken(parts[1])
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"success": false,
			"message": "Token tidak valid",
		})
	}

	return c.JSON(fiber.Map{
		"success": true,
		"user":    user,
	})
}
