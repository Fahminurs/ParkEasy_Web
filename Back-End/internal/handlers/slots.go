package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type SlotsHandler struct {
	sb *supabase.Client
}

func NewSlotsHandler(sb *supabase.Client) *SlotsHandler {
	return &SlotsHandler{sb: sb}
}

// GetSlots returns all parking slots with current status.
func (h *SlotsHandler) GetSlots(c *fiber.Ctx) error {
	b, err := h.sb.DoReq(http.MethodGet,
		"parking_slots?select=slot_id,slot_code,status,updated_at&order=slot_code.asc",
		nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	var slots []map[string]interface{}
	if err := json.Unmarshal(b, &slots); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	// Note: parking_sessions no longer maps to specific parking_slots,
	// so we cannot reliably fetch plate numbers per slot.
	for _, slot := range slots {
		slot["plate"] = "-"
	}

	return c.JSON(fiber.Map{"success": true, "data": slots})
}

// GetZones returns a dummy empty list (parking_zones table no longer exists).
// Kept for backward compatibility with any existing route.
func (h *SlotsHandler) GetZones(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{"success": true, "data": []interface{}{}})
}

// UpdateSlotStatus updates a slot's status (TERSEDIA / PERBAIKAN only).
func (h *SlotsHandler) UpdateSlotStatus(c *fiber.Ctx) error {
	slotID := c.Params("id")
	var body map[string]string
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "invalid body"})
	}
	status, ok := body["status"]
	if !ok || (status != "TERSEDIA" && status != "PERBAIKAN") {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "status harus TERSEDIA atau PERBAIKAN"})
	}

	payload := map[string]string{"status": status}
	payloadBytes, _ := json.Marshal(payload)
	b, err := h.sb.DoReq(http.MethodPatch,
		"parking_slots?slot_id=eq."+slotID,
		payloadBytes)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	return c.JSON(fiber.Map{"success": true, "data": string(b)})
}

// CreateSlot creates a new parking slot.
func (h *SlotsHandler) CreateSlot(c *fiber.Ctx) error {
	var body map[string]interface{}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "invalid body"})
	}

	if _, ok := body["slot_code"]; !ok {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "slot_code is required"})
	}

	// Add default status
	body["status"] = "TERSEDIA"

	payloadBytes, _ := json.Marshal(body)
	b, err := h.sb.DoReq(http.MethodPost, "parking_slots", payloadBytes)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	return c.Status(201).JSON(fiber.Map{"success": true, "data": string(b)})
}

// EditSlot updates a slot's code.
func (h *SlotsHandler) EditSlot(c *fiber.Ctx) error {
	slotID := c.Params("id")
	var body map[string]interface{}
	if err := c.BodyParser(&body); err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "invalid body"})
	}

	if _, ok := body["slot_code"]; !ok {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "slot_code is required"})
	}

	payloadBytes, _ := json.Marshal(body)
	b, err := h.sb.DoReq(http.MethodPatch, "parking_slots?slot_id=eq."+slotID, payloadBytes)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	return c.JSON(fiber.Map{"success": true, "data": string(b)})
}

// DeleteSlots deletes multiple slots by their IDs.
func (h *SlotsHandler) DeleteSlots(c *fiber.Ctx) error {
	var req struct {
		SlotIDs []string `json:"slot_ids"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "invalid body"})
	}
	if len(req.SlotIDs) == 0 {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "slot_ids is required"})
	}

	// Supabase REST API doesn't support an easy `IN` list in a single DELETE without proper URL construction
	// We'll construct a comma-separated list of IDs for the `in` operator.
	idsStr := ""
	for i, id := range req.SlotIDs {
		if i > 0 {
			idsStr += ","
		}
		idsStr += id
	}

	_, err := h.sb.DoReq(http.MethodDelete, "parking_slots?slot_id=in.("+idsStr+")", nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	return c.JSON(fiber.Map{"success": true, "message": "slots deleted successfully"})
}

