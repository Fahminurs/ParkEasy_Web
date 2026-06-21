package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type NotificationHandler struct {
	sb *supabase.Client
}

func NewNotificationHandler(sb *supabase.Client) *NotificationHandler {
	return &NotificationHandler{sb: sb}
}

// GetNotifications returns unread notifications for the admin panel (broadcast + personal).
// Query: ?limit=20&unread_only=true
func (h *NotificationHandler) GetNotifications(c *fiber.Ctx) error {
	limit := c.Query("limit", "20")
	unreadOnly := c.Query("unread_only", "false")

	path := "notifications?select=notification_id,title,message,type,source_table,source_id,is_read,created_at&order=created_at.desc&limit=" + limit
	if unreadOnly == "true" {
		path += "&is_read=eq.false"
	}

	b, err := h.sb.DoReq(http.MethodGet, path, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	var notifs []map[string]interface{}
	if err := json.Unmarshal(b, &notifs); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	// Count unread
	unreadCount := 0
	for _, n := range notifs {
		if read, ok := n["is_read"].(bool); ok && !read {
			unreadCount++
		}
	}

	return c.JSON(fiber.Map{
		"success":       true,
		"notifications": notifs,
		"unread_count":  unreadCount,
	})
}

// MarkAsRead marks a single notification as read.
func (h *NotificationHandler) MarkAsRead(c *fiber.Ctx) error {
	id := c.Params("id")
	payload, _ := json.Marshal(map[string]interface{}{"is_read": true})

	_, err := h.sb.DoReq(http.MethodPatch, "notifications?notification_id=eq."+id, payload)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	return c.JSON(fiber.Map{"success": true})
}

// MarkAllAsRead marks all unread notifications as read.
func (h *NotificationHandler) MarkAllAsRead(c *fiber.Ctx) error {
	payload, _ := json.Marshal(map[string]interface{}{"is_read": true})

	_, err := h.sb.DoReq(http.MethodPatch, "notifications?is_read=eq.false", payload)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	return c.JSON(fiber.Map{"success": true})
}

// CreateNotification allows internal/automated systems to insert a notification.
// Body: { title, message, type, source_table, source_id }
func (h *NotificationHandler) CreateNotification(c *fiber.Ctx) error {
	body := c.Body()
	resp, err := h.sb.DoReq(http.MethodPost, "notifications", body)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	var result []map[string]interface{}
	json.Unmarshal(resp, &result)
	return c.Status(201).JSON(fiber.Map{"success": true, "data": result})
}
