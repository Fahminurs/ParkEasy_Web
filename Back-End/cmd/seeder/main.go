package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/google/uuid"

	"park-easy-backend/internal/config"
	"park-easy-backend/internal/supabase"
)

func main() {
	cfg := config.Load()
	sb := supabase.NewClient(cfg)

	fmt.Println("Starting database seed...")

	seedZones(sb)
	seedSlots(sb)
	seedUsers(sb)
	seedGates(sb)

	fmt.Println("Database seed completed successfully.")
}

func seedZones(sb *supabase.Client) {
	resp, _ := sb.DoReq(http.MethodGet, "parking_zones?select=zone_id", nil)
	var zones []map[string]interface{}
	json.Unmarshal(resp, &zones)
	
	if len(zones) == 0 {
		fmt.Println("Seeding parking_zones...")
		zoneID := uuid.New().String()
		payload, _ := json.Marshal(map[string]interface{}{
			"zone_id": zoneID,
			"zone_code": "A",
			"zone_name": "VIP Area",
			"description": "Area VIP Dekat Lobi",
		})
		sb.DoReq(http.MethodPost, "parking_zones", payload)
		
		zoneID2 := uuid.New().String()
		payload2, _ := json.Marshal(map[string]interface{}{
			"zone_id": zoneID2,
			"zone_code": "B",
			"zone_name": "Reguler 1",
			"description": "Area Reguler Lantai 1",
		})
		sb.DoReq(http.MethodPost, "parking_zones", payload2)
	}
}

func seedSlots(sb *supabase.Client) {
	resp, _ := sb.DoReq(http.MethodGet, "parking_slots?select=slot_id", nil)
	var slots []map[string]interface{}
	json.Unmarshal(resp, &slots)

	if len(slots) == 0 {
		fmt.Println("Seeding parking_slots...")
		// Ambil zone ID
		zResp, _ := sb.DoReq(http.MethodGet, "parking_zones?select=zone_id&limit=1", nil)
		var zones []map[string]interface{}
		json.Unmarshal(zResp, &zones)
		
		if len(zones) > 0 {
			zID := zones[0]["zone_id"].(string)
			for i := 1; i <= 3; i++ {
				payload, _ := json.Marshal(map[string]interface{}{
					"slot_id": uuid.New().String(),
					"zone_id": zID,
					"slot_code": fmt.Sprintf("A-%02d", i),
					"status": "TERSEDIA",
				})
				sb.DoReq(http.MethodPost, "parking_slots", payload)
			}
		}
	}
}

func seedUsers(sb *supabase.Client) {
	resp, _ := sb.DoReq(http.MethodGet, "users?select=user_id", nil)
	var users []map[string]interface{}
	json.Unmarshal(resp, &users)

	if len(users) == 0 {
		fmt.Println("Seeding users, vehicles, wallets, and sessions...")
		
		uID1 := uuid.New().String()
		payload1, _ := json.Marshal(map[string]interface{}{
			"user_id": uID1,
			"full_name": "Dummy User 1",
			"email": "dummy1@example.com",
			"role": "USER",
		})
		sb.DoReq(http.MethodPost, "users", payload1)

		// Seed wallet
		wPayload, _ := json.Marshal(map[string]interface{}{
			"wallet_id": uuid.New().String(),
			"user_id": uID1,
			"balance": 50000,
		})
		sb.DoReq(http.MethodPost, "wallets", wPayload)

		// Seed Vehicle
		vID := uuid.New().String()
		vPayload, _ := json.Marshal(map[string]interface{}{
			"vehicle_id": vID,
			"user_id": uID1,
			"plate_number": "B 1234 ABC",
			"vehicle_type": "MOBIL",
		})
		sb.DoReq(http.MethodPost, "vehicles", vPayload)
		
		// Get a slot
		sResp, _ := sb.DoReq(http.MethodGet, "parking_slots?select=slot_id&limit=1", nil)
		var slots []map[string]interface{}
		json.Unmarshal(sResp, &slots)
		var slotID string
		if len(slots) > 0 {
			slotID = slots[0]["slot_id"].(string)
		}

		// Seed Session
		sessID := uuid.New().String()
		sessPayload, _ := json.Marshal(map[string]interface{}{
			"session_id": sessID,
			"user_id": uID1,
			"vehicle_id": vID,
			"slot_id": slotID,
			"entry_time": time.Now().Add(-2 * time.Hour).Format(time.RFC3339),
			"status": "aktif",
		})
		sb.DoReq(http.MethodPost, "parking_sessions", sessPayload)

		// Seed Transaction
		tPayload, _ := json.Marshal(map[string]interface{}{
			"transaction_id": uuid.New().String(),
			"wallet_id": uID1, // asumsi wallet_id = user_id di schema sebelumnya
			"amount": 50000,
			"transaction_type": "top_up",
			"status": "success",
			"reference_id": "TOPUP-001",
		})
		// We need actual wallet_id. Let's fetch it just in case
		wResp, _ := sb.DoReq(http.MethodGet, "wallets?select=wallet_id&user_id=eq."+uID1, nil)
		var wals []map[string]interface{}
		json.Unmarshal(wResp, &wals)
		if len(wals) > 0 {
			tPayload, _ = json.Marshal(map[string]interface{}{
				"transaction_id": uuid.New().String(),
				"wallet_id": wals[0]["wallet_id"].(string),
				"amount": 50000,
				"transaction_type": "top_up",
				"status": "success",
				"reference_id": "TOPUP-001",
			})
			sb.DoReq(http.MethodPost, "transactions", tPayload)
		}
	}
}

func seedGates(sb *supabase.Client) {
	resp, _ := sb.DoReq(http.MethodGet, "gates?select=gate_id", nil)
	var gates []map[string]interface{}
	json.Unmarshal(resp, &gates)

	if len(gates) == 0 {
		fmt.Println("Seeding gates...")
		
		gID1 := uuid.New().String()
		payload1, _ := json.Marshal(map[string]interface{}{
			"gate_id": gID1,
			"gate_code": "IN-01",
			"gate_name": "Gerbang Masuk Utama",
			"gate_type": "MASUK",
			"status": "ONLINE",
		})
		sb.DoReq(http.MethodPost, "gates", payload1)

		gID2 := uuid.New().String()
		payload2, _ := json.Marshal(map[string]interface{}{
			"gate_id": gID2,
			"gate_code": "OUT-01",
			"gate_name": "Gerbang Keluar Utama",
			"gate_type": "KELUAR",
			"status": "ONLINE",
		})
		sb.DoReq(http.MethodPost, "gates", payload2)

		// Seed gate logs
		logPayload, _ := json.Marshal(map[string]interface{}{
			"log_id": uuid.New().String(),
			"gate_id": gID1,
			"event_type": "MASUK",
			"plate_number": "B 1234 ABC",
		})
		sb.DoReq(http.MethodPost, "gate_logs", logPayload)
	}
}
