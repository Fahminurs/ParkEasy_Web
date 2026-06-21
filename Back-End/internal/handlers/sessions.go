package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type SessionsHandler struct {
	sb *supabase.Client
}

func NewSessionsHandler(sb *supabase.Client) *SessionsHandler {
	return &SessionsHandler{sb: sb}
}

// GetSessions returns all parking sessions with vehicle and slot info.
func (h *SessionsHandler) GetSessions(c *fiber.Ctx) error {
	loc, _ := time.LoadLocation("Asia/Jakarta")

	b, err := h.sb.DoReq(http.MethodGet,
		"parking_sessions?select=session_id,status,entry_time,exit_time,duration_hours,total_price,created_at,photo_in_crop,photo_in_processed,photo_out_crop,photo_out_processed,vehicles(plate_number),parking_locations(name)&order=created_at.desc&limit=200",
		nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	var sessions []map[string]interface{}
	if err := json.Unmarshal(b, &sessions); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	// Transform for frontend consumption
	result := make([]fiber.Map, 0, len(sessions))
	for _, s := range sessions {
		plate := "-"
		if v, ok := s["vehicles"].(map[string]interface{}); ok {
			plate, _ = v["plate_number"].(string)
		}
		zone := "-"
		slotCode := "-"
		if loc, ok := s["parking_locations"].(map[string]interface{}); ok {
			zone, _ = loc["name"].(string)
		}

		entryTime := "-"
		if et, ok := s["entry_time"].(string); ok && et != "" {
			if t, err := time.Parse(time.RFC3339, et); err == nil {
				entryTime = t.In(loc).Format("15:04:05 WIB")
			}
		}

		duration := "-"
		if dh, ok := s["duration_hours"].(float64); ok && dh > 0 {
			duration = fmt.Sprintf("%dh %dm", int(dh), 0)
		} else if s["entry_time"] != nil && s["exit_time"] == nil {
			// Sesi aktif: hitung secara real-time
			if et, ok := s["entry_time"].(string); ok {
				if t, err := time.Parse(time.RFC3339, et); err == nil {
					dur := time.Since(t)
					h := int(dur.Hours())
					m := int(dur.Minutes()) % 60
					duration = fmt.Sprintf("%dh %dm", h, m)
				}
			}
		}

		statusRaw, _ := s["status"].(string)
		status := "PARKIR"
		switch statusRaw {
		case "aktif":
			status = "PARKIR"
		case "selesai":
			status = "SELESAI"
		case "batal":
			status = "DIBATALKAN"
		case "pending":
			status = "MENUNGGU"
		}

		result = append(result, fiber.Map{
			"id":                  s["session_id"],
			"plate":               plate,
			"entryTime":           entryTime,
			"duration":            duration,
			"status":              status,
			"zone":                zone,
			"slot":                slotCode,
			"totalPrice":          s["total_price"],
			"photoInCrop":         s["photo_in_crop"],
			"photoInProcessed":    s["photo_in_processed"],
			"photoOutCrop":        s["photo_out_crop"],
			"photoOutProcessed":   s["photo_out_processed"],
		})
	}

	return c.JSON(fiber.Map{"success": true, "data": result})
}
