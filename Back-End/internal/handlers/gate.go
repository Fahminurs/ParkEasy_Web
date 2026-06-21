package handlers

import (
	"fmt"
	"net/http"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type GateHandler struct {
	sb *supabase.Client
}

func NewGateHandler(sb *supabase.Client) *GateHandler {
	return &GateHandler{sb: sb}
}

func (h *GateHandler) GetGateLogs(c *fiber.Ctx) error {
	limit := c.QueryInt("limit", 5)
	offset := c.QueryInt("offset", 0)

	path := fmt.Sprintf("gate_logs?select=log_id,plate_number,event_type,created_at,gates(gate_name)&order=created_at.desc&limit=%d&offset=%d", limit, offset)
	
	b, err := h.sb.DoReq(http.MethodGet, path, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	c.Set("Content-Type", "application/json")
	return c.Send(b)
}
