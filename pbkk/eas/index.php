<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Evaluasi Akhir Semester (EAS): PresensiKu (Laravel 13 + TypeScript + Bootstrap 5) - PBKK</title>

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">

    <link rel="stylesheet" href="../../css/style.css?v=<?= time() ?>">
    <style>
        .badge-subject {
            display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 20px;
            font-size: 0.82rem; font-weight: 600; background: rgba(124, 58, 237, 0.12); color: var(--pbkk-color); margin-bottom: 15px;
        }
        .github-box {
            display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;
            background: linear-gradient(135deg, rgba(15, 23, 42, 0.04), rgba(124, 58, 237, 0.06));
            border: 1px solid rgba(124, 58, 237, 0.25); border-radius: var(--radius-md); padding: 16px 20px; margin: 20px 0 25px;
        }
        .github-box-info strong { display: block; color: var(--text-heading); font-size: 0.96rem; }
        .github-box-info span { font-size: 0.86rem; color: var(--text-muted); word-break: break-all; }
        .btn-github {
            display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 10px;
            background: #1e293b; color: #ffffff !important; text-decoration: none; font-size: 0.88rem; font-weight: 600; transition: var(--transition);
        }
        .btn-github:hover { background: var(--pbkk-color); transform: translateY(-2px); }
        .code-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 25px 0; }
        .code-summary-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-raised-sm); }
        .code-summary-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1.02rem; }
        .code-summary-box p { margin: 0; font-size: 0.9rem; line-height: 1.6; color: var(--text-muted); }
        .architecture-card { background: linear-gradient(135deg, rgba(2, 132, 199, 0.05), rgba(124, 58, 237, 0.05)); border: 1px solid rgba(2, 132, 199, 0.22); border-radius: var(--radius-md); padding: 24px; margin: 25px 0; }
        .architecture-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 15px; margin-top: 15px; }
        .architecture-step { background: var(--bg-color); padding: 15px; border-radius: var(--radius-sm); box-shadow: var(--shadow-raised-sm); border-left: 3px solid #0284c7; }
        .architecture-step strong { display: block; color: var(--text-heading); margin-bottom: 5px; font-size: 0.95rem; }
        .architecture-step span { font-size: 0.85rem; color: var(--text-muted); line-height: 1.45; display: block; }
        .test-table { width: 100%; border-collapse: collapse; margin: 20px 0; background-color: var(--bg-color); border-radius: var(--radius-md); overflow: hidden; box-shadow: var(--shadow-raised-sm); }
        .test-table th, .test-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid rgba(163, 177, 198, 0.3); font-size: 0.9rem; }
        .test-table th { background: rgba(124, 58, 237, 0.12); color: var(--pbkk-color); font-weight: 700; }
        .status-badge-ok { background: rgba(16, 185, 129, 0.15); color: #059669; padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; font-weight: 700; white-space: nowrap; }
        .qa-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); margin-bottom: 20px; }
        .qa-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1rem; }
        .qa-box p { margin: 0; font-size: 0.93rem; color: var(--text-muted); line-height: 1.6; }
        .screenshot-frame { background-color: var(--bg-color); padding: 18px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); text-align: center; margin: 20px 0; }
        .screenshot-frame img { max-width: 100%; height: auto; margin: 0; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.35); }
        .screenshot-caption { margin-top: 10px; font-size: 0.85rem; color: var(--text-muted); }
    </style>
</head>
<body>

    <div class="container">
        <a href="../" class="tombol-kembali">&larr; Kembali ke Daftar Tugas PBKK</a>

        <div class="konten-tugas">
            <span class="badge-subject">🎯 Evaluasi Akhir Semester (EAS) &bull; PBKK</span>
            <h1>PresensiKu: Sistem Presensi Kerja Multi-User, Face Recognition AI &amp; OpenStreetMap Anti-Fake GPS</h1>

            <div class="meta-info">
                <strong>Anggota Tim:</strong> Ageng Prayogo (<code>5025241225</code>) &amp; Farrel Prastita Ramadhan (<code>5025241219</code>) &bull;
                <strong>Stack:</strong> Laravel 13 (PHP 8.5), Inertia React, TypeScript, Bootstrap 5.3, Leaflet OpenStreetMap, <code>@vladmandic/face-api</code> &bull;
                <strong>Target Subdomain:</strong> <code>https://presensi.lopyta.com</code>
            </div>

            <div class="github-box">
                <div class="github-box-info">
                    <strong>📦 Source Code Aplikasi, PRD &amp; Panduan Deploy Shared Hosting</strong>
                    <span>https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/eas</span>
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <a href="PRD_PRESENSIKU.md" target="_blank" class="btn-github" style="background:#0284c7;">📄 PRD PresensiKu</a>
                    <a href="https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/eas/demo" target="_blank" rel="noopener noreferrer" class="btn-github">🔗 Source Code Laravel 13 &rarr;</a>
                </div>
            </div>

            <hr>

            <!-- 1. Ringkasan Proyek -->
            <h2>1. Latar Belakang &amp; Arsitektur Sistem</h2>
            <p>
                <strong>PresensiKu</strong> merupakan sistem presensi kerja modern multi-user yang diadaptasi dari modul absensi kerja <code>prodistik</code> menjadi aplikasi mandiri yang ringan dan <strong>siap di-deploy langsung di Shared Hosting</strong> pada subdomain <code>presensi.lopyta.com</code> (driver session/cache/queue berbasis database tanpa mewajibkan Redis atau daemon Docker di produksi).
            </p>
            <p>
                Antarmuka dirancang khusus dari nol menggunakan <strong>Bootstrap 5.3</strong> dengan estetika gabungan <em>myITS Academics</em> (sidebar putih bersih, soft-accent active pill, kartu/popover Catatan Kehadiran lengkap dengan mini-map, halaman Personalisasi Light/Dark + 7 Warna Aksen) dan presisi komponen <em>shadcn/ui</em>, tanpa jQuery.
            </p>

            <div class="architecture-card">
                <h3 style="margin-top:0; color:var(--text-heading); font-size:1.12rem;">🛡️ 4 Pilar Keamanan &amp; Modul Inti PresensiKu</h3>
                <div class="architecture-grid">
                    <div class="architecture-step">
                        <strong>1. Face Recognition Dual-Driver</strong>
                        <span>Default memakai <code>@vladmandic/face-api</code> (ekstraksi 128D vektor wajah langsung di browser — 100% gratis untuk Shared Hosting), serta mendukung driver opsional Azure Face API via <code>.env</code>.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>2. OpenStreetMap &amp; Wajib GPS</strong>
                        <span>Setiap role (termasuk HRD &amp; Super Admin) wajib mengizinkan GPS untuk Clock-In/Out. Dilengkapi tombol <strong>Ambil Ulang Lokasi</strong> dan peta radius kantor (WFO vs WFA).</span>
                    </div>
                    <div class="architecture-step">
                        <strong>3. Anti-Fake GPS 5 Lapis</strong>
                        <span>Kombinasi 3x live GPS sampling, server challenge nonce, <em>Teleportation Velocity Guard</em> (blokir &gt;250 km/jam), cross-check IP vs GPS, serta audit snapshot wajah.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>4. Dynamic RBAC &amp; HRD Ops</strong>
                        <span>Role &amp; hak akses dapat ditambah/diubah dinamis di panel admin, plus manajemen jadwal shift (Normal/Ramadhan), approval cuti kuota atomik, dan Export CSV.</span>
                    </div>
                </div>
            </div>

            <!-- 2. Skema Data & Deploy -->
            <h2>2. Skema Basis Data &amp; Strategi Git Subtree Shared Hosting</h2>
            <div class="code-summary-grid">
                <div class="code-summary-box">
                    <h4>🗄️ 13 Tabel Relasional</h4>
                    <p><code>roles</code> (dinamis JSON permissions), <code>departments</code>, <code>office_locations</code>, <code>users</code>, <code>user_face_data</code>, <code>work_schedules</code>, <code>national_holidays</code>, <code>work_attendances</code>, <code>work_activities</code>, <code>leave_types</code>, <code>user_leave_quotas</code>, <code>leave_requests</code>, dan <code>attendance_audit_logs</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>🚀 Build Lokal + Git Subtree</h4>
                    <p>Asset React TypeScript &amp; Bootstrap 5 dikompilasi lokal lewat <code>npm run build</code> ke <code>public/build/</code> dan ikut ter-track. Untuk deploy ke server Shared Hosting, folder <code>demo/</code> di-push via <code>git subtree push</code> ke repo deploy agar server cukup <code>git pull</code> &amp; <code>composer install --no-dev</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>⚙️ Multi-Database Ready</h4>
                    <p>Konfigurasi lokal mendukung pengujian langsung memakai <strong>SQLite</strong> atau <strong>MariaDB Port <code>3305</code></strong>, sementara <code>.env.example</code> telah disiapkan untuk <strong>MySQL/MariaDB Port <code>3306</code></strong> di server Shared Hosting.</p>
                </div>
            </div>

            <!-- 3. Hasil Pengujian -->
            <h2>3. Pengujian Otomatis PHPUnit &amp; Responsivitas Multi-Device</h2>
            <p>
                Pengujian dijalankan lewat <code>php artisan test</code> (7 Feature Tests, 24 assertions) serta verifikasi headless Google Chrome pada layar Desktop (<code>1920px</code>, <code>1600px</code>, <code>1440px</code>) dan Mobile (<code>390px</code>):
            </p>
            <table class="test-table">
                <thead>
                    <tr>
                        <th>Skenario Pengujian</th>
                        <th>Target / Kondisi Uji</th>
                        <th>Hasil Aktual</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Isolasi RBAC &amp; Dynamic Role</td>
                        <td>Karyawan akses <code>/hrd/dashboard</code>; HRD akses <code>/admin/roles</code>; Admin buat role <em>Kepala Cabang</em></td>
                        <td>Unauthorized ditolak <code>403</code>; Role baru dinamis tersimpan &amp; izin aktif.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Mandatory GPS (Semua Role)</td>
                        <td>Super Admin mencoba <code>POST /attendance/clock-in</code> tanpa koordinat GPS</td>
                        <td>Ditolak server validasi <code>latitude</code> wajib (tidak ada bypass admin).</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Anti-Fake GPS Velocity Guard</td>
                        <td>Melompat &gt; 600 km (Surabaya &rarr; Jakarta) dalam 10 menit dari presensi terakhir</td>
                        <td>Diblokir dengan error <em>Anomali teleportasi terdeteksi</em>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Face Recognition + Clock-In/Out</td>
                        <td>Uji vektor wajah salah vs vektor wajah cocok + Clock-Out GPS + Realisasi</td>
                        <td>Wajah salah ditolak; wajah cocok masuk <code>WFO</code> + Clock-Out + Realisasi tersimpan.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>TypeScript Check &amp; Multi-Device</td>
                        <td><code>npx tsc --noEmit</code>, <code>npm run build</code>, &amp; Chromium <code>1920px</code> + <code>390px</code></td>
                        <td>0 error TS/Vite; seluruh viewport memenuhi <code>scrollWidth &lt;= innerWidth</code>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                </tbody>
            </table>

            <!-- 4. Screenshots -->
            <h2>4. Dokumentasi Antarmuka Aplikasi</h2>

            <div class="screenshot-frame">
                <img src="screenshots/01-login.png" alt="Login PresensiKu">
                <div class="screenshot-caption">Gambar 1: Halaman Login Bootstrap 5 lengkap dengan pilihan 4 akun demo (Super Admin, HRD Manager, Supervisor, Karyawan).</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/02-presensi-worktime.png" alt="Presensi Kerja Live Face AI dan OpenStreetMap">
                <div class="screenshot-caption">Gambar 2: Halaman Presensi Kerja — Verifikasi Wajah 128D live di kiri, Peta OpenStreetMap radius WFO + tombol Ambil Ulang Lokasi di kanan.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/03-catatan-kehadiran-osm.png" alt="Modal Catatan Kehadiran OpenStreetMap">
                <div class="screenshot-caption">Gambar 3: Modal Catatan Kehadiran (terinspirasi myITS) — Koordinat, Mini Peta Leaflet OSM, Alamat IP, User Agent, dan skor Verifikasi Wajah.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/04-hrd-dashboard-full.png" alt="Dashboard Monitoring HRD 1920px Full Width">
                <div class="screenshot-caption">Gambar 4: Dashboard Monitoring HRD Full-Width Desktop (1920px) — 4 KPI Card, Peta Sebaran Presensi (WFO/WFA/Anomali), log audit &amp; Export CSV.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/05-admin-roles.png" alt="Manajemen Role Dinamis RBAC">
                <div class="screenshot-caption">Gambar 5: Manajemen Role Dinamis — Tambah role custom dan atur checkbox hak akses per modul secara langsung.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/06-personalisasi.png" alt="Personalisasi Mode Terang Gelap dan 7 Warna Aksen">
                <div class="screenshot-caption">Gambar 6: Halaman Personalisasi — Mode Terang/Gelap, 7 Warna Aksen Dinamis, dan Pilihan Bahasa.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/07-mobile-drawer.png" alt="Mobile Bootstrap 5 Offcanvas Drawer" style="max-width: 390px;">
                <div class="screenshot-caption">Gambar 7: Tampilan Mobile (390px) dengan Bootstrap 5 Offcanvas Navigation Drawer tanpa horizontal overflow.</div>
            </div>

            <!-- 5. Tanya Jawab -->
            <h2>5. Tanya Jawab Teknis</h2>
            <div class="qa-box">
                <h4>Mengapa Face Recognition dijalankan di browser TypeScript (128D) dan bukan bergantung pada Azure Face API?</h4>
                <p>
                    Pada aplikasi skala kecil-menengah yang di-deploy ke Shared Hosting, memproses deteksi dan ekstraksi vektor 128D langsung di browser dengan <code>@vladmandic/face-api</code> menghindari biaya API berbayar, menghilangkan batas kuota TPS server, dan membebaskan CPU Shared Hosting. Namun, arsitektur <code>FaceRecognitionService</code> tetap menyertakan adapter <code>azure</code> jika suatu saat diaktifkan di <code>.env</code>.
                </p>
            </div>
            <div class="qa-box">
                <h4>Bagaimana cara deploy ke repo terpisah untuk Shared Hosting tanpa membuat gitlink kosong di repo kuliah?</h4>
                <p>
                    Folder <code>pbkk/eas/demo/</code> tidak memakai <code>.git</code> bersarang, melainkan menggunakan mekanisme <strong>Git Subtree</strong> (<code>git subtree push --prefix=pbkk/eas/demo presensiku main</code>). Repo kuliah <code>tugas-pweb---pbo</code> tetap menyimpan seluruh file secara utuh, sementara server Shared Hosting cukup melakukan <code>git pull</code> pada repo terpisah yang berisi isi <code>demo/</code> dan bundle <code>public/build/</code>.
                </p>
            </div>

        </div>
    </div>

</body>
</html>
