# Product Requirements Document (PRD)
## TIKETIN — Sistem Pemesanan & Manajemen Tiket Event Online (CodeIgniter 4 + Midtrans)

- **Mata Kuliah**: Pemrograman Berbasis Kerangka Kerja (PBKK) — Pertemuan 14
- **Mahasiswa**: Ageng Prayogo (NRP: `5025241225`)
- **Framework**: CodeIgniter `4.7.6` (PHP `8.5`)
- **Database**: Native Ubuntu MariaDB `11.8` (`127.0.0.1:3305`, database `db_tiketin`)
- **Payment Gateway**: Midtrans Snap API (Sandbox Mode) + Webhook Verifier (`SHA-512`) & Sandbox Simulator
- **Referensi**: Adaptasi terstruktur dari *PRD Aplikasi TIKETIN CodeIgniter 4* (Studi Kasus Implementasi Individu Pertemuan 14)

---

## 1. Ringkasan Eksekutif & Ruang Lingkup Implementasi (MVP)

**TIKETIN** adalah aplikasi web pemesanan dan manajemen tiket event online berbasis **CodeIgniter 4**. Pada implementasi Pertemuan 14 ini, aplikasi dibangun secara **individu** dengan pendekatan **MVP (Minimum Viable Product)** yang mencakup seluruh alur inti *end-to-end* dari pembuatan event hingga validasi e-ticket di lokasi:

1. **Public Event Storefront**: Katalog event modern (pencarian judul/kota/venue, filter kategori, ketersediaan kuota real-time, halaman detail event & pemilihan kategori tiket).
2. **Role-Based Access Control (RBAC)** 4 peran:
   - `admin` (**Super Admin**): Akses penuh ke manajemen pengguna, kategori event, seluruh event, kategori tiket, monitoring transaksi/pembayaran, laporan pendapatan, serta audit log.
   - `organizer` (**Event Organizer**): Mengelola event miliknya sendiri (`organizer_id`), mengatur kategori & kuota tiket (`Early Bird`, `Regular`, `VIP`), memantau peserta & pesanan event tersebut, serta melihat laporan penjualan event.
   - `officer` (**Ticket Officer**): Portal khusus gate/check-in untuk memvalidasi kode QR/token e-ticket, mengecek status pembayaran (`Paid`) dan status tiket (`Valid`), melakukan check-in atomik (`Valid` -> `Used`), serta melihat rekap kehadiran.
   - `customer` (**Customer**): Registrasi/login, memilih tiket, checkout dengan kalkulasi otomatis `Subtotal + Admin Fee - Discount`, melakukan pembayaran via **Midtrans**, dan mengakses **E-Ticket Digital + QR Code**.
3. **Integrasi Pembayaran Midtrans & Fallback Simulator**:
   - Konfigurasi Sandbox Midtrans (`midtrans.isProduction=false`, `midtrans.serverKey`, `midtrans.clientKey`, `midtrans.merchantId`) dikelola di `.env`.
   - Menggunakan `midtrans/midtrans-php` untuk menghasilkan **Snap Token** apabila kunci Sandbox valid diisi pada `.env`, disertai **Midtrans Sandbox Payment Simulator** dan endpoint webhook (`POST /payment/midtrans/callback`) yang memvalidasi tanda tangan **`SHA-512`** (`order_id + status_code + gross_amount + server_key`) secara idempoten.
4. **Identitas Visual Ganda**:
   - **Storefront / Customer UI**: Desain festival & event ticketing modern dengan palet *Deep Navy* (`#123B72`), *Royal Blue* (`#2563EB`), *Amber Accent* (`#F59E0B`), dan permukaan terang (`#F8FAFC`).
   - **Admin / Organizer / Officer Portal**: Mengadopsi gaya **shadcn/ui** (*Zinc/Slate Monochrome*: latar putih `#FFFFFF`, sidebar `#FAFAFA`, border `#E4E4E7`, teks utama `#09090B`, tombol primer hitam `#18181B`, badge status semantik yang bersih).

---

## 2. Arsitektur Peran & Matriks Hak Akses (RBAC)

| Modul / Fitur | Super Admin (`admin`) | Event Organizer (`organizer`) | Ticket Officer (`officer`) | Customer (`customer`) |
|---|:---:|:---:|:---:|:---:|
| Katalog & Detail Event Publik | Ya | Ya | Ya | Ya |
| Registrasi & Login | Ya | Ya | Ya | Ya |
| Dashboard Analitik (shadcn UI) | Semua Sistem | Event Milik Sendiri | Rekap Check-in Gate | Ringkasan Pesanan |
| Kelola Pengguna & Role | Ya | Tidak | Tidak | Tidak |
| Kelola Event & Kategori Tiket | Semua Event | Event Milik Sendiri | Tidak | Tidak |
| Checkout & Riwayat Pesanan | Monitoring Semua | Pesanan Event Sendiri | Tidak | Pesanan Sendiri |
| Pembayaran Midtrans / Verifikasi | Monitoring & Manual Verify | Lihat Status Event | Tidak | Bayar Pesanan Sendiri |
| E-Ticket & QR Code | Lihat Semua | Lihat Peserta Event | Tidak | Unduh / Tampilkan QR |
| Validasi QR & Check-in Lokasi | Ya (Override/Test) | Event Sendiri | Ya (Portal Gate) | Tidak |

---

## 3. Alur Bisnis & Aturan Validasi Sistem

### 3.1 Perhitungan Kuota & Harga
- **Stok Tersedia**: `Available = Quota - Reserved Qty - Sold Qty`.
- **Total Pembayaran**: `Total Amount = (Unit Price × Quantity) + Admin Fee - Discount` (Admin Fee standar `Rp5.000`).
- **Batas Pembelian**: Jumlah per pesanan tidak boleh melebihi `max_per_order` maupun sisa kuota tersedia.

### 3.2 Transaksi Atomik Pemesanan & Pembayaran
1. **Checkout (`POST /bookings/checkout`)**:
   - Membuka transaksi database (`$db->transBegin()`).
   - Memeriksa sisa kuota tiket dan menambah `reserved_qty` secara atomik agar mencegah *overselling*.
   - Membuat record `bookings` berstatus `Pending` dengan batas waktu `expired_at` (`+15 menit`), `booking_items`, dan `payments` berstatus `Pending`.
2. **Pembayaran Midtrans (`GET /bookings/pay/{bookingCode}`)**:
   - `PaymentService` mencoba request **Midtrans Snap Token** (`\Midtrans\Snap::getSnapToken`) menggunakan konfigurasi `.env`.
   - Jika `.env` masih memakai placeholder Sandbox (`SB-Mid-server-...`), halaman pembayaran menampilkan **Midtrans Snap Sandbox Simulator** (VA BCA/BRI, QRIS, GoPay, Bank Transfer) yang menembak alur verifikasi/callback resmi aplikasi agar pengujian tetap berjalan tanpa koneksi merchant live.
3. **Webhook & Settlement (`POST /payment/midtrans/callback`)**:
   - Memverifikasi `signature_key` menggunakan rumus resmi Midtrans:
     ```php
     hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey)
     ```
   - Mencatat payload mentah ke `payment_logs` beserta flag `signature_valid`.
   - Menjalankan idempotency check (jika `bookings.status === 'Paid'`, tidak menerbitkan tiket ganda).
   - Mengubah status pembayaran menjadi `Paid`, memindahkan `reserved_qty` -> `sold_qty`, memperbarui `bookings.status = 'Paid'`, dan memanggil `TicketService::issueTicketsForBooking()` untuk membuat record `e_tickets` lengkap dengan `ticket_code` unik dan `qr_token` berbasis random secure token.

### 3.3 Validasi QR & Check-in (`Ticket Officer`)
1. Officer memasukkan atau memindai `qr_token` / `ticket_code` di `/officer/checkin`.
2. Sistem memverifikasi:
   - Tiket ditemukan pada `e_tickets`.
   - Booking terkait berstatus `Paid`.
   - Event sesuai hak tugas (atau `admin`/`organizer` terkait).
   - Status e-ticket saat ini masih `Valid` (bukan `Used` atau `Cancelled`).
3. Dalam transaksi database, status e-ticket diubah menjadi `Used` dan record baru dicatat pada `check_ins` (`e_ticket_id`, `officer_id`, `checkin_time`, `status = 'Checked In'`). Percobaan pemindaian ulang ditolak dengan pesan jelas beserta waktu check-in sebelumnya.

---

## 4. Desain Basis Data (13 Tabel Relasional MariaDB)

Schema lengkap tersedia pada `pbkk/pertemuan14/demo/database_tiketin.sql` untuk MariaDB port `3305` (`db_tiketin`):

1. `roles` — Master role (`admin`, `organizer`, `officer`, `customer`).
2. `users` — Akun pengguna dengan `role_id`, `password` (`BCRYPT`), `phone`, `status`.
3. `event_categories` — Kategori acara (Musik & Konser, Seminar & Teknologi, Olahraga, Workshop).
4. `events` — Data event milik `organizer_id` (slug, tanggal, jam, venue, kota, poster, status `Published`/`Draft`).
5. `ticket_categories` — Kategori tiket per event (`price`, `quota`, `reserved_qty`, `sold_qty`, `max_per_order`).
6. `bookings` — Header transaksi pemesanan (`booking_code`, `subtotal`, `admin_fee`, `discount`, `total_amount`, `status`, `expired_at`).
7. `booking_items` — Detail item tiket yang dipesan per booking.
8. `payments` — Referensi transaksi pembayaran (`payment_reference`, `payment_method`, `snap_token`, `payment_status`, `paid_at`).
9. `e_tickets` — Tiket digital per lembar (`ticket_code`, `attendee_name`, `qr_token`, `status`: `Valid`/`Used`/`Cancelled`, `issued_at`).
10. `check_ins` — Catatan validasi gate oleh officer (`e_ticket_id`, `officer_id`, `checkin_time`, `status`).
11. `payment_logs` — Audit webhook Midtrans (`payment_id`, `gateway_event_id`, `payload`, `signature_valid`, `processed_at`).
12. `activity_logs` — Jejak audit aksi penting (login, buat event, bayar, check-in).
13. `event_officers` — Penugasan officer terhadap event tertentu.

---

## 5. Konfigurasi `.env` & Keamanan Pengujian Lokal

Aplikasi menggunakan konfigurasi `.env` lokal untuk pengembangan PBKK (dengan kredensial Sandbox placeholder Midtrans dan akun MariaDB lokal port `3305`):

```ini
CI_ENVIRONMENT = development
app.baseURL = 'http://127.0.0.1:8092/'

database.default.hostname = 127.0.0.1
database.default.database = db_tiketin
database.default.username = tiketin
database.default.password = tiketin123
database.default.DBDriver = MySQLi
database.default.DBPrefix =
database.default.port = 3305

midtrans.isProduction = false
midtrans.merchantId = 'G000000000'
midtrans.clientKey = 'SB-Mid-client-TIKETIN-DEMO-KEY'
midtrans.serverKey = 'SB-Mid-server-TIKETIN-DEMO-KEY'
```

> **Catatan Keamanan:** Kunci Midtrans di atas adalah placeholder sandbox demonstrasi. Untuk mengaktifkan popup Snap Live Sandbox Midtrans yang sesungguhnya, cukup ganti `midtrans.clientKey` dan `midtrans.serverKey` dengan kredensial dari Midtrans Sandbox Dashboard Anda.

---

## 6. Struktur Rute & Direktori CodeIgniter 4

### 6.1 Rute Utama (`app/Config/Routes.php`)
- **Publik / Storefront**:
  - `GET /` — Beranda katalog event (filter kategori & pencarian)
  - `GET /events/(:segment)` — Detail event & pilihan kategori tiket
- **Autentikasi**:
  - `GET|POST /login`, `GET|POST /register`, `GET /logout`
- **Customer (`role:customer,admin,organizer,officer`)**:
  - `POST /bookings/checkout` — Proses reservasi tiket
  - `GET /bookings` — Riwayat pesanan customer
  - `GET /bookings/pay/(:segment)` — Halaman pembayaran Midtrans Snap / Simulator
  - `POST /bookings/simulate-pay/(:segment)` — Simulasi callback Midtrans resmi (mengirim signature SHA-512 ke pipeline webhook)
  - `GET /e-tickets/(:segment)` — Halaman E-Ticket & QR Code (SVG rendered by `chillerlan/php-qrcode`)
- **Midtrans Webhook API**:
  - `POST /payment/midtrans/callback` — Penerima HTTP notification JSON Midtrans (diamankan signature `SHA-512`)
- **Portal Manajemen shadcn/ui (`role:admin,organizer`)**:
  - `GET /admin/dashboard` — Ringkasan metrik penjualan, transaksi terbaru, rasio check-in
  - `GET|POST /admin/events` — Daftar & buat event baru (`admin`/`organizer`)
  - `POST /admin/events/(:num)/tickets` — Tambah kategori tiket pada event
  - `GET /admin/bookings` — Monitoring seluruh pesanan & verifikasi manual (`admin`/`organizer`)
  - `GET|POST /admin/users` — Manajemen user & role (`admin` only)
- **Portal Gate Ticket Officer (`role:officer,admin,organizer`)**:
  - `GET /officer/checkin` — Scanner / input manual kode QR + rekap kehadiran
  - `POST /officer/checkin/verify` — Validasi atomik e-ticket (`Valid` -> `Used`)

---

## 7. Akun Demo & Skenario Pengujian

| Role | Email | Password | Hak Akses Utama |
|---|---|---|---|
| **Super Admin** | `admin@tiketin.test` | `tiketin123` | Semua modul shadcn Admin, kelola user, verifikasi pembayaran |
| **Event Organizer** | `organizer@tiketin.test` | `tiketin123` | Kelola event & tiket milik sendiri, pantau penjualan |
| **Ticket Officer** | `officer@tiketin.test` | `tiketin123` | Portal validasi QR & check-in peserta di lokasi |
| **Customer** | `customer@tiketin.test` | `tiketin123` | Pesan tiket, bayar via Midtrans Simulator, unduh E-Ticket QR |
