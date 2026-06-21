package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gofiber/fiber/v2"

	"park-easy-backend/internal/supabase"
)

type FinanceHandler struct {
	sb *supabase.Client
}

func NewFinanceHandler(sb *supabase.Client) *FinanceHandler {
	return &FinanceHandler{sb: sb}
}

// GetTransactions returns all transactions with user info and summary stats.
func (h *FinanceHandler) GetTransactions(c *fiber.Ctx) error {
	b, err := h.sb.DoReq(http.MethodGet,
		"transactions?select=transaction_id,transaction_type,amount,description,status,created_at,wallets(users(full_name,email))&order=created_at.desc&limit=200",
		nil)
	if err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	var txs []map[string]interface{}
	if err := json.Unmarshal(b, &txs); err != nil {
		return c.Status(500).JSON(fiber.Map{"success": false, "message": err.Error()})
	}

	// Summary
	var totalSaldo, totalTopUp, totalPayment float64
	result := make([]fiber.Map, 0, len(txs))
	for _, tx := range txs {
		userName := "-"
		if w, ok := tx["wallets"].(map[string]interface{}); ok {
			if u, ok := w["users"].(map[string]interface{}); ok {
				userName, _ = u["full_name"].(string)
			}
		}

		amount := toFloat(tx["amount"])
		txType, _ := tx["transaction_type"].(string)
		txStatus, _ := tx["status"].(string)

		// Aggregate summary
		if txStatus == "success" {
			totalSaldo += amount
			switch txType {
			case "top_up":
				totalTopUp += amount
			case "payment":
				totalPayment += amount
			}
		}

		timeStr := "-"
		if ct, ok := tx["created_at"].(string); ok && ct != "" {
			if t, err := time.Parse(time.RFC3339, ct); err == nil {
				timeStr = t.Format("02 Jan 2006, 15:04")
			}
		}

		// Map status to Indonesian
		statusLabel := "TIDAK DIKETAHUI"
		switch txStatus {
		case "success":
			statusLabel = "BERHASIL"
		case "pending":
			statusLabel = "MENUNGGU VERIFIKASI"
		case "failed":
			statusLabel = "GAGAL"
		}

		txTypeLabel := txType
		switch txType {
		case "top_up":
			txTypeLabel = "TOP UP"
		case "payment":
			txTypeLabel = "PEMBAYARAN"
		case "refund":
			txTypeLabel = "REFUND"
		}

		result = append(result, fiber.Map{
			"id":     tx["transaction_id"],
			"time":   timeStr,
			"user":   userName,
			"type":   txTypeLabel,
			"amount": amount,
			"status": statusLabel,
		})
	}

	return c.JSON(fiber.Map{
		"success":       true,
		"data":          result,
		"total_saldo":   totalSaldo,
		"total_top_up":  totalTopUp,
		"total_payment": totalPayment,
	})
}
