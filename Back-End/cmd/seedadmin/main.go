package main

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/google/uuid"

	"park-easy-backend/internal/config"
	"park-easy-backend/internal/supabase"
)

func main() {
	cfg := config.Load()
	sb := supabase.NewClient(cfg)

	fmt.Println("Injecting admins...")

	payload1, _ := json.Marshal(map[string]interface{}{
		"user_id": uuid.New().String(),
		"full_name": "Budi Admin",
		"email": "admin@parkeasy.com",
		"role": "ADMIN",
	})
	sb.DoReq(http.MethodPost, "users", payload1)

	payload2, _ := json.Marshal(map[string]interface{}{
		"user_id": uuid.New().String(),
		"full_name": "Agus Operator",
		"email": "operator@parkeasy.com",
		"role": "OPERATOR",
	})
	sb.DoReq(http.MethodPost, "users", payload2)

	fmt.Println("Done.")
}
