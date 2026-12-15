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

## 2. Deploy ke Shared Hosting (`presensi.lopyta.com`) via Git Subtree + SSH

Karena `public/build/` sudah di-commit ke Git dan hosting Anda menyediakan SSH + Composer CLI:

### A. Push Khusus Folder `demo/` ke Repo GitHub Kedua (`presensiku`)
Buat repository baru kosong di GitHub Anda (misal `https://github.com/YOGA3321/presensiku.git`), lalu daftarkan dari folder root `/home/yoga/tugas`:

```bash
git remote add presensiku git@github.com:YOGA3321/presensiku.git
npm --prefix pbkk/eas/demo run build
git add pbkk/eas/demo/public/build
git commit -m "build: update Vite production assets"
git subtree push --prefix=pbkk/eas/demo presensiku main
```
Dengan cara ini:
1. Seluruh kode tetap utuh di repo kuliah `tugas-pweb---pbo`.
2. Repo `presensiku` hanya berisi isi `pbkk/eas/demo/` di level root (langsung `app/`, `public/`, `composer.json`, `public/build/`).

### B. Tarik & Jalankan di Shared Hosting via SSH
Di server Shared Hosting untuk subdomain `presensi.lopyta.com` (MySQL/MariaDB port **`3306`**):

```bash
git clone git@github.com:YOGA3321/presensiku.git presensiku
cd presensiku
composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
# Edit .env: isi DB_HOST=127.0.0.1, DB_PORT=3306, DB_DATABASE, DB_USERNAME, DB_PASSWORD, APP_URL=https://presensi.lopyta.com
php artisan migrate --force
php artisan db:seed --force
php artisan storage:link
```
Pastikan Document Root subdomain `presensi.lopyta.com` mengarah ke folder `public/` (dan PHP versi `>= 8.3/8.4`), lalu setiap kali update kode di lokal cukup jalankan `git subtree push` dan di server cukup `git pull && php artisan migrate --force`.
