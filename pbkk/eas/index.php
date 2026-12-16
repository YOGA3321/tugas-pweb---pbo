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
            font-size: 0.82rem; font-weight: 600; background: rgba(2, 132, 199, 0.12); color: #0369a1; margin-bottom: 15px;
        }
        .team-grid {
            display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; margin: 16px 0 22px;
        }
        .team-card {
            background: var(--bg-color); border-radius: var(--radius-md); padding: 14px 18px;
            box-shadow: var(--shadow-raised-sm); border-left: 3px solid #0284c7;
        }
        .team-card strong { display: block; color: var(--text-heading); font-size: 0.98rem; }
        .team-card span { display: block; font-size: 0.84rem; color: var(--text-muted); margin-top: 2px; }
        .github-box {
            display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;
            margin: 20px 0 26px;
        }
        .github-repo-card {
            background: linear-gradient(135deg, rgba(15, 23, 42, 0.03), rgba(2, 132, 199, 0.06));
            border: 1px solid rgba(2, 132, 199, 0.25); border-radius: var(--radius-md); padding: 16px 20px;
            display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
        }
        .github-repo-card strong { display: block; color: var(--text-heading); font-size: 0.96rem; margin-bottom: 4px; }
        .github-repo-card span { font-size: 0.83rem; color: var(--text-muted); word-break: break-all; display: block; line-height: 1.5; }
        .btn-github {
            display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px; border-radius: 10px;
            background: #1e293b; color: #ffffff !important; text-decoration: none; font-size: 0.85rem; font-weight: 600; transition: var(--transition);
        }
        .btn-github:hover { background: #0284c7; transform: translateY(-2px); }
        .code-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin: 22px 0; }
        .code-summary-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-raised-sm); }
        .code-summary-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1.02rem; }
        .code-summary-box p { margin: 0; font-size: 0.9rem; line-height: 1.6; color: var(--text-muted); }
        .architecture-card { background: linear-gradient(135deg, rgba(2, 132, 199, 0.05), rgba(15, 23, 42, 0.03)); border: 1px solid rgba(2, 132, 199, 0.22); border-radius: var(--radius-md); padding: 24px; margin: 25px 0; }
        .architecture-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 15px; margin-top: 15px; }
        .architecture-step { background: var(--bg-color); padding: 15px; border-radius: var(--radius-sm); box-shadow: var(--shadow-raised-sm); border-left: 3px solid #0284c7; }
        .architecture-step strong { display: block; color: var(--text-heading); margin-bottom: 5px; font-size: 0.95rem; }
        .architecture-step span { font-size: 0.85rem; color: var(--text-muted); line-height: 1.48; display: block; }
        .test-table { width: 100%; border-collapse: collapse; margin: 20px 0; background-color: var(--bg-color); border-radius: var(--radius-md); overflow: hidden; box-shadow: var(--shadow-raised-sm); }
        .test-table th, .test-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid rgba(163, 177, 198, 0.3); font-size: 0.89rem; }
        .test-table th { background: rgba(2, 132, 199, 0.12); color: #0369a1; font-weight: 700; }
        .status-badge-ok { background: rgba(16, 185, 129, 0.15); color: #059669; padding: 4px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 700; white-space: nowrap; }
        .qa-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); margin-bottom: 18px; }
        .qa-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1rem; }
        .qa-box p { margin: 0; font-size: 0.92rem; color: var(--text-muted); line-height: 1.62; }
        .screenshot-section-title { margin-top: 28px; margin-bottom: 10px; font-size: 1.05rem; color: var(--text-heading); border-left: 4px solid #0284c7; padding-left: 12px; }
        .screenshot-frame { background-color: var(--bg-color); padding: 18px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); text-align: center; margin: 14px 0 24px; }
        .screenshot-frame img { max-width: 100%; height: auto; margin: 0; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.35); }
        .screenshot-caption { margin-top: 10px; font-size: 0.86rem; color: var(--text-muted); line-height: 1.5; }
        .video-wrapper {
            position: relative; width: 100%; padding-bottom: 56.25%; height: 0; overflow: hidden;
            border-radius: 12px; border: 1px solid rgba(148, 163, 184, 0.35); background: #0f172a;
        }
        .video-wrapper iframe {
            position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;
        }
    </style>
</head>
<body>

    <div class="container">
        <a href="../" class="tombol-kembali">&larr; Kembali ke Daftar Tugas PBKK</a>

        <div class="konten-tugas">
            <span class="badge-subject">Evaluasi Akhir Semester (EAS) &bull; PBKK Teknik Informatika ITS</span>
            <h1>PresensiKu: Sistem Presensi Multi-User, Biometrik Wajah AI, OpenStreetMap Anti-Fake GPS &amp; Lembur WFO</h1>

            <!-- Identitas Kelompok -->
            <div class="team-grid">
                <div class="team-card">
                    <strong>Ageng Prayogo</strong>
                    <span>NRP <code>5025241225</code> &bull; Super Admin &amp; Fullstack Lead</span>
                </div>
                <div class="team-card">
                    <strong>Farrel Prastita Ramadhan</strong>
                    <span>NRP <code>5025241219</code> &bull; UI/UX Engineer &amp; HRD Workflow</span>
                </div>
            </div>

            <div class="meta-info">
                <strong>Tech Stack:</strong> Laravel 13 (PHP 8.5), Inertia.js + React TypeScript, Bootstrap 5.3, Leaflet OpenStreetMap, <code>@vladmandic/face-api</code> (128D) &amp; Azure Face API (1-to-1) &bull;
                <strong>Deployment Target:</strong> Shared Hosting (<code>https://presensi.lopyta.com</code>)
            </div>

            <!-- 2 Link Repository GitHub -->
            <div class="github-box">
                <div class="github-repo-card">
                    <div>
                        <strong>1. Repository Utama Kuliah (Branch <code>main</code>)</strong>
                        <span>https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/eas</span>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <a href="https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/eas" target="_blank" rel="noopener noreferrer" class="btn-github">Buka Folder EAS (main) &rarr;</a>
                        <a href="PRD_PRESENSIKU.md" target="_blank" class="btn-github" style="background:#0284c7;">Baca PRD Markdown</a>
                    </div>
                </div>
                <div class="github-repo-card">
                    <div>
                        <strong>2. Repository Aplikasi Standalone (<code>presensiku.git</code> Deploy)</strong>
                        <span>https://github.com/YOGA3321/presensiku</span>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <a href="https://github.com/YOGA3321/presensiku" target="_blank" rel="noopener noreferrer" class="btn-github">Buka Repo presensiku.git &rarr;</a>
                        <a href="cara-push-pull-presensiku.txt" target="_blank" class="btn-github" style="background:#475569;">Panduan Subtree Push/Pull</a>
                    </div>
                </div>
                <div class="github-repo-card" style="border-color: rgba(220, 38, 38, 0.28); background: linear-gradient(135deg, rgba(15, 23, 42, 0.03), rgba(220, 38, 38, 0.05));">
                    <div>
                        <strong>3. Video Demo Aplikasi (YouTube)</strong>
                        <span>https://youtu.be/cHORzoVIqB8</span>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <a href="https://youtu.be/cHORzoVIqB8" target="_blank" rel="noopener noreferrer" class="btn-github" style="background:#dc2626;">&#9654; Tonton Video Demo &rarr;</a>
                    </div>
                </div>
            </div>

            <hr>

            <!-- 1. Ringkasan Proyek -->
            <h2>1. Latar Belakang &amp; Arsitektur Sistem</h2>
            <p>
                <strong>PresensiKu</strong> merupakan sistem manajemen kehadiran dan operasional SDM berbasis web yang dikembangkan secara kolaboratif dari studi kasus modul absensi <code>prodistik</code> menjadi aplikasi mandiri <strong>Laravel 13 + Inertia React TypeScript + Bootstrap 5.3</strong>. Seluruh arsitektur dioptimalkan agar ringan dijalankan di <strong>Shared Hosting</strong> (menggunakan driver <code>database</code> untuk session, cache, dan queue tanpa kewajiban daemon Docker/Redis) sekaligus tetap siap di-containerize bila dibutuhkan.
            </p>
            <p>
                Pada versi final EAS ini, aplikasi dilengkapi halaman login berarsitektur <em>Swiss editorial split-screen</em> yang adaptif Light/Dark, pemindai kamera wajah otomatis menyala beserta pratinjau foto pembanding privat, komponen global <code>SearchableSelect</code> dengan navigasi tombol panah keyboard, batas presensi pulang pukul <code>19:00 WIB</code>, serta modul <strong>Lembur WFO</strong> 1 kali scan yang diawasi HRD.
            </p>

            <div class="architecture-card">
                <h3 style="margin-top:0; color:var(--text-heading); font-size:1.1rem;">4 Pilar Keamanan &amp; Fitur Utama</h3>
                <div class="architecture-grid">
                    <div class="architecture-step">
                        <strong>1. Face AI Dual-Driver &amp; WebP</strong>
                        <span>Mendukung driver gratis di browser (<code>@vladmandic/face-api</code> 128D + inisialisasi TensorFlow backend otomatis) maupun <strong>Azure Face API 1-to-1</strong> (<code>/detect</code> + <code>/verify</code>, deteksi masker/kacamata, fallback <code>AZURE_FACE_KEY_2</code>). Semua foto wajah otomatis dikompresi ke <code>.webp</code>, menghapus foto lama saat scan ulang, dan memiliki kamera yang otomatis menyala.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>2. OpenStreetMap &amp; Anti-Fake GPS 5 Lapis</strong>
                        <span>Seluruh peran (termasuk HRD &amp; Super Admin) wajib mengaktifkan lokasi GPS. Dilengkapi 3x sampling GPS langsung, server challenge nonce, <em>Teleportation Velocity Guard</em> (&gt;250 km/jam), cross-check IP vs koordinat, tombol <em>Ambil Ulang</em>, dan deteksi radius kantor (WFO vs WFA).</span>
                    </div>
                    <div class="architecture-step">
                        <strong>3. Lembur WFO &amp; Cutoff 19:00 WIB</strong>
                        <span>Mencegah lembur fiktif/dadakan: lembur hanya bisa dimulai setelah disetujui HRD/Admin (atau ditugaskan langsung) dan khusus di area kantor (WFO). Satu kali scan wajah saat mulai lembur otomatis mencatat Clock-Out reguler sekaligus Clock-In lembur. Sesi reguler tanpa pulang setelah 19:00 WIB ditandai <em>Tidak Presensi Pulang</em>.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>4. Dynamic RBAC, Foto Pembanding &amp; Combobox</strong>
                        <span>Izin akses dikelola dinamis per modul, dilengkapi endpoint privat <code>/face/photo/{user}</code> untuk foto pembanding di menu Karyawan dan Verifikasi Wajah, serta komponen global <code>&lt;SearchableSelect&gt;</code> dengan pencarian teks &amp; panah atas/bawah keyboard.</span>
                    </div>
                </div>
            </div>

            <!-- 2. Skema Data & Deploy -->
            <h2>2. Skema Basis Data &amp; Dual-Repo Git Subtree</h2>
            <div class="code-summary-grid">
                <div class="code-summary-box">
                    <h4>14 Tabel Inti Relasional</h4>
                    <p><code>roles</code> (permission JSON dinamis), <code>departments</code>, <code>office_locations</code>, <code>users</code>, <code>user_face_data</code>, <code>work_schedules</code>, <code>national_holidays</code>, <code>work_attendances</code>, <code>work_activities</code>, <code>leave_types</code>, <code>user_leave_quotas</code>, <code>leave_requests</code>, <code>attendance_audit_logs</code>, dan <code>overtime_requests</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>Dual-Remote Git Subtree Workflow</h4>
                    <p>Folder <code>pbkk/eas/demo/</code> terhubung penuh dalam repo tugas (<code>YOGA3321/tugas-pweb---pbo</code>) sekaligus disinkronkan via <code>git subtree</code> ke repo deploy terpisah (<code>YOGA3321/presensiku.git</code>) agar rekan tim dan auto-deploy Hostinger cukup melakukan pull.</p>
                </div>
                <div class="code-summary-box">
                    <h4>Environment Fleksibel &amp; Aman Cache</h4>
                    <p>Mendukung <strong>SQLite</strong>, <strong>MariaDB Lokal Port <code>3305</code></strong>, maupun <strong>MySQL/MariaDB Produksi Port <code>3306</code></strong>. Seluruh variabel sensitif dan Azure key dipetakan lewat <code>config/services.php</code> agar tetap terbaca saat <code>config:cache</code> aktif.</p>
                </div>
            </div>

            <!-- 3. Hasil Pengujian -->
            <h2>3. Verifikasi TypeScript, Vite Build &amp; Pengujian PHPUnit</h2>
            <p>
                Seluruh alur bisnis diuji otomatis menggunakan <code>php artisan test</code> (<strong>13 Feature Tests, 89 assertions</strong>) serta verifikasi static check <code>npx tsc --noEmit</code> dan <code>npm run build</code>:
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
                        <td>Karyawan akses <code>/hrd/dashboard</code>; HRD akses <code>/admin/roles</code>; Admin membuat role kustom</td>
                        <td>Akses tanpa izin ditolak <code>403</code>; role dinamis dan checkbox modul tersimpan aktif.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Mandatory GPS &amp; Anti-Fake GPS</td>
                        <td>Super Admin clock-in tanpa GPS; user melompat &gt;600 km dalam 10 menit</td>
                        <td>Ditolak server validasi <code>latitude</code> wajib; teleportasi &gt;250 km/jam diblokir.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Face AI Browser (128D) &amp; Clock-In/Out</td>
                        <td>Vektor wajah salah vs cocok + Clock-In WFO + Clock-Out + pembaruan realisasi</td>
                        <td>Wajah tidak cocok ditolak; cocok tersimpan beserta snapshot terkompresi <code>.webp</code>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Azure Face API (1-to-1) &amp; Guards</td>
                        <td>Simulasi <code>Http::fake</code> Azure <code>/detect</code> &amp; <code>/verify</code>, retry 401 ke <code>AZURE_FACE_KEY_2</code>, blokir masker</td>
                        <td>Konversi WebP ke JPEG berjalan, key sekunder bekerja, oklusi masker/mismatch ditolak.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Akses Foto Pembanding Privat</td>
                        <td>Akses <code>GET /face/photo/{user}</code> oleh pemilik, HRD, dan user lain</td>
                        <td>Pemilik &amp; HRD mendapat <code>200</code> (<code>no-store, private</code>); user lain ditolak <code>403</code>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Lembur WFO 1-Scan &amp; Cutoff 19:00 WIB</td>
                        <td>Tolak lembur belum ACC &amp; dari luar kantor (WFA); 1x scan transisi reguler ke lembur; cutoff 19:00</td>
                        <td>Clock-out reguler &amp; clock-in lembur tercatat atomik; absensi lewat 19:00 bertanda <em>Tidak Presensi Pulang</em>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Manajemen User CRUD &amp; Proteksi Diri</td>
                        <td>Edit profil diri sendiri, edit karyawan, ganti password opsional, percobaan hapus akun sendiri</td>
                        <td>Edit profil sukses; hapus akun sendiri ditolak aman.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                </tbody>
            </table>

            <!-- 4. Video Demo Aplikasi -->
            <h2>4. Video Demo Aplikasi End-to-End</h2>
            <p>
                Demonstrasi alur kerja lengkap aplikasi <strong>PresensiKu</strong> mulai dari Login, Presensi WFO/WFA dengan verifikasi wajah &amp; OpenStreetMap, pengajuan/penjadwalan Lembur WFO HRD, hingga manajemen RBAC dan Karyawan dapat ditonton langsung melalui pemutar di bawah atau lewat tautan YouTube:
                <a href="https://youtu.be/cHORzoVIqB8" target="_blank" rel="noopener noreferrer"><strong>https://youtu.be/cHORzoVIqB8</strong></a>.
            </p>
            <div class="screenshot-frame">
                <div class="video-wrapper">
                    <iframe
                        src="https://www.youtube.com/embed/cHORzoVIqB8"
                        title="Video Demo Aplikasi PresensiKu - EAS PBKK"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerpolicy="strict-origin-when-cross-origin"
                        allowfullscreen
                    ></iframe>
                </div>
                <div class="screenshot-caption">Video Demo Aplikasi PresensiKu (<a href="https://youtu.be/cHORzoVIqB8" target="_blank" rel="noopener noreferrer">Tonton langsung di YouTube</a>).</div>
            </div>

            <!-- 5. Dokumentasi Screenshots Lengkap Setiap Halaman -->
            <h2>5. Dokumentasi Asli Antarmuka Setiap Halaman (Dari Login hingga Mobile)</h2>
            <p>
                Seluruh tangkapan layar berikut diambil langsung menggunakan headless Google Chrome dari aplikasi <strong>PresensiKu</strong> yang ter-build di direktori <code>pbkk/eas/demo/</code>:
            </p>

            <h3 class="screenshot-section-title">A. Autentikasi &amp; Modul Karyawan</h3>

            <div class="screenshot-frame">
                <img src="screenshots/01-login.png" alt="Halaman Login PresensiKu">
                <div class="screenshot-caption"><strong>Gambar 1 — Halaman Login (<code>/login</code>):</strong> Tata letak split-screen bergaya <em>Swiss architectural</em> adaptif Light/Dark dengan jam operasional WIB real-time terisolasi, ringkasan 3 protokol keamanan kerja, input email/kata sandi dengan tombol lihat sandi, dan tanpa elemen dekorasi berlebih.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/02-presensi-worktime.png" alt="Presensi Kerja Harian dan OpenStreetMap">
                <div class="screenshot-caption"><strong>Gambar 2 — Presensi Kerja Harian (<code>/attendance</code>):</strong> Kartu sambutan, 4 metrik ringkas kehadiran, formulir Rencana Aktivitas Kerja minimal 100 karakter sebagai syarat sebelum popup kamera terbuka, serta peta OpenStreetMap interaktif radius kantor (WFO) dengan tombol <em>Ambil Ulang</em>.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/03-catatan-kehadiran-osm.png" alt="Modal Detail Catatan Kehadiran OpenStreetMap">
                <div class="screenshot-caption"><strong>Gambar 3 — Modal Detail Catatan Kehadiran (<code>/attendance</code>):</strong> Dialog rincian kehadiran yang menampilkan waktu masuk/pulang, alamat IP, skor verifikasi wajah (94.2% Cocok), mini-peta koordinat OpenStreetMap, serta rencana dan realisasi pekerjaan.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/04-verifikasi-wajah.png" alt="Manajemen &amp; Verifikasi Wajah Otomatis">
                <div class="screenshot-caption"><strong>Gambar 4 — Manajemen &amp; Verifikasi Wajah (<code>/face</code>):</strong> Kamera langsung menyala otomatis saat halaman dibuka, dilengkapi dropdown pencarian <code>SearchableSelect</code> karyawan target, metadata status biometrik (128D / Azure AI), serta <strong>Foto Wajah Pembanding</strong> yang tersimpan di server.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/05-cuti-izin.png" alt="Pengajuan Cuti &amp; Izin Karyawan">
                <div class="screenshot-caption"><strong>Gambar 5 — Pengajuan Cuti &amp; Izin (<code>/leaves</code>):</strong> Pemantauan sisa kuota cuti tahunan/sakit, form pengajuan rentang tanggal dengan pilihan jenis cuti berbasis <code>SearchableSelect</code>, serta riwayat status persetujuan HRD.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/06-lembur-karyawan.png" alt="Lembur Kerja WFO Karyawan">
                <div class="screenshot-caption"><strong>Gambar 6 — Lembur Kerja WFO (<code>/overtimes</code>):</strong> Halaman pengajuan lembur karyawan lengkap dengan informasi aturan wajib ACC HRD dan khusus area kantor (WFO), 4 KPI ringkas lembur, dan riwayat status penugasan.</div>
            </div>

            <h3 class="screenshot-section-title">B. Modul Manajemen HRD</h3>

            <div class="screenshot-frame">
                <img src="screenshots/07-hrd-dashboard.png" alt="Dashboard Monitoring HRD">
                <div class="screenshot-caption"><strong>Gambar 7 — Dashboard Monitoring HRD (<code>/hrd/dashboard</code>):</strong> Filter rentang tanggal cepat, Export Rekap CSV, 4 kartu KPI live (termasuk deteksi Anomali GPS), rasio WFO vs WFA, peta sebaran lokasi presensi seluruh pegawai, serta daftar pegawai yang belum presensi dan log audit.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/08-hrd-approval-cuti.png" alt="Approval Cuti &amp; Izin HRD">
                <div class="screenshot-caption"><strong>Gambar 8 — Manajemen Approval Cuti HRD (<code>/hrd/leaves</code>):</strong> Antrean pengajuan cuti/izin karyawan dengan filter status dan aksi persetujuan/penolakan yang otomatis memotong kuota tahunan secara atomik saat disetujui.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/09-hrd-kelola-lembur.png" alt="Kelola &amp; ACC Lembur WFO HRD dengan SearchableSelect">
                <div class="screenshot-caption"><strong>Gambar 9 — Manajemen &amp; ACC Lembur HRD (<code>/hrd/overtimes</code>):</strong> Fitur penjadwalan lembur WFO langsung menggunakan komponen global <code>&lt;SearchableSelect&gt;</code> (mendukung pencarian nama/NRP/role dan navigasi arrow keyboard) serta tabel monitoring durasi dan tombol ACC/Tolak.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/10-hrd-jadwal-libur.png" alt="Jadwal Shift Kerja &amp; Hari Libur Nasional">
                <div class="screenshot-caption"><strong>Gambar 10 — Jadwal Shift &amp; Hari Libur (<code>/hrd/schedules</code>):</strong> Pengaturan jadwal jam masuk/pulang (mis. Reguler Kantor vs Shift Ramadhan), toleransi keterlambatan, hari kerja efektif, dan kalender hari libur nasional.</div>
            </div>

            <h3 class="screenshot-section-title">C. Modul Administrasi, Preferensi &amp; Tampilan Mobile</h3>

            <div class="screenshot-frame">
                <img src="screenshots/11-admin-karyawan.png" alt="Manajemen Karyawan &amp; Foto Pembanding Wajah">
                <div class="screenshot-caption"><strong>Gambar 11 — Manajemen Karyawan (<code>/admin/users</code>):</strong> Form tambah karyawan baru lengkap dengan <code>SearchableSelect</code> Role &amp; Departemen, filter status wajah, avatar foto scan wajah asli sebagai pembanding langsung di tabel, serta tombol <em>Foto</em>, <em>Perbarui</em>, <em>Reset</em>, dan <em>Edit</em>.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/12-admin-roles.png" alt="Manajemen Role Dinamis RBAC">
                <div class="screenshot-caption"><strong>Gambar 12 — Manajemen Role Dinamis (<code>/admin/roles</code>):</strong> Pengelolaan peran RBAC dinamis untuk menambah role baru maupun menyunting matriks izin akses per modul (<code>attendance.own</code>, <code>hrd.overtimes</code>, <code>admin.users</code>, dll.) tanpa mengubah kode.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/13-admin-lokasi-osm.png" alt="Lokasi Kantor Geofencing OpenStreetMap">
                <div class="screenshot-caption"><strong>Gambar 13 — Lokasi Kantor &amp; Radius WFO (<code>/admin/locations</code>):</strong> Peta OpenStreetMap interaktif untuk menentukan koordinat kantor dengan klik langsung pada peta, slider pengatur radius geofencing (meter), serta filter prefiks IP kantor opsional.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/14-personalisasi.png" alt="Profil &amp; Personalisasi Tampilan">
                <div class="screenshot-caption"><strong>Gambar 14 — Profil &amp; Personalisasi (<code>/personalization</code>):</strong> Pembaruan data profil akun pribadi, ganti kata sandi, pilihan mode tema Terang/Gelap, serta 7 skema aksen warna dinamis yang tersimpan ke database dan localStorage.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/15-mobile-drawer.png" alt="Tampilan Responsif Mobile PresensiKu" style="max-width: 390px;">
                <div class="screenshot-caption"><strong>Gambar 15 — Tampilan Mobile Responsif (<code>390px</code>):</strong> Adaptasi grid 2 kolom Bootstrap 5 dengan navbar ringkas dan tombol drawer navigasi offcanvas tanpa horizontal overflow.</div>
            </div>

            <!-- 6. Tanya Jawab -->
            <h2>6. Catatan Implementasi &amp; Tanya Jawab Teknis</h2>
            <div class="qa-box">
                <h4>Bagaimana cara kerja dual-driver Face Recognition (Browser 128D vs Azure Face API)?</h4>
                <p>
                    Secara bawaan, <code>FACE_DRIVER=browser</code> memanfaatkan <code>@vladmandic/face-api</code> dengan bobot lokal di <code>public/models/face-api/</code> untuk mengekstrak vektor 128D di perangkat pengguna tanpa biaya API dan tanpa membebani CPU Shared Hosting. Bila ingin beralih ke cloud biometrik, cukup set <code>FACE_DRIVER=azure</code>, <code>AZURE_FACE_KEY</code>, <code>AZURE_FACE_KEY_2</code>, dan <code>AZURE_FACE_ENDPOINT</code> di <code>.env</code>; backend <code>FaceRecognitionService</code> otomatis mengonversi foto <code>.webp</code> ke JPEG di memori dan memverifikasi wajah 1-to-1 lewat <code>/face/v1.0/detect</code> serta <code>/face/v1.0/verify</code>.
                </p>
            </div>
            <div class="qa-box">
                <h4>Bagaimana pengamanan foto wajah pengguna agar tidak bisa diakses sembarang orang?</h4>
                <p>
                    Semua foto hasil registrasi dan presensi disimpan pada disk privat <code>local</code> (bukan folder <code>public</code>) dalam format <code>.webp</code> maksimal lebar 640px, dan foto lama otomatis dihapus ketika wajah diperbarui atau direset. Foto pembanding hanya disajikan melalui endpoint <code>GET /face/photo/{user}</code> yang memverifikasi sesi login dan hanya mengizinkan pemilik akun atau peran berizin <code>admin.users</code> (HRD/Super Admin).
                </p>
            </div>
            <div class="qa-box">
                <h4>Bagaimana alur kerja tim menggunakan 2 repositori GitHub sekaligus?</h4>
                <p>
                    Repo utama <a href="https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/eas" target="_blank" rel="noopener noreferrer"><code>YOGA3321/tugas-pweb---pbo</code></a> menyimpan seluruh riwayat tugas kuliah termasuk laporan EAS dan folder <code>demo/</code>, sedangkan <a href="https://github.com/YOGA3321/presensiku" target="_blank" rel="noopener noreferrer"><code>YOGA3321/presensiku.git</code></a> menampung isi folder <code>demo/</code> lewat <em>Git Subtree</em> agar seluruh anggota kelompok dapat clone/pull mandiri dan server Shared Hosting Hostinger dapat melakukan auto-deploy langsung dari branch <code>main</code>.
                </p>
            </div>

        </div>
    </div>

</body>
</html>
