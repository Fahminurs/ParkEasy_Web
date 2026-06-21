package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type SearchHandler struct {
	sb *supabase.Client
}

func NewSearchHandler(sb *supabase.Client) *SearchHandler {
	return &SearchHandler{sb: sb}
}

type SearchResult struct {
	Category   string `json:"category"`
	Icon       string `json:"icon"`       // "session" | "user" | "vehicle" | "slot"
	ID         string `json:"id"`
	Title      string `json:"title"`
	Subtitle   string `json:"subtitle"`
	Status     string `json:"status,omitempty"`
	NavigateTo string `json:"navigate_to"`
}

// Search performs a multi-table search across parking_sessions, users, vehicles, and parking_slots.
// Query param: q (min 2 chars), limit (default 5 per category)
func (h *SearchHandler) Search(c *fiber.Ctx) error {
	q := c.Query("q", "")
	if len([]rune(q)) < 2 {
		return c.JSON(fiber.Map{
			"success": true,
			"results": []SearchResult{},
			"total":   0,
		})
	}

	loc, _ := time.LoadLocation("Asia/Jakarta")
	encoded := url.QueryEscape("*" + q + "*")
	limit := "5"

	var (
		mu      sync.Mutex
		results []SearchResult
		wg      sync.WaitGroup
	)

	push := func(r []SearchResult) {
		mu.Lock()
		results = append(results, r...)
		mu.Unlock()
	}

	// ── 1. Sesi Parkir: search via vehicles embedded ────────────────────────────
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf(
			"parking_sessions?select=session_id,status,entry_time,vehicles(plate_number,vehicle_name)&vehicles.plate_number=ilike.%s&limit=%s",
			encoded, limit,
		)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			return
		}
		var rows []map[string]interface{}
		if json.Unmarshal(b, &rows) != nil {
			return
		}

		var out []SearchResult
		for _, row := range rows {
			id, _ := row["session_id"].(string)
			status, _ := row["status"].(string)
			plate, vname := "–", "–"
			if v, ok := row["vehicles"].(map[string]interface{}); ok {
				plate, _ = v["plate_number"].(string)
				vname, _ = v["vehicle_name"].(string)
			}
			sub := fmt.Sprintf("%s · %s", vname, status)
			if et, ok := row["entry_time"].(string); ok && et != "" {
				if t, err := time.Parse(time.RFC3339, et); err == nil {
					sub = fmt.Sprintf("%s · Masuk %s", vname, t.In(loc).Format("15:04 WIB"))
				}
			}
			out = append(out, SearchResult{
				Category: "Sesi Parkir", Icon: "session",
				ID: id, Title: plate, Subtitle: sub,
				Status: status, NavigateTo: "/dashboard/sessions",
			})
		}
		push(out)
	}()

	// ── 2. Pengguna: search full_name & email ───────────────────────────────────
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf(
			"users?select=user_id,full_name,email,role&or=(full_name.ilike.%s,email.ilike.%s)&limit=%s",
			encoded, encoded, limit,
		)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			return
		}
		var rows []map[string]interface{}
		if json.Unmarshal(b, &rows) != nil {
			return
		}

		var out []SearchResult
		for _, row := range rows {
			id, _ := row["user_id"].(string)
			name, _ := row["full_name"].(string)
			email, _ := row["email"].(string)
			role, _ := row["role"].(string)

			nav := "/dashboard/users"
			if role == "ADMIN" || role == "OPERATOR" {
				nav = "/dashboard/akun"
			}
			out = append(out, SearchResult{
				Category: "Pengguna", Icon: "user",
				ID: id, Title: name, Subtitle: email,
				Status: role, NavigateTo: nav,
			})
		}
		push(out)
	}()

	// ── 3. Kendaraan: search plate_number & vehicle_name ───────────────────────
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf(
			"vehicles?select=vehicle_id,plate_number,vehicle_name&or=(plate_number.ilike.%s,vehicle_name.ilike.%s)&limit=%s",
			encoded, encoded, limit,
		)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			return
		}
		var rows []map[string]interface{}
		if json.Unmarshal(b, &rows) != nil {
			return
		}

		var out []SearchResult
		for _, row := range rows {
			id, _ := row["vehicle_id"].(string)
			plate, _ := row["plate_number"].(string)
			vname, _ := row["vehicle_name"].(string)
			out = append(out, SearchResult{
				Category: "Kendaraan", Icon: "vehicle",
				ID: id, Title: plate, Subtitle: vname,
				NavigateTo: "/dashboard/sessions",
			})
		}
		push(out)
	}()

	// ── 4. Slot Parkir: search slot_code ────────────────────────────────────────
	wg.Add(1)
	go func() {
		defer wg.Done()
		path := fmt.Sprintf(
			"parking_slots?select=slot_id,slot_code,status&slot_code=ilike.%s&limit=%s",
			encoded, limit,
		)
		b, err := h.sb.DoReq(http.MethodGet, path, nil)
		if err != nil {
			return
		}
		var rows []map[string]interface{}
		if json.Unmarshal(b, &rows) != nil {
			return
		}

		var out []SearchResult
		for _, row := range rows {
			id, _ := row["slot_id"].(string)
			code, _ := row["slot_code"].(string)
			status, _ := row["status"].(string)
			out = append(out, SearchResult{
				Category: "Slot Parkir", Icon: "slot",
				ID: id, Title: "Slot " + code, Subtitle: status,
				Status: status, NavigateTo: "/dashboard/slots",
			})
		}
		push(out)
	}()

	wg.Wait()

	return c.JSON(fiber.Map{
		"success": true,
		"query":   q,
		"results": results,
		"total":   len(results),
	})
}
