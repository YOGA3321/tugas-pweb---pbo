# Product Requirements Document (PRD)
# **PresensiKu** — Sistem Manajemen Presensi Kerja & Face Recognition Multi-User

- **Mata Kuliah**: Pemrograman Berbasis Kerangka Kerja (PBKK) — Evaluasi Akhir Semester (EAS)
- **Lokasi Proyek**: `/home/yoga/tugas/pbkk/eas`
- **Subdomain Target**: `https://presensi.lopyta.com`
- **Tim Pengembang (2 Orang)**:
  1. **Ageng Prayogo** — NRP: `5025241225`
  2. **Farrel Prastita Ramadhan** — NRP: `5025241219`
- **Status Dokumen**: **v1.2 Final Design Decisions (Menunggu Konfirmasi Pola Git Repo `demo/`)**
- **Referensi Domain**: Adaptasi modul *Work Attendance*, *Leave Management*, dan *Face Recognition* dari sistem Laravel PHP `prodistik`, dengan inspirasi UI bersih dari `mia.its.ac.id` + gaya shadcn/ui di atas **Bootstrap 5**.

---

## 1. Latar Belakang & Tujuan Proyek

Banyak sistem presensi di aplikasi besar (seperti modul kerja di `prodistik`) terikat pada infrastruktur kompleks (multi-container Docker, Laravel Octane/RoadRunner, Redis cluster, microservice Go, dan API berbayar). **PresensiKu** mengekstrak esensi sistem presensi kerja modern tersebut menjadi aplikasi HRD standalone yang **ringan, patuh standar UI Bootstrap 5, berbiaya minimal, dan langsung berjalan mulus di Shared Hosting** pada domain **`presensi.lopyta.com`**.

### Tujuan Utama
1. Menyediakan sistem presensi kerja multi-user yang dikendalikan terpusat oleh **HRD & Admin** menggunakan **Laravel 13 (PHP)** + **TypeScript** + **Bootstrap 5 bertema shadcn/ui**.
2. Mencegah kecurangan titip absen (*buddy punching*) dan pemalsuan lokasi (*Fake GPS*) melalui **verifikasi wajah live (Face Recognition)** + **wajib izin lokasi & peta OpenStreetMap (OSM)** untuk **semua peran (termasuk Admin & HRD)** + deteksi anomali lokasi berlapis.
3. Mendeteksi mode kerja **WFO vs WFA**, status keterlambatan, kepulangan cepat, dan kewajiban pencatatan rencana & realisasi aktivitas harian.
4. Menyediakan manajemen shift/jadwal kerja, kuota & persetujuan cuti/izin, serta rekap laporan kehadiran siap unduh.

---

## 2. Keputusan Arsitektur, UI/UX Bootstrap 5 & Target Infrastruktur

| Komponen | Pilihan Arsitektur | Alasan Teknis & Kesesuaian Target |
|---|---|---|
| **Backend Framework** | **Laravel 13 (PHP 8.3/8.4+)** | Struktur routing & middleware terbaru Laravel 13; 100% kompatibel dengan Apache/LiteSpeed Shared Hosting tanpa perlu daemon Golang/Octane. |
| **UI Framework (Wajib)** | **Bootstrap `5.3.x` — Custom shadcn/ui Theme** | Mematuhi aturan **wajib Bootstrap 5** (`container-fluid`, `row`/`col`, `card`, `table`, `modal`, `offcanvas`, `form-control`, `badge`) dengan **desain sendiri bergaya shadcn/ui** (*Zinc Monochrome* `#09090b`, `#ffffff`, `#f4f4f5`, border tipis `#e4e4e7`). **Tanpa jQuery & tanpa tampilan usang SB Admin 2.** |
| **Frontend Logic & Maps** | **Inertia React + TypeScript** *(atau Blade + TypeScript Vite — konfirmasi)* + **Leaflet (OpenStreetMap)** | TypeScript mengelola kamera Face Recognition, sampling lokasi GPS anti-tamper, serta peta **OpenStreetMap** interaktif & radius kantor. |
| **Database & Session** | **MySQL 8 / MariaDB 10.6+**, Session & Cache driver **`database`** | Menghilangkan ketergantungan **Redis** sehingga langsung jalan di MySQL bawaan Shared Hosting. |
| **Deployment Utama** | **Shared Hosting (`presensi.lopyta.com`)** | Deploy via build lokal (`npm run build` + `composer install --no-dev`), upload ke cPanel/DirectAdmin, `.env` production, dan Cron Job `schedule:run`. |

### 2.1 Mengapa Desain Sendiri Bertema shadcn di atas Bootstrap 5 (Bukan SB Admin 2)?
| Aspek | SB Admin 2 | Desain Sendiri Bertema shadcn + Bootstrap 5 (Direkomendasikan) |
|---|---|---|
| **Basis Framework CSS** | Aslinya **Bootstrap 4 + jQuery** (harus port manual ke BS5) | Native **Bootstrap 5.3** murni tanpa jQuery |
| **Estetika Visual** | Terlihat generik / template lama (border kiri berwarna tebal) | Modern, bersih, kontras tinggi (*Zinc monochrome*, border tipis `1px`, tombol primer hitam `#18181b`, dark badge kontras) |
| **Kesiapan Responsif** | Sidebar collapse pola lama | **Bootstrap 5 Offcanvas** drawer di mobile (`< 992px`) & full-width fluid workspace di desktop |
| **Integrasi TypeScript/React** | Tidak ramah komponen reaktif modern | Mudah dibungkus menjadi komponen Bootstrap 5 yang bersih & konsisten (`DESIGN.md` tokens) |

> **[KEPUTUSAN TERKUNCI #1 — Frontend Stack]:**
> Menggunakan **Laravel 13 (PHP)** + **Inertia React + TypeScript** + **Bootstrap 5.3 CSS/Grid** dengan tema bersih terinspirasi **myITS Academics + shadcn/ui** (*clean white sidebar, soft accent active pill, rounded cards, modal/popover Catatan Kehadiran, serta halaman Personalisasi Terang/Gelap + warna aksen*).

> **[KEPUTUSAN TERKUNCI #2 — Face Recognition Driver]:**
> Default **`FACE_DRIVER=browser`** (`@vladmandic/face-api` 128D descriptor langsung di TypeScript — gratis 100% di Shared Hosting), dengan dukungan opsional **`FACE_DRIVER=azure`** lewat `.env`.

---

## 3. Peran Pengguna & Hak Akses Dinamis (RBAC)

Sistem memulai dengan **4 peran bawaan** (`super-admin`, `hrd`, `supervisor`, `employee`) dan mendukung **Manajemen Role Dinamis (CRUD Role & Permission)** oleh `super-admin` / `hrd` — sehingga role baru dapat ditambahkan, diubah namanya, atau disesuaikan izin modulnya langsung dari panel admin tanpa ubah kode.

| Fitur / Modul | Super Admin (`super-admin`) | HRD / Manager (`hrd`) | Supervisor (`supervisor`) | Karyawan (`employee`) |
|---|:---:|:---:|:---:|:---:|
| Kelola User, Role Dinamis & Departemen | Ya (Penuh) | Kelola Karyawan & Role Terbatas | Lihat Anggota Divisi | Profil Sendiri |
| Pengaturan Lokasi Kantor & Face Driver | Ya | Ya (Lokasi & Jadwal) | Tidak | Tidak |
| Kelola Jadwal Kerja / Shift (`Normal`, `Ramadhan`, Custom) | Ya | Ya | Lihat | Lihat Jadwal Aktif |
| Kelola Hari Libur Nasional | Ya | Ya | Lihat | Lihat |
| Registrasi Wajah Sendiri | Ya | Ya | Ya | Ya |
| Registrasi / Reset Wajah Karyawan lain | Ya | Ya | Tidak | Tidak |
| Presensi Clock-In / Clock-Out (+ Face + Aktivitas) | Ya | Ya | Ya | Ya |
| Dashboard Monitoring Live & Siapa Belum Absen | Semua | Semua | Anggota Divisi | Ringkasan Pribadi |
| Koreksi Status Presensi Manual | Ya | Ya (Audit Logged) | Tidak | Tidak |
| Pengajuan Cuti / Izin & Cek Kuota | Ya | Ya (Pribadi) | Ya (Pribadi) | Ya |
| Approval / Reject Pengajuan Cuti | Ya | Ya (Semua) | Ya (Divisi Sendiri) | Tidak |
| Export Laporan Kehadiran (Excel / PDF) | Semua | Semua | Divisi Sendiri | Riwayat Sendiri |

---

## 4. Fitur Fungsional & Aturan Bisnis (Adaptasi `prodistik`)

### 4.1 Manajemen Wajah (`Face Recognition`)
1. **Pendaftaran Wajah (`POST /face/enroll`)**:
   - Karyawan membuka halaman Profil/Registrasi Wajah → menyalakan webcam → menangkap foto wajah yang menghadap kamera secara jelas (hanya 1 wajah terdeteksi, kualitas pencahayaan memadai).
   - Pada driver `browser`, menghasilkan array 128 angka float (`face_descriptor`) + menyimpan foto thumbnail ke `storage/app/private/faces/`.
   - HRD/Admin dapat mengaktifkan ulang/reset pendaftaran wajah jika karyawan berganti foto atau perangkat.
2. **Verifikasi Saat Clock-In (`POST /attendance/clock-in`)**:
   - Mengambil snapshot webcam langsung di browser (mendukung deteksi kedipan/gerakan ringan atau *live capture* timestamp agar mencegah foto layar/cetakan statis).
   - Backend membandingkan skor kemiripan (`confidence` / Euclidean distance). Jika tidak cocok dengan wajah user login, Clock-In **ditolak** dengan pesan tingkat kemiripan.

### 4.2 Lokasi OpenStreetMap, Mandatory GPS Gate & Pertahanan Anti-Fake GPS

1. **Wajib Akses Lokasi Untuk SEMUA Peran (Tanpa Pengecualian Admin/HRD)**:
   - Sebelum Clock-In **dan** Clock-Out, **Karyawan, Supervisor, HRD, maupun Super Admin WAJIB memberikan izin akses lokasi (`navigator.geolocation`)** dan memiliki koordinat GPS valid.
   - Jika izin lokasi ditolak (`PERMISSION_DENIED`), lokasi dimatikan, atau koordinat tidak valid, UI mengunci tombol presensi dan backend menolak request dengan HTTP `422`. **Admin/HRD tidak memiliki bypass lokasi pada presensi harian pribadi.**
2. **Integrasi Peta OpenStreetMap (Leaflet + Nominatim) & Scan Ulang Lokasi**:
   - UI menampilkan peta **OpenStreetMap** (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) lengkap dengan marker posisi user, marker titik kantor, dan lingkaran radius WFO.
   - Tersedia tombol **"Ambil Ulang Lokasi (Scan GPS Ulang)"** di samping peta agar user dapat memperbarui sampel GPS saat lokasi awal meleset akibat sinyal/cache Wi-Fi sebelum menekan Clock-In/Out.
   - Saat presensi, backend/client melakukan *reverse geocoding* ringan (OSM Nominatim + cache) untuk menyimpan nama jalan/area (`location_address`) beserta jarak Haversine ke kantor (`distance_meters`).
   - Pada Riwayat & Monitoring HRD, tiap baris kehadiran memiliki **Kartu/Popover "Catatan Kehadiran"** (terinspirasi UI `mia.its.ac.id`) yang menampilkan **Pencatat**, **Waktu**, **Koordinat + Mini Map Leaflet OpenStreetMap**, **Alamat IP**, **User Agent**, dan lencana status anomali GPS.
3. **Pertahanan Anti-Fake GPS Multi-Lapis & Kebijakan Penindakan (Keputusan: Hybrid)**:
   > **Transparansi Teknis:** Web browser tidak dapat membaca flag sistem *Mock Location* OS Android secara langsung seperti aplikasi APK native. Oleh karena itu, **PresensiKu** menerapkan **5 lapis deteksi & pencegahan spoofing**:
   - **Lapis 1 — Multi-Sample Live Sampling (`maximumAge: 0`, `enableHighAccuracy: true`)**: Browser mengambil **3 sampel koordinat beruntun** (~2 detik) setiap kali scan/ambil ulang lokasi. Sampel ditolak jika timestamp kedaluwarsa (`> 45 detik`), `accuracy <= 0`, atau `accuracy > batas maksimal` (`1500m`).
   - **Lapis 2 — Server-Issued Challenge Nonce**: Sebelum mengambil lokasi presensi, frontend meminta nonce singkat dari server (`GET /attendance/location-challenge`) untuk mencegah *replay/forgery payload* langsung melalui cURL/Postman.
   - **Lapis 3 — Server-Side Impossible Travel (Velocity Guard — BLOKIR)**: Membandingkan jarak Haversine & selisih waktu antara presensi terakhir user dengan lokasi baru. Jika kecepatan perpindahan mustahil (`> 250 km/jam` pada jarak `> 30 km`), presensi **otomatis ditolak**.
   - **Lapis 4 — Cross-Check IP Geolocation vs GPS & VPN Check (FLAG REVIEW HRD)**: Backend membandingkan estimasi wilayah/kota IP publik client terhadap koordinat GPS yang diklaim. Jika terdapat selisih mencurigakan (mis. ISP berbeda kota/datacenter VPN), sistem tetap mencatat presensi jika Face Verification lolos, namun memberi status **`is_location_suspicious = true`** + **`suspicion_reason`** untuk ditinjau merah di Dashboard HRD.
   - **Lapis 5 — Audit Bukti Ganda**: Foto wajah live + koordinat + IP + User Agent + `face_confidence` disimpan bersama setiap transaksi absensi.

### 4.3 Aturan Presensi Harian (`WorkTime`)
1. **Validasi Pra-Clock-In**:
   - Cek apakah hari ini hari kerja sesuai `work_schedules` aktif (mis. Senin–Jumat) dan **bukan** hari libur pada `national_holidays`.
   - Cek apakah user sedang berada pada rentang **cuti yang disetujui** (`leave_requests.status = 'approved'`). Jika sedang cuti, presensi diblokir otomatis.
   - Cek batas waktu akses shift: presensi dibuka paling cepat **30 menit sebelum `start_time`** dan ditolak jika melewati `end_time`.
   - Satu user hanya dapat memiliki 1 record `work_attendances` per tanggal.
2. **Penentuan Status & Mode Kerja (`WFO` vs `WFA`)**:
   - Toleransi keterlambatan default **20 menit** setelah `start_time`: `<= 20 menit` = **`Hadir`**, `> 20 menit` = **`Terlambat`**.
   - Penentuan `work_type` (`WFO` vs `WFA`): dihitung dari jarak Haversine koordinat GPS user terhadap titik `office_locations` aktif (misal radius `<= 150m` → `WFO`, di luar radius → `WFA`).
3. **Laporan Rencana & Realisasi Kerja (Anti-Fraud)**:
   - Saat **Clock-In**, user wajib mengisi **Rencana Aktivitas Kerja** minimal **100 karakter teks bersih** (HTML tag di-strip) dan menolak input karakter berulang beruntun `>= 3x` (seperti `aaa`, `...`, `111`).
   - Saat **Clock-Out**, sistem wajib verifikasi GPS kembali, lalu menghitung durasi kerja dalam menit. Jika pulang sebelum `end_time` dan durasi `< 180 menit`, status otomatis menjadi **`Pulang Cepat`** (atau **`Terlambat & Pulang Cepat`**).
   - User mengisi **Realisasi Pekerjaan** minimal **50 karakter bersih** setelah Clock-Out.

### 4.4 Manajemen Cuti, Izin & Kuota (`Leave Management`)
- Mendukung jenis cuti (`Cuti Tahunan`, `Sakit`, `Izin Khusus`) di tabel `leave_types`.
- Kuota cuti tahunan per user tersimpan di `user_leave_quotas` (`quota_days`, `used_days`).
- Perhitungan durasi pengajuan otomatis menghitung **hari kerja efektif** (melewati akhir pekan dan `national_holidays`).
- HRD/Supervisor dapat menyetujui atau menolak pengajuan dengan alasan (`review_note`), dan kuota terpotong atomik dalam `DB::transaction()` saat disetujui.

### 4.5 Dashboard HRD, Peta Kehadiran & Pelaporan
- Statistik periode (rentang tanggal): total jam kerja tiap karyawan, jumlah `Hadir`, `Terlambat`, `Pulang Cepat`, `WFO`, `WFA`, `Cuti`, jumlah **Anomali Lokasi (`Suspicious GPS`)**, dan deteksi karyawan **lupa Clock-Out** atau **belum presensi hari ini**.
- Panel tinjauan lokasi karyawan menampilkan **peta OpenStreetMap** berisi koordinat masuk & keluar setiap presensi beserta status verifikasi IP/GPS.
- Koreksi manual oleh HRD dicatat pada `attendance_audit_logs` (nilai lama vs nilai baru + alasan).
- Export laporan dalam format CSV/Excel (`maatwebsite/excel` atau stream CSV ringan) dan cetak PDF (`barryvdh/laravel-dompdf` atau print view).

---

## 5. Desain Basis Data (13 Tabel Relasional MySQL/MariaDB)

```text
roles ──< users ──< user_face_data (1:1)
            │
            ├──< work_attendances ──< work_activities
            ├──< user_leave_quotas >── leave_types
            └──< leave_requests    >── leave_types

departments ──< users
office_locations (GPS lat/lng, radius_meters, allowed_ip_prefix)
work_schedules (name, start_time, end_time, work_days JSON, late_tolerance_min, is_active)
national_holidays (date, name, type, is_holiday)
attendance_audit_logs (user_id, actor_id, target_table, target_id, action, payload JSON)
```

### Ringkasan Kolom Kunci
1. **`roles`**: `id`, `name`, `slug` (`super-admin`, `hrd`, `supervisor`, `employee`), `description`
2. **`departments`**: `id`, `name`, `code`, `head_user_id`
3. **`office_locations`**: `id`, `name`, `address`, `latitude`, `longitude`, `radius_meters`, `allowed_ip_prefix`, `is_active`
4. **`users`**: `id`, `role_id`, `department_id`, `employee_code` (NIP/ID), `name`, `email`, `password`, `phone`, `position`, `status` (`active`/`inactive`), `timezone` (`Asia/Jakarta`)
5. **`user_face_data`**: `id`, `user_id` (UNIQUE), `driver` (`browser`/`azure`), `face_descriptor` (JSON/LONGTEXT), `person_id` (nullable), `persisted_face_id` (nullable), `image_path`, `quality_score`, `status` (`scanned`/`pending`/`failed`), `last_scanned_at`
6. **`work_schedules`**: `id`, `name` (`Normal`, `Ramadhan`), `start_time`, `end_time`, `work_days` (JSON `[1,2,3,4,5]`), `late_tolerance_minutes` (`20`), `early_access_minutes` (`30`), `is_active`
7. **`work_attendances`**: `id`, `user_id`, `office_location_id` (nullable), `date`, `clock_in_at`, `clock_out_at`, `work_type` (`WFO`/`WFA`/`Cuti`), `latitude`, `longitude`, `accuracy_meters`, `distance_meters`, `location_address` (OSM Nominatim), `checkout_latitude`, `checkout_longitude`, `checkout_address`, `ip_address`, `location_label`, `is_location_suspicious` (bool), `suspicion_reason`, `sampled_at`, `status` (`Hadir`/`Terlambat`/`Pulang Cepat`/`Terlambat & Pulang Cepat`/`Tidak Melakukan Presensi`/`Sedang Cuti`), `face_confidence`, `timezone`
8. **`work_activities`**: `id`, `work_attendance_id`, `plan_description`, `realisasi_description`
9. **`leave_types`**: `id`, `name`, `default_quota`, `requires_attachment`, `is_paid`
10. **`user_leave_quotas`**: `id`, `user_id`, `leave_type_id`, `year`, `total_quota`, `used_days`
11. **`leave_requests`**: `id`, `user_id`, `leave_type_id`, `start_date`, `end_date`, `total_days`, `reason`, `attachment_path`, `status` (`pending`/`approved`/`rejected`/`cancelled`), `reviewed_by`, `reviewed_at`, `review_note`
12. **`national_holidays`**: `id`, `date`, `name`, `type`, `is_holiday`
13. **`attendance_audit_logs`**: `id`, `actor_id`, `action`, `description`, `meta` (JSON), `ip_address`, `created_at`
*(Ditambah tabel bawaan Laravel 13: `sessions`, `cache`, `jobs` untuk mendukung shared hosting tanpa Redis).*

---

## 6. Rancangan `.env` (Disederhanakan dari `prodistik` untuk Shared Hosting)

```ini
APP_NAME="PresensiKu"
APP_ENV=production
APP_KEY=
APP_DEBUG=false
APP_URL=https://presensi.lopyta.com
ASSET_URL=https://presensi.lopyta.com
APP_TIMEZONE=UTC
APP_LOCALE=id
APP_FALLBACK_LOCALE=id

LOG_CHANNEL=daily
LOG_LEVEL=error

# Database:
# - Lokal Ubuntu MariaDB Native: Port 3305
# - Server Shared Hosting Production: Port 3306
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3305
DB_DATABASE=db_presensiku
DB_USERNAME=presensiku
DB_PASSWORD=presensiku123

# Shared Hosting Friendly Drivers (Tanpa Redis / Octane Daemon)
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=database
FILESYSTEM_DISK=local

# Face Recognition Driver: 'browser' (Gratis TypeScript 128D) atau 'azure'
FACE_DRIVER=browser
FACE_MIN_CONFIDENCE=0.55
AZURE_FACE_KEY=
AZURE_FACE_ENDPOINT=
AZURE_FACE_PERSON_GROUP_ID=presensiku_faces

# Aturan WFO / WFA & Anti-Fake GPS
ATTENDANCE_OFFICE_RADIUS_METERS=150
ATTENDANCE_LATE_TOLERANCE_MINUTES=20
GPS_STRICT_BLOCK_ANOMALY=false
GPS_MAX_ACCURACY_METERS=1500
GPS_MAX_SAMPLE_AGE_SECONDS=45
GPS_MAX_TRAVEL_SPEED_KMH=250
NOMINATIM_USER_AGENT="PresensiKu/1.0 (https://presensi.lopyta.com)"

# Email (SMTP cPanel / Lopyta Gateway)
MAIL_MAILER=smtp
MAIL_HOST=mail.lopyta.com
MAIL_PORT=465
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_ENCRYPTION=ssl
MAIL_FROM_ADDRESS="presensi@lopyta.com"
MAIL_FROM_NAME="${APP_NAME}"
```

---

## 7. Strategi Deployment & Konfigurasi Domain `presensi.lopyta.com`

### 7.1 Jalur Utama: Shared Hosting (Build Manual — Tanpa Docker di Server)
1. **Build Lokal (Manual)**:
   - Jalankan `composer install --no-dev --optimize-autoloader`
   - Jalankan `npm ci && npm run build` agar seluruh kode React/TypeScript terkompilasi ke folder statis `public/build/` (host Shared Hosting **tidak** perlu Node.js).
2. **Struktur Upload ke cPanel / DirectAdmin**:
   - Letakkan core Laravel (`app/`, `bootstrap/`, `config/`, `database/`, `routes/`, `storage/`, `vendor/`, `.env`) di `/home/<user>/presensiku_core/`.
   - Letakkan isi `public/` di document root subdomain `presensi.lopyta.com` (`/home/<user>/presensi.lopyta.com/`) atau arahkan Document Root subdomain langsung ke `/.../public` bila panel mengizinkan.
   - Pastikan PHP version di subdomain diatur ke **PHP 8.3 atau 8.4** dengan ekstensi aktif (`pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `gd`, `intl`).
   - Pasang 1 baris Cron Job di cPanel (per 5 menit / per menit):
     `php /home/<user>/presensiku_core/artisan schedule:run >> /dev/null 2>&1`

### 7.2 Opsi Sekunder (Jika Suatu Saat Pindah ke VPS: Docker + Nginx)
Walaupun tidak wajib di Shared Hosting, rancangan Nginx jika menggunakan VPS untuk subdomain `presensi.lopyta.com` jauh lebih ringkas dibanding `prodistik.conf` karena langsung melayani root `/` tanpa subpath rewrite dan tanpa Go engine:

```nginx
server {
    listen 80;
    server_name presensi.lopyta.com;
    # Diarahkan ke HTTPS oleh Certbot / Cloudflare SSL

    root /var/www/presensiku/public;
    index index.php;
    client_max_body_size 15M; # Cukup untuk foto presensi & lampiran cuti

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Permissions-Policy "camera=(self), geolocation=(self), microphone=()" always;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass 127.0.0.1:9000; # PHP-FPM (atau php-fpm socket)
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
    }

    location ~ /\.(?!well-known).* { deny all; }
}
```
> **Penting:** Header `Permissions-Policy "camera=(self), geolocation=(self)"` wajib mengizinkan kamera & GPS pada domain `https://presensi.lopyta.com` agar fitur Face Recognition dan lokasi WFO berfungsi di browser modern (wajib HTTPS di produksi).

---

## 8. Konsep Rancangan Desain UI/UX (Bootstrap 5 + Inspirasi myITS + shadcn)

Mengikuti referensi `mia.its.ac.id` digabung dengan kebersihan **shadcn/ui** langsung di atas **Bootstrap 5.3**:
- **Layout Console**: White crisp left sidebar (`256px`) dengan menu aktif berlatar **Soft Accent Pill** (terinspirasi `mia.its.ac.id`) + badge section (`Menu`, `Manajemen HRD`, `Settings`), berubah menjadi **Bootstrap `offcanvas-start` Drawer** di tablet/mobile (`< 992px`), dan kanvas utama `container-fluid` penuh kanan–kiri.
- **Personalisasi Tema**: Mendukung toggle **Mode Terang / Mode Gelap**, pilihan **7 Warna Aksen** (Default Blue myITS, Zinc/Black shadcn, Emerald, Indigo, Amber, Rose, Teal), dan pilihan **Bahasa (`ID` / `EN`)** melalui CSS custom properties di atas Bootstrap 5 (`[data-bs-theme="light|dark"]`).
- **Halaman & Komponen Kunci**:
  1. **Presensi Kerja & Check-In**: Header shift aktif + status GPS; panel kiri **Live Camera Face Recognition**; panel kanan **Peta OpenStreetMap Interaktif** (lingkaran radius WFO + tombol **Ambil Ulang Lokasi / Scan GPS Ulang**) + editor Rencana/Realisasi Kerja.
  2. **Riwayat & Detail Catatan Kehadiran**: Popover/Card **Catatan Kehadiran** ala `mia.its.ac.id` (Pencatat, Waktu, Koordinat + Mini Peta Leaflet OSM, IP Address, User Agent, Face Confidence, Badge Anomali).
  3. **Dashboard HRD & Role Manager**: 4 KPI Card, peta sebaran presensi, daftar belum presensi, approval cuti, serta halaman **Manajemen Role Dinamis** agar Admin/HRD bisa menambah atau mengubah role.

---

## 9. Rencana Implementasi Bertahap & Pembagian Kerja (Tim 2 Orang)

| Fase | Modul & Task Utama | PIC Utama | Kriteria Verifikasi |
|---|---|---|---|
| **Fase 1** | **Inisialisasi Laravel 13 + TypeScript + Bootstrap 5 (`myITS + shadcn` CSS Tokens)** (`composer create-project`, 13 migrasi + seeder role/user/jadwal/kantor, MariaDB lokal port `3305`) | Ageng & Farrel | `php artisan migrate:fresh --seed` & `npm run build` sukses |
| **Fase 2** | **Autentikasi, Dynamic RBAC & Master Data HRD** (Login, CRUD Role & Permission dinamis, CRUD User/Departemen, Office Locations di peta OSM, WorkSchedules, Hari Libur) | Farrel | Non-HRD ditolak menu HRD (`403`), Admin/HRD dapat menambah/mengubah role |
| **Fase 3** | **Face Recognition Engine & UI Kamera TypeScript** (Registrasi wajah + adapter `BrowserFaceDriver` 128D & `AzureFaceDriver`) | Ageng | Wajah terdaftar tersimpan, wajah orang lain/tanpa wajah ditolak |
| **Fase 4** | **OpenStreetMap + Ambil Ulang Lokasi + Anti-Fake GPS & Clock-In/Out** (3-sample live GPS, challenge nonce, velocity check, reverse geocode OSM, popover Catatan Kehadiran, rencana/realisasi kerja) | Ageng | Semua role (termasuk Admin) wajib izin GPS, tombol scan ulang & anomali bekerja |
| **Fase 5** | **Manajemen Cuti/Izin, Personalisasi UI & Export HRD** (Pengajuan cuti, approval potong kuota, Light/Dark + 7 warna aksen, rekap & export CSV/PDF) | Farrel | Cuti disetujui memblokir Clock-In, mode gelap & laporan berjalan baik |
| **Fase 6** | **Packaging Build Manual & Setup Git Deploy (`presensi.lopyta.com`)** (`npm run build`, `.htaccess`, konfigurasi Git Subtree / Submodule + `.env.example` port `3306`) | Ageng & Farrel | Uji E2E desktop & mobile + siap `git pull` di Shared Hosting |

---

## 10. Strategi Git-in-Git (`pbkk/eas/demo` → GitHub Server Shared Hosting)

Karena server Shared Hosting tidak menjalankan `npm run build`, repo deploy `demo/` nantinya men-track hasil `public/build/` (dan opsional `vendor/` jika cPanel tidak punya Composer) agar di server cukup `git pull`:

- **Opsi A (`git subtree` Dual-Remote — Direkomendasikan)**: Folder `pbkk/eas/demo/` tidak memakai `.git` terpisah di dalam subfolder (sehingga tidak ada risiko *gitlink* kosong di GitHub kuliah `tugas-pweb---pbo`), dan isi folder `demo/` bisa langsung di-push ke root repo GitHub kedua (`presensiku`) dengan 1 perintah `git subtree push --prefix=pbkk/eas/demo <remote> main`.
- **Opsi B (Git Submodule `pbkk/eas/demo/.git`)**: `pbkk/eas/demo/` memiliki `.git` dan remote `origin` sendiri secara resmi melalui `.gitmodules` di repo induk (syarat: repo GitHub `presensiku` harus **Public** supaya dosen tetap bisa membuka source-nya dari GitHub tugas).

Silakan konfirmasi pilihan pola Git (**Opsi A Dual-Remote Subtree** vs **Opsi B Git Submodule**, beserta URL repo GitHub kedua jika sudah dibuat) sebelum saya mulai membuat aplikasi di `pbkk/eas/demo/`!
