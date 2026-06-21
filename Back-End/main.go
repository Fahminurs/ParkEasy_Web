package main

import (
	"log"
	"os"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"

	"park-easy-backend/internal/config"
	"park-easy-backend/internal/handlers"
	"park-easy-backend/internal/middleware"
	"park-easy-backend/internal/supabase"
)

func main() {
	cfg := config.Load()
	sb := supabase.NewClient(cfg)

	app := fiber.New()
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.AllowedOrigins,
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET,POST,PATCH,PUT,DELETE,OPTIONS",
	}))

	// Serve foto deteksi statis
	app.Static("/Foto_Parkir_Deteksi", "./Foto_Parkir_Deteksi")

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status": "ok",
		})
	})

	authHandler := handlers.NewAuthHandler(sb)
	app.Post("/api/auth/login", authHandler.Login)

	// /api/me — returns verified identity from DB (tamper-proof)
	meHandler := handlers.NewMeHandler(sb)
	app.Get("/api/me", middleware.RequireAuth(sb), meHandler.GetMe)

	overviewHandler := handlers.NewOverviewHandler(sb)
	overview := app.Group("/api/overview", middleware.RequireAdmin(sb))
	overview.Get("/stats", overviewHandler.GetStats)

	settingsHandler := handlers.NewSettingsHandler(sb)
	settings := app.Group("/api/settings", middleware.RequireAdmin(sb))
	settings.Get("/admins", settingsHandler.GetAdmins)
	settings.Post("/admins", settingsHandler.CreateAdmin)
	settings.Patch("/admins/:id", settingsHandler.UpdateAdmin)
	settings.Delete("/admins/:id", settingsHandler.DeleteAdmin)

	userMgmtHandler := handlers.NewUserManagementHandler(sb)
	userMgmt := app.Group("/api/users", middleware.RequireAdmin(sb))
	userMgmt.Get("/", userMgmtHandler.GetUsers)
	userMgmt.Patch("/:id/freeze", userMgmtHandler.ToggleFreezeUser)
	userMgmt.Post("/:id/reset-password", userMgmtHandler.ResetPassword)

	slotsHandler := handlers.NewSlotsHandler(sb)
	slotsAuth := app.Group("/api/slots", middleware.RequireAuth(sb))
	slotsAdmin := app.Group("/api/slots", middleware.RequireAdmin(sb))
	// OPERATOR-allowed: read slots, update status (toggle maintenance)
	slotsAuth.Get("/", slotsHandler.GetSlots)
	slotsAuth.Get("/zones", slotsHandler.GetZones)
	slotsAuth.Patch("/:id/status", slotsHandler.UpdateSlotStatus)
	// Admin-only: create, edit, bulk-delete
	slotsAdmin.Post("/", slotsHandler.CreateSlot)
	slotsAdmin.Delete("/bulk", slotsHandler.DeleteSlots)
	slotsAdmin.Patch("/:id", slotsHandler.EditSlot)

	gateHandler := handlers.NewGateHandler(sb)
	gateGroup := app.Group("/api/gates", middleware.RequireAdmin(sb))
	gateGroup.Get("/logs", gateHandler.GetGateLogs)

	sessionsHandler := handlers.NewSessionsHandler(sb)
	sessionGroup := app.Group("/api/sessions", middleware.RequireAuth(sb))
	sessionGroup.Get("/", sessionsHandler.GetSessions)

	financeHandler := handlers.NewFinanceHandler(sb)
	financeGroup := app.Group("/api/finance", middleware.RequireAdmin(sb))
	financeGroup.Get("/transactions", financeHandler.GetTransactions)

	analyticsHandler := handlers.NewAnalyticsHandler(sb)
	analyticsGroup := app.Group("/api/analytics", middleware.RequireAdmin(sb))
	analyticsGroup.Get("/", analyticsHandler.GetAnalytics)

	notifHandler := handlers.NewNotificationHandler(sb)
	notifGroup := app.Group("/api/notifications", middleware.RequireAdmin(sb))
	notifGroup.Get("/", notifHandler.GetNotifications)
	notifGroup.Post("/", notifHandler.CreateNotification)
	notifGroup.Patch("/:id/read", notifHandler.MarkAsRead)
	notifGroup.Patch("/read-all", notifHandler.MarkAllAsRead)

	searchHandler := handlers.NewSearchHandler(sb)
	app.Get("/api/search", middleware.RequireAdmin(sb), searchHandler.Search)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Backend running on :%s", port)
	if err := app.Listen(":" + port); err != nil {
		log.Fatalf("failed to run server: %v", err)
	}
}
