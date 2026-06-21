package middleware

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

// extractToken pulls the Bearer token from the Authorization header.
func extractToken(c *fiber.Ctx) (string, bool) {
	authHeader := c.Get("Authorization")
	if authHeader == "" {
		return "", false
	}
	parts := strings.Split(authHeader, " ")
	if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
		return "", false
	}
	return parts[1], true
}

func RequireAuth(sb *supabase.Client) fiber.Handler {
	return func(c *fiber.Ctx) error {
		token, ok := extractToken(c)
		if !ok {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"message": "Akses ditolak: Token tidak ditemukan",
			})
		}

		if err := sb.VerifyToken(token); err != nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"message": "Akses ditolak: Token tidak valid atau sudah kadaluarsa",
			})
		}

		return c.Next()
	}
}

// RequireAdmin verifies the JWT AND checks that the user's role in the database
// is ADMIN or SUPER ADMIN. Tampering localStorage has zero effect here —
// the role is always fetched fresh from the database using the service key.
func RequireAdmin(sb *supabase.Client) fiber.Handler {
	return func(c *fiber.Ctx) error {
		token, ok := extractToken(c)
		if !ok {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"message": "Akses ditolak: Token tidak ditemukan",
			})
		}

		user, err := sb.GetUserFromToken(token)
		if err != nil {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"success": false,
				"message": "Akses ditolak: Token tidak valid",
			})
		}

		if user.Role != "ADMIN" && user.Role != "SUPER ADMIN" {
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"success": false,
				"message": "Akses ditolak: Hak akses tidak mencukupi",
			})
		}

		// Store verified user info for downstream handlers
		c.Locals("user", user)
		return c.Next()
	}
}
