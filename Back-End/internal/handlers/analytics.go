package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type AnalyticsHandler struct {
	sb *supabase.Client
}

func NewAnalyticsHandler(sb *supabase.Client) *AnalyticsHandler {
	return &AnalyticsHandler{sb: sb}
}

// GetAnalytics returns time-series data for the analytics dashboard.
// Query params:
//   - period  : daily | weekly | monthly | yearly
//   - date    : YYYY-MM-DD anchor date (defaults to today)
//               daily   → shows data for that specific day
//               weekly  → shows data for the Monday–Sunday week containing that date
//               monthly → shows data for the month/year of that date
//               yearly  → shows data for the year of that date
func (h *AnalyticsHandler) GetAnalytics(c *fiber.Ctx) error {
	period   := c.Query("period", "weekly")
	dateStr  := c.Query("date", "")          // optional YYYY-MM-DD

	loc, _ := time.LoadLocation("Asia/Jakarta")
	now     := time.Now().In(loc)

	// Parse anchor date (default = today in WIB)
	anchor := now
	if dateStr != "" {
		if parsed, err := time.ParseInLocation("2006-01-02", dateStr, loc); err == nil {
			anchor = parsed
		}
	}

	// ------------------------------------------------------------------
	// Build period-specific: startTime, endTime, labels, bucketFn
	// ------------------------------------------------------------------
	var (
		startTime  time.Time
		endTime    time.Time
		labels     []string
		bucketFn   func(t time.Time) int
		bucketCount int
		periodLabel string // human-readable label returned to frontend
	)

	monthNames := []string{"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"}
	fullMonthNames := []string{
		"Januari", "Februari", "Maret", "April", "Mei", "Juni",
		"Juli", "Agustus", "September", "Oktober", "November", "Desember",
	}
	dayNames := []string{"Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"}

	switch period {
	// ──────────────── HARIAN ────────────────
	case "daily":
		startTime = time.Date(anchor.Year(), anchor.Month(), anchor.Day(), 0, 0, 0, 0, loc)
		endTime   = startTime.Add(24 * time.Hour)
		bucketCount = 24
		for i := 0; i < 24; i++ {
			labels = append(labels, fmt.Sprintf("%02d:00", i))
		}
		bucketFn = func(t time.Time) int { return t.In(loc).Hour() }
		periodLabel = anchor.Format("02 ") + fullMonthNames[anchor.Month()-1] + anchor.Format(" 2006")

	// ──────────────── MINGGUAN ────────────────
	case "weekly":
		// Find Monday of the anchor's week
		wd := int(anchor.Weekday()) // Sun=0, Mon=1,...
		if wd == 0 { wd = 7 }
		monday := time.Date(anchor.Year(), anchor.Month(), anchor.Day()-wd+1, 0, 0, 0, 0, loc)
		startTime   = monday
		endTime     = monday.Add(7 * 24 * time.Hour)
		bucketCount = 7

		for i := 0; i < 7; i++ {
			d := monday.AddDate(0, 0, i)
			labels = append(labels, fmt.Sprintf("%s %d", dayNames[i], d.Day()))
		}
		bucketFn = func(t time.Time) int {
			diff := int(t.In(loc).Truncate(24*time.Hour).Sub(startTime.Truncate(24*time.Hour)).Hours() / 24)
			return diff
		}
		// Label: "Minggu ke-N, Bulan XXXX"
		_, week := monday.ISOWeek()
		periodLabel = fmt.Sprintf("Minggu ke-%d, %s %d", week,
			fullMonthNames[monday.Month()-1], monday.Year())

	// ──────────────── BULANAN ────────────────
	case "monthly":
		startTime = time.Date(anchor.Year(), anchor.Month(), 1, 0, 0, 0, 0, loc)
		endTime   = time.Date(anchor.Year(), anchor.Month()+1, 1, 0, 0, 0, 0, loc)
		daysInMonth := int(endTime.Sub(startTime).Hours() / 24)
		bucketCount = daysInMonth
		for i := 1; i <= daysInMonth; i++ {
			labels = append(labels, fmt.Sprintf("%d", i))
		}
		bucketFn = func(t time.Time) int { return t.In(loc).Day() - 1 }
		periodLabel = fullMonthNames[anchor.Month()-1] + anchor.Format(" 2006")

	// ──────────────── TAHUNAN ────────────────
	case "yearly":
		startTime = time.Date(anchor.Year(), 1, 1, 0, 0, 0, 0, loc)
		endTime   = time.Date(anchor.Year()+1, 1, 1, 0, 0, 0, 0, loc)
		bucketCount = 12
		labels = monthNames
		bucketFn = func(t time.Time) int { return int(t.In(loc).Month()) - 1 }
		periodLabel = fmt.Sprintf("Tahun %d", anchor.Year())

	default:
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "period tidak valid. Gunakan: daily, weekly, monthly, yearly"})
	}

	startUTC := startTime.UTC().Format(time.RFC3339)
	endUTC   := endTime.UTC().Format(time.RFC3339)

	// Initialize buckets
	pendapatan      := make([]float64, bucketCount)
	kendaraanMasuk  := make([]int, bucketCount)
	kendaraanKeluar := make([]int, bucketCount)
	pendaftarBaru   := make([]int, bucketCount)

	// ── Fetch transactions (payments only, success) ──
	txPath := fmt.Sprintf(
		"transactions?select=amount,created_at&status=eq.success&transaction_type=eq.payment&created_at=gte.%s&created_at=lt.%s",
		startUTC, endUTC,
	)
	txBytes, err := h.sb.DoReq(http.MethodGet, txPath, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	var txData []map[string]interface{}
	if err := json.Unmarshal(txBytes, &txData); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	for _, tx := range txData {
		ctStr, ok := tx["created_at"].(string)
		if !ok { continue }
		ct, err := time.Parse(time.RFC3339, ctStr)
		if err != nil { continue }
		idx := bucketFn(ct)
		if idx >= 0 && idx < bucketCount {
			var amount float64
			if v, ok := tx["amount"].(float64); ok {
				amount = v
			} else if s, ok := tx["amount"].(string); ok {
				fmt.Sscanf(s, "%f", &amount)
			}
			pendapatan[idx] += amount
		}
	}

	// ── Fetch parking sessions ──
	sessPath := fmt.Sprintf(
		"parking_sessions?select=status,created_at,exit_time&created_at=gte.%s&created_at=lt.%s",
		startUTC, endUTC,
	)
	sessBytes, err := h.sb.DoReq(http.MethodGet, sessPath, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	var sessData []map[string]interface{}
	if err := json.Unmarshal(sessBytes, &sessData); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	for _, s := range sessData {
		ctStr, ok := s["created_at"].(string)
		if !ok { continue }
		ct, err := time.Parse(time.RFC3339, ctStr)
		if err != nil { continue }
		idx := bucketFn(ct)
		if idx >= 0 && idx < bucketCount {
			kendaraanMasuk[idx]++
			if status, ok := s["status"].(string); ok && status == "selesai" {
				exitIdx := idx
				if etStr, ok := s["exit_time"].(string); ok && etStr != "" {
					if et, err := time.Parse(time.RFC3339, etStr); err == nil {
						if ei := bucketFn(et); ei >= 0 && ei < bucketCount {
							exitIdx = ei
						}
					}
				}
				kendaraanKeluar[exitIdx]++
			}
		}
	}

	// ── Fetch new users (role=USER) ──
	userPath := fmt.Sprintf(
		"users?select=user_id,created_at&role=eq.USER&created_at=gte.%s&created_at=lt.%s",
		startUTC, endUTC,
	)
	userBytes, err := h.sb.DoReq(http.MethodGet, userPath, nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	var userData []map[string]interface{}
	if err := json.Unmarshal(userBytes, &userData); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}
	for _, u := range userData {
		ctStr, ok := u["created_at"].(string)
		if !ok { continue }
		ct, err := time.Parse(time.RFC3339, ctStr)
		if err != nil { continue }
		idx := bucketFn(ct)
		if idx >= 0 && idx < bucketCount {
			pendaftarBaru[idx]++
		}
	}

	// ── Compute summary totals ──
	var totalPendapatan float64
	var totalMasuk, totalKeluar, totalPendaftar int
	for i := 0; i < bucketCount; i++ {
		totalPendapatan += pendapatan[i]
		totalMasuk      += kendaraanMasuk[i]
		totalKeluar     += kendaraanKeluar[i]
		totalPendaftar  += pendaftarBaru[i]
	}

	return c.JSON(fiber.Map{
		"success":          true,
		"period":           period,
		"period_label":     periodLabel,
		"anchor_date":      anchor.Format("2006-01-02"),
		"labels":           labels,
		"pendapatan":       pendapatan,
		"kendaraan_masuk":  kendaraanMasuk,
		"kendaraan_keluar": kendaraanKeluar,
		"pendaftar_baru":   pendaftarBaru,
		"summary": fiber.Map{
			"total_pendapatan": totalPendapatan,
			"total_masuk":      totalMasuk,
			"total_keluar":     totalKeluar,
			"total_pendaftar":  totalPendaftar,
		},
	})
}
