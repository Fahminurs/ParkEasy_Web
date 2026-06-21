package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type UserManagementHandler struct {
	sb *supabase.Client
}

func NewUserManagementHandler(sb *supabase.Client) *UserManagementHandler {
	return &UserManagementHandler{sb: sb}
}

// GetUsers returns all users with their wallet balance, vehicles, and session count.
func (h *UserManagementHandler) GetUsers(c *fiber.Ctx) error {
	var (
		wg           sync.WaitGroup
		usersRaw     []map[string]interface{}
		walletsRaw   []map[string]interface{}
		vehiclesRaw  []map[string]interface{}
		sessionsRaw  []map[string]interface{}
		errU, errW, errV, errS error
	)

	wg.Add(4)
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "users?select=user_id,full_name,email,phone,role,is_frozen,created_at&role=eq.USER&order=created_at.desc", nil)
		if err != nil { errU = err; return }
		errU = json.Unmarshal(b, &usersRaw)
	}()
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "wallets?select=user_id,balance", nil)
		if err != nil { errW = err; return }
		errW = json.Unmarshal(b, &walletsRaw)
	}()
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "vehicles?select=user_id,plate_number,vehicle_name,is_active", nil)
		if err != nil { errV = err; return }
		errV = json.Unmarshal(b, &vehiclesRaw)
	}()
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "parking_sessions?select=user_id,status", nil)
		if err != nil { errS = err; return }
		errS = json.Unmarshal(b, &sessionsRaw)
	}()
	wg.Wait()

	for _, e := range []error{errU, errW, errV, errS} {
		if e != nil {
			return c.Status(500).JSON(fiber.Map{"success": false, "message": e.Error()})
		}
	}

	// Build lookup maps
	walletByUser := map[string]float64{}
	for _, w := range walletsRaw {
		uid, _ := w["user_id"].(string)
		bal := toFloat(w["balance"])
		walletByUser[uid] = bal
	}

	platesByUser := map[string][]string{}
	for _, v := range vehiclesRaw {
		uid, _ := v["user_id"].(string)
		plate, _ := v["plate_number"].(string)
		platesByUser[uid] = append(platesByUser[uid], plate)
	}

	sessionsByUser := map[string]int{}
	for _, s := range sessionsRaw {
		uid, _ := s["user_id"].(string)
		sessionsByUser[uid]++
	}

	// Merge
	result := make([]fiber.Map, 0, len(usersRaw))
	for _, u := range usersRaw {
		uid, _ := u["user_id"].(string)
		plates := platesByUser[uid]
		if plates == nil {
			plates = []string{}
		}
		status := "AKTIF"
		if frozen, ok := u["is_frozen"].(bool); ok && frozen {
			status = "DIBEKUKAN"
		}
		result = append(result, fiber.Map{
			"user_id":  uid,
			"name":     u["full_name"],
			"email":    u["email"],
			"phone":    u["phone"],
			"role":     u["role"],
			"status":   status,
			"wallet":   walletByUser[uid],
			"plates":   plates,
			"sessions": sessionsByUser[uid],
			"joined":   u["created_at"],
		})
	}

	return c.JSON(fiber.Map{"success": true, "data": result, "total": len(result)})
}

func toFloat(v interface{}) float64 {
	switch val := v.(type) {
	case float64:
		return val
	case string:
		var f float64
		fmt.Sscanf(val, "%f", &f)
		return f
	}
	return 0
}

func (h *UserManagementHandler) ToggleFreezeUser(c *fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "id required"})
	}

	var req struct {
		IsFrozen bool `json:"is_frozen"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "invalid body"})
	}

	body, _ := json.Marshal(map[string]bool{"is_frozen": req.IsFrozen})
	_, err := h.sb.DoReq(http.MethodPatch, "users?user_id=eq."+id, body)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	// also log activity if needed
	return c.JSON(fiber.Map{"success": true, "message": "Status entitas diperbarui"})
}

func (h *UserManagementHandler) ResetPassword(c *fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "id required"})
	}

	var req struct {
		Password string `json:"password"`
	}
	if err := c.BodyParser(&req); err != nil || req.Password == "" {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "Password baru diperlukan"})
	}

	err := h.sb.UpdateAuthUserPassword(id, req.Password)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	return c.JSON(fiber.Map{"success": true, "message": "Kata sandi berhasil direset"})
}
