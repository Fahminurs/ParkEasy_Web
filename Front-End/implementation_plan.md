# Peningkatan Dasbor Utama Park Easy (Overview.jsx)

## Latar Belakang

Dasbor utama saat ini (`Overview.jsx`) hanya menampilkan **data statis/dummy** (hardcoded) dan belum terhubung ke Supabase. Setelah menelaah Flutter app (`home_screen.dart`, `supabase_service.dart`, `parking_session.dart`, dll.) dan seluruh halaman admin (Finance, SlotManagement, GateControl, ParkingSessions), ditemukan banyak fitur dan data yang relevan yang **seharusnya tampil di dasbor utama** sebagai command center.

---

## Analisis Gap: Apa yang Sudah Ada vs. yang Kurang

### ✅ Sudah Ada di Dasbor
| Widget | Status |
|---|---|
| 4 KPI Cards (Kapasitas, Pendapatan, Kendaraan Masuk/Keluar) | ✅ Ada, tapi data dummy |
| Area Chart Tren Pendapatan | ✅ Ada, tapi data dummy |
| Log Aktivitas Terminal | ✅ Ada, tapi data dummy |
| Live Clock | ✅ Ada |

### ❌ Belum Ada — Perlu Ditambahkan
| Fitur | Alasan Penting |
|---|---|
| **Koneksi Supabase real-time** | Semua data masih hardcoded, tidak mencerminkan kondisi nyata |
| **Widget Ringkasan Slot Parkir** | SlotManagement punya full grid, tapi dasbor tidak punya summary cepat (tersedia/terisi/perbaikan) |
| **Widget Sesi Parkir Aktif** | ParkingSessions punya tabel, tapi dasbor tidak menampilkan jumlah sesi aktif saat ini |
| **Widget Keuangan / Wallet Summary** | Finance punya tabel transaksi, tapi dasbor tidak menampilkan total top-up, total pendapatan parkir, atau breakdown |
| **Panel Quick Actions** | Tidak ada shortcut ke operasi penting (buka palang, set maintenance slot, export laporan) |
| **Status Kesehatan Sistem** | Tidak ada indikator apakah gate online, OCR aktif, koneksi DB sehat |
| **Statistik Pengguna Terdaftar** | UserManagement punya tabel, tapi dasbor tidak menampilkan total user aktif |
| **Ranking Lokasi Parkir** | Dari `fetchParkingLocations()`, ada multiple location — perlu ditampilkan mana yang paling ramai |

---

## Fitur yang Akan Ditambahkan

### 1. 🔌 Integrasi Supabase Real-time
Mengganti semua data dummy dengan query ke Supabase. Data yang di-fetch:
- `parking_sessions` → jumlah aktif, pending, selesai hari ini
- `parking_slots` → tersedia / terisi / perbaikan  
- `wallets` + top-up transactions → total pendapatan hari ini
- `users` → total pengguna terdaftar
- `parking_locations` → lokasi aktif & occupancy rate

### 2. 📊 Widget Ringkasan Slot (Slot Occupancy Mini-Map)
Mini-grid visual slot parkir (versi kecil dari SlotManagement) yang menampilkan:
- Jumlah slot **TERSEDIA** (hijau neon)
- Jumlah slot **DITEMPATI** (merah)  
- Jumlah slot **PERBAIKAN** (kuning)
- Progress bar persentase hunian
- Tombol shortcut → ke halaman Manajemen Slot

### 3. 🚗 Widget Sesi Parkir Live
Panel kecil menampilkan:
- Jumlah sesi **aktif** sekarang
- Jumlah sesi **pending** (sudah bayar, belum masuk)
- Kendaraan terbaru masuk (plat + waktu, dari realtime subscription)
- Link ke halaman Sesi Parkir

### 4. 💰 Widget Ringkasan Keuangan
Menampilkan 3 metrics keuangan kunci:
- Total pendapatan parkir hari ini (dari `parking_sessions.total_price` yang `selesai`)
- Total top-up Midtrans hari ini (dari tabel transaksi wallet)
- Persentase perubahan vs. kemarin
- Pie chart mini distribusi: parkir vs. top-up

### 5. ⚡ Panel Quick Actions
Grid tombol aksi cepat yang relevan untuk operator:
- **Override Gerbang** (shortcut ke GateControl)
- **Set Slot Maintenance** (navigasi ke SlotManagement)
- **Export Laporan Harian** (download CSV data hari ini)
- **Tambah Pengguna** (navigasi ke UserManagement)

### 6. 🛡️ Widget Status Kesehatan Sistem
Status real-time komponen sistem:
- Status koneksi Supabase DB (ping check)
- Status Gerbang Masuk / Keluar (online/offline)
- Status sistem OCR (aktif/tidak aktif)
- Status Midtrans payment gateway
- Uptime sistem

---

## Proposed Changes

### Dashboard Core

#### [MODIFY] [Overview.jsx](file:///D:/Website/Park%20Easy/src/views/Overview.jsx)

Penambahan/perubahan major:

1. **Import** tambahan: `supabase` client, icon baru (Wallet, Users, Server, Cpu, MapPin, ExternalLink)
2. **State Management**: `useState` untuk semua data real (slots, sessions, revenue, users, systemHealth)
3. **`useEffect` dengan Supabase queries** menggunakan `supabase-js` client (tambah lib di `src/lib/supabase.js`)
4. **Realtime subscription** untuk `parking_sessions`, `parking_slots`
5. **Layout baru** — dari 2-row menjadi 3-row:
   - Row 1: 5 KPI Cards (+ tambah: Total User Terdaftar)
   - Row 2: Chart Pendapatan (col-span-4) + Log Aktivitas LIVE (col-span-3)
   - Row 3 (BARU): Slot Occupancy Widget (col-span-3) + Sesi Parkir Live (col-span-2) + Financial Summary (col-span-2) + System Health (col-span-2) + Quick Actions (col-span-2)

---

### Infrastructure

#### [NEW] [src/lib/supabase.js](file:///D:/Website/Park%20Easy/src/lib/supabase.js)
Supabase client singleton untuk digunakan di seluruh aplikasi web.

```javascript
import { createClient } from '@supabase/supabase-js'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
```

#### [NEW] [.env](file:///D:/Website/Park%20Easy/.env)
Environment variables untuk Supabase connection.

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxx...
```

> [!IMPORTANT]
> User perlu mengisi URL dan ANON_KEY Supabase dari project settings. Nilai ini sama dengan yang digunakan di Flutter app (`lib/main.dart`).

---

## Layout Baru Overview.jsx

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: DASBOR UTAMA + Live Clock + System Status             │
├──────────┬──────────┬──────────┬──────────┬────────────────────┤
│ Kapasitas│Pendapatan│ Masuk    │ Keluar   │ Total User         │
│ Saat Ini │ Hari Ini │ Hari Ini │ Hari Ini │ Terdaftar          │
│ [LIVE]   │ [LIVE]   │ [LIVE]   │ [LIVE]   │ [LIVE]             │
├──────────────────────────┬──────────────────────────────────────┤
│  AREA CHART PENDAPATAN   │  LOG AKTIVITAS TERMINAL (LIVE)       │
│  (data real dari DB)     │  (realtime subscription)             │
│  col-span-4              │  col-span-3                          │
├────────────┬─────────────┴──────────────┬───────────────────────┤
│ SLOT        │  SESI PARKIR LIVE          │  RINGKASAN KEUANGAN   │
│ OCCUPANCY   │  - Aktif: 120              │  - Parkir: Rp X       │
│ Mini Map    │  - Pending: 15             │  - Top-up: Rp Y       │
│ col-span-3  │  col-span-2                │  col-span-2           │
├────────────┴──────────────────────────────────────────────────-─┤
│  QUICK ACTIONS          │  STATUS KESEHATAN SISTEM               │
│  [Buka Palang] [Export] │  DB ✅  Gate ✅  OCR ✅  Payment ✅    │
│  [Maintenance] [+ User] │                                        │
│  col-span-4             │  col-span-3                            │
└─────────────────────────────────────────────────────────────────┘
```

---

## Open Questions

> [!IMPORTANT]
> **Apakah Supabase URL dan Anon Key sudah diketahui?**  
> Perlu diambil dari Flutter app `main.dart` atau Supabase dashboard untuk disimpan di `.env` web admin.

> [!NOTE]
> **Apakah package `@supabase/supabase-js` sudah terinstall?**  
> Perlu di-check di `package.json`. Jika belum, perlu `npm install @supabase/supabase-js`.

> [!NOTE]
> **Scope Quick Actions**: Apakah tombol "Buka Palang" di Quick Actions harus benar-benar memanggil fungsi gate control, atau cukup navigasi ke halaman GateControl?

---

## Verification Plan

### Automated / Visual
- Jalankan `npm run dev` → Buka browser ke `http://localhost:5173/dashboard/overview`
- Verifikasi semua 5 KPI cards menampilkan angka (bukan 0 atau NaN)
- Verifikasi Log Aktivitas Terminal menampilkan data real dari `parking_sessions`
- Verifikasi Slot Occupancy widget menampilkan jumlah yang sesuai dengan halaman SlotManagement
- Verifikasi Quick Actions bisa dinavigasi

### Manual
- Pastikan data berubah real-time ketika ada update di Supabase (test dengan insert session baru)
