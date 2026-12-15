# PresensiKu — Sistem Manajemen Presensi Kerja & Face Recognition Multi-User

**Tim Pengembang (PBKK — EAS):**
- **Ageng Prayogo** (`5025241225`)
- **Farrel Prastita Ramadhan** (`5025241219`)

---

## 1. Menjalankan Secara Lokal (SQLite / MariaDB 3305)

```bash
cd pbkk/eas/demo
composer install
npm install && npm run build
php artisan migrate:fresh --seed
php artisan serve --port 8094
```
Buka `http://127.0.0.1:8094/login` — akun demo tersedia untuk klik langsung (`admin@presensiku.test`, `hrd@presensiku.test`, `supervisor@presensiku.test`, `staff@presensiku.test`, password: `presensi123`).

> Jika ingin menguji dengan **MariaDB Native Ubuntu (port `3305`)**, ubah bagian `DB_*` pada `.env`:
> `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3305`, `DB_DATABASE=db_presensiku`, lalu `php artisan migrate:fresh --seed`.

---

## 2. Deploy ke Shared Hosting Hostinger (`presensi.lopyta.com`)

### A. Push Update Build Lokal ke Repo GitHub Deploy (`presensiku`)
Setiap kali selesai mengubah kode TypeScript / Laravel di repo induk `/home/yoga/tugas`:
```bash
npm --prefix pbkk/eas/demo run build
git add pbkk/eas/demo
git commit -m "chore: update PresensiKu build"
git push origin main
git subtree push --prefix=pbkk/eas/demo presensiku main
```

### B. Setup di Hostinger hPanel (Auto-Deploy Git + SSH `deploy.sh`)
1. Di **hPanel → Tingkat Lanjut → GIT**:
   - **Repositori**: `git@github.com:YOGA3321/presensiku.git`
   - **Branch**: `main`
   - **Direktori**: folder tujuan (misal `presensi` sesuai konfigurasi subdomain `presensi.lopyta.com`).
2. Pastikan versi PHP subdomain diset minimal **PHP 8.3 / 8.4**.
3. Masuk ke folder aplikasi lewat **SSH** lalu cukup jalankan script 1 baris [`deploy.sh`](deploy.sh):
   ```bash
   # Pertama kali (otomatis salin .env.example & generate APP_KEY jika .env belum ada):
   bash deploy.sh

   # Setelah mengisi DB_PORT=3306 & kredensial MySQL Hostinger di .env:
   bash deploy.sh --seed
   ```
4. **Perintah cepat untuk update atau refresh selanjutnya**:
   - `bash deploy.sh` — Composer install, bersihkan cache lama, migrate, storage:link, cache ulang `config/route/view`.
   - `bash deploy.sh --clear` — Bersihkan seluruh cache Laravel (`optimize:clear`, `config:clear`, `route:clear`, `view:clear`).
   - `bash deploy.sh --fresh` — Reset ulang seluruh tabel dan isi seeder demo *(hati-hati: data lama terhapus)*.
   - Jika default `php` di SSH versi lama, jalankan: `PHP_BIN=/usr/bin/php84 bash deploy.sh`.
