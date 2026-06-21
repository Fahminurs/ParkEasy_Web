# ERD Tambahan Admin Dashboard Park Easy

Dokumen ini melengkapi skema existing agar cocok dengan fitur dashboard admin:
- Operasional gerbang dan log kendaraan
- Manajemen slot + maintenance + histori status
- Manajemen admin, role, permission, audit aksi
- Keuangan detail (gateway trace + wallet ledger)

## Existing Tables (tetap dipakai)

- `users`
- `vehicles`
- `wallets`
- `parking_locations`
- `parking_zones`
- `parking_slots`
- `parking_sessions`
- `transactions`

## Tabel Tambahan

### Akses Admin
- `admin_roles`
- `admin_role_permissions`
- `admin_accounts`
- `admin_activity_logs`

### Operasional
- `gates`
- `gate_events`
- `slot_maintenance_tickets`
- `parking_slot_status_history`

### Keuangan
- `payment_gateway_transactions`
- `wallet_ledger_entries`

## Penyesuaian Existing

- `users.account_status` -> `AKTIF | DIBEKUKAN`
- `parking_sessions` ditambah:
  - `slot_id`
  - `entry_gate_id`
  - `exit_gate_id`
  - `entry_plate_snapshot`
  - `exit_plate_snapshot`
- `transactions.gateway_transaction_id` -> FK opsional ke `payment_gateway_transactions`

## ERD

```mermaid
flowchart LR
  authUsers["auth.users"] --> users["public.users"]
  users --> vehicles["public.vehicles"]
  users --> wallets["public.wallets"]
  users --> parkingSessions["public.parking_sessions"]

  parkingLocations["public.parking_locations"] --> parkingZones["public.parking_zones"]
  parkingZones --> parkingSlots["public.parking_slots"]
  parkingLocations --> gates["public.gates"]

  parkingSessions --> parkingSlots
  parkingSessions --> gates
  parkingSessions --> transactions["public.transactions"]

  wallets --> transactions
  wallets --> walletLedger["public.wallet_ledger_entries"]
  transactions --> paymentGatewayTx["public.payment_gateway_transactions"]

  gates --> gateEvents["public.gate_events"]
  vehicles --> gateEvents
  parkingSessions --> gateEvents

  parkingSlots --> slotHistory["public.parking_slot_status_history"]
  parkingSlots --> maintenanceTickets["public.slot_maintenance_tickets"]

  adminRoles["public.admin_roles"] --> adminRolePerms["public.admin_role_permissions"]
  users --> adminAccounts["public.admin_accounts"]
  adminRoles --> adminAccounts
  adminAccounts --> adminActivityLogs["public.admin_activity_logs"]
```

## Relasi Kunci

- Satu `parking_locations` memiliki banyak `parking_zones` dan `gates`.
- Satu `parking_sessions` dapat terhubung ke `slot` + gerbang masuk/keluar.
- Satu `gate_events` boleh tidak punya `session_id` (kasus investigasi unmatched plate).
- Satu `admin_accounts` punya satu `admin_roles`.
- Satu `transactions` boleh punya satu rekaman detail gateway (`payment_gateway_transactions`).
- Satu `wallets` memiliki banyak `wallet_ledger_entries`.

## Checklist Implementasi

- DDL tabel tambahan dan FK
- Index untuk query dashboard
- Enum/status cleanup (khusus `parking_slots.status`)
- Kontrol akses ditangani di layer aplikasi/backend (tanpa RLS)
