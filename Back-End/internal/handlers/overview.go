package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type OverviewHandler struct {
	sb *supabase.Client
}

func NewOverviewHandler(sb *supabase.Client) *OverviewHandler {
	return &OverviewHandler{sb: sb}
}

// GetStats returns a combined stats payload for the Overview dashboard.
// Protected by RequireAuth middleware — only logged-in admins can access it.
func (h *OverviewHandler) GetStats(c *fiber.Ctx) error {
	var (
		wg sync.WaitGroup

		slotData          []map[string]interface{}
		liveSessionData   []map[string]interface{}
		masukTodayData    []map[string]interface{}
		keluarTodayData   []map[string]interface{}
		financeData       []map[string]interface{}
		userData       []map[string]interface{}
		gateLogData    []map[string]interface{}
		recentSessions []map[string]interface{}

		errSlot, errLiveSession, errMasukToday, errKeluarToday, errFinance, errUser, errGate, errRecent error
	)

	loc, _ := time.LoadLocation("Asia/Jakarta")
	now := time.Now().In(loc)
	// Rentang hari ini (00:00 - 00:00 besok) di WIB, dikonversi ke UTC untuk query
	startOfToday := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, loc)
	endOfToday := startOfToday.Add(24 * time.Hour)
	startOfTodayUTC := startOfToday.UTC().Format(time.RFC3339)
	endOfTodayUTC := endOfToday.UTC().Format(time.RFC3339)

	// --- Slot stats ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "parking_slots?select=status", nil)
		if err != nil {
			errSlot = err
			return
		}
		errSlot = json.Unmarshal(b, &slotData)
	}()

	// --- Live session stats (aktif + pending) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := "parking_sessions?select=status&status=in.(aktif,pending)"
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			errLiveSession = err
			return
		}
		errLiveSession = json.Unmarshal(b, &liveSessionData)
	}()

	// --- Kendaraan masuk hari ini (berdasarkan entry_time) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf("parking_sessions?select=session_id&entry_time=gte.%s&entry_time=lt.%s", startOfTodayUTC, endOfTodayUTC)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			errMasukToday = err
			return
		}
		errMasukToday = json.Unmarshal(b, &masukTodayData)
	}()

	// --- Kendaraan keluar / sesi selesai hari ini (berdasarkan exit_time) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf("parking_sessions?select=session_id&status=eq.selesai&exit_time=gte.%s&exit_time=lt.%s", startOfTodayUTC, endOfTodayUTC)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			errKeluarToday = err
			return
		}
		errKeluarToday = json.Unmarshal(b, &keluarTodayData)
	}()

	// --- Finance stats (today) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf("transactions?select=transaction_type,amount,status,created_at&status=eq.success&created_at=gte.%s", startOfTodayUTC)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			errFinance = err
			return
		}
		errFinance = json.Unmarshal(b, &financeData)
	}()

	// --- Total registered users ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet, "users?select=user_id", nil)
		if err != nil {
			errUser = err
			return
		}
		errUser = json.Unmarshal(b, &userData)
	}()

	// --- Recent gate logs (last 10) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet,
			"gate_logs?select=log_id,plate_number,event_type,created_at,gates(gate_name)&order=created_at.desc&limit=10",
			nil)
		if err != nil {
			errGate = err
			return
		}
		errGate = json.Unmarshal(b, &gateLogData)
	}()

	// --- Recent active sessions (last 5) ---
	wg.Add(1)
	go func() {
		defer wg.Done()
		b, err := h.sb.DoReq(http.MethodGet,
			"parking_sessions?select=session_id,entry_time,vehicles(plate_number),parking_locations(name)&status=eq.aktif&order=entry_time.desc&limit=5",
			nil)
		if err != nil {
			errRecent = err
			return
		}
		errRecent = json.Unmarshal(b, &recentSessions)
	}()

	wg.Wait()

	// Collect any errors
	for _, e := range []error{errSlot, errLiveSession, errMasukToday, errKeluarToday, errFinance, errUser, errGate, errRecent} {
		if e != nil {
			return c.Status(500).JSON(fiber.Map{"success": false, "message": e.Error()})
		}
	}

	// --- Compute slot stats ---
	slots := fiber.Map{"total": 0, "tersedia": 0, "ditempati": 0, "perbaikan": 0}
	total, tersedia, ditempati, perbaikan := 0, 0, 0, 0
	for _, s := range slotData {
		total++
		switch s["status"] {
		case "TERSEDIA":
			tersedia++
		case "DITEMPATI":
			ditempati++
		case "PERBAIKAN":
			perbaikan++
		}
	}
	slots = fiber.Map{"total": total, "tersedia": tersedia, "ditempati": ditempati, "perbaikan": perbaikan}

	// --- Compute session stats ---
	aktif, pending := 0, 0
	for _, s := range liveSessionData {
		status, _ := s["status"].(string)
		switch status {
		case "aktif":
			aktif++
		case "pending":
			pending++
		}
	}

	masuk := len(masukTodayData)
	keluar := len(keluarTodayData)
	selesai := len(keluarTodayData)

	sessions := fiber.Map{
		"aktif":            aktif,
		"pending":          pending,
		"masuk_hari_ini":   masuk,
		"keluar_hari_ini":  keluar,
		"selesai_hari_ini": selesai,
	}

	// --- Compute finance stats ---
	var pendapatanParkir, totalTopUp float64
	hourlyIncome := make([]float64, 24)

	for _, t := range financeData {
		txType, _ := t["transaction_type"].(string)
		var amount float64
		if amtFloat, ok := t["amount"].(float64); ok {
			amount = amtFloat
		} else if amtStr, ok := t["amount"].(string); ok {
			fmt.Sscanf(amtStr, "%f", &amount)
		}
		
		switch txType {
		case "payment":
			pendapatanParkir += amount
			if ctStr, ok := t["created_at"].(string); ok {
				if ct, err := time.Parse(time.RFC3339, ctStr); err == nil {
					hour := ct.In(loc).Hour()
					if hour >= 0 && hour < 24 {
						hourlyIncome[hour] += amount
					}
				}
			}
		case "top_up":
			totalTopUp += amount
		}
	}

	finance := fiber.Map{
		"pendapatan_parkir": pendapatanParkir,
		"total_top_up":      totalTopUp,
		"hourly_income":     hourlyIncome,
	}

	return c.JSON(fiber.Map{
		"success":            true,
		"slots":              slots,
		"sessions":           sessions,
		"finance":            finance,
		"total_users":        len(userData),
		"recent_gate_logs":   gateLogData,
		"recent_sessions":    recentSessions,
	})
}
