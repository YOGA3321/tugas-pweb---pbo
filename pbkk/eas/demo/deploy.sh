#!/usr/bin/env bash
# =====================================================================
# PresensiKu — Hostinger Shared Hosting Setup & Cache Refresh Script
# Penggunaan di SSH Server:
#   bash deploy.sh           -> Update deploy (composer, migrate, link, cache refresh)
#   bash deploy.sh --seed    -> Pertama kali deploy / jalankan seeder akun demo
#   bash deploy.sh --fresh   -> Reset ulang database + seed (HATI-HATI: hapus data!)
#   bash deploy.sh --clear   -> Bersihkan semua cache tanpa install/migrate
# =====================================================================

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

MODE="${1:-deploy}"
PHP_BIN="${PHP_BIN:-php}"

echo "=================================================="
echo " PresensiKu Deploy Helper [$MODE]"
echo " Folder: $APP_DIR"
echo "=================================================="

# Mode khusus bersihkan cache saja
if [ "$MODE" = "--clear" ]; then
    echo "-> Membersihkan semua cache Laravel..."
    "$PHP_BIN" artisan optimize:clear
    "$PHP_BIN" artisan config:clear
    "$PHP_BIN" artisan route:clear
    "$PHP_BIN" artisan view:clear
    "$PHP_BIN" artisan cache:clear
    echo "Selesai membersihkan cache!"
    exit 0
fi

# Pastikan .env tersedia
if [ ! -f ".env" ]; then
    echo "-> File .env belum ada, menyalin dari .env.example..."
    cp .env.example .env
    "$PHP_BIN" artisan key:generate --force
    echo ""
    echo "PERHATIAN: File .env baru saja dibuat."
    echo "Silakan isi kredensial database Hostinger (DB_PORT=3306, DB_DATABASE, DB_USERNAME, DB_PASSWORD)"
    echo "lalu jalankan ulang: bash deploy.sh --seed"
    exit 0
fi

# Generate APP_KEY otomatis jika masih kosong
if grep -qE '^APP_KEY=[[:space:]]*$' .env; then
    echo "-> Mengisi APP_KEY baru..."
    "$PHP_BIN" artisan key:generate --force
fi

# Install dependensi PHP via Composer jika tersedia
if command -v composer >/dev/null 2>&1; then
    echo "-> Menjalankan composer install (--no-dev --optimize-autoloader)..."
    composer install --no-dev --optimize-autoloader --no-interaction
else
    echo "-> [Skip] Composer CLI tidak ditemukan di PATH, pastikan vendor/ sudah terpasang."
fi

# Pastikan izin writable folder storage & cache
mkdir -p storage/app/public storage/app/private/faces storage/app/private/attendance-snaps \
    storage/framework/cache/data storage/framework/sessions storage/framework/views \
    storage/logs bootstrap/cache
chmod -R 775 storage bootstrap/cache || true

# Bersihkan cache lama sebelum migrasi
echo "-> Membersihkan cache lama..."
"$PHP_BIN" artisan optimize:clear || true

# Jalankan migrasi / seeding sesuai argumen
if [ "$MODE" = "--fresh" ]; then
    echo "-> Menjalankan migrate:fresh --seed --force..."
    "$PHP_BIN" artisan migrate:fresh --seed --force
elif [ "$MODE" = "--seed" ]; then
    echo "-> Menjalankan migrate --seed --force..."
    "$PHP_BIN" artisan migrate --seed --force
else
    echo "-> Menjalankan migrate --force..."
    "$PHP_BIN" artisan migrate --force
fi

# Storage symlink
echo "-> Menghubungkan storage link..."
"$PHP_BIN" artisan storage:link --force || true

# Optimasi cache produksi
echo "-> Membangun cache produksi (config, route, view)..."
"$PHP_BIN" artisan config:cache
"$PHP_BIN" artisan route:cache
"$PHP_BIN" artisan view:cache

echo ""
echo "=================================================="
echo " Deploy & Refresh PresensiKu SELESAI!"
echo "=================================================="
