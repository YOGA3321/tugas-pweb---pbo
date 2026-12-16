<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Portal Tugas PBKK - Ageng Prayogo</title>
    
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
    
    <link rel="stylesheet" href="../css/style.css?v=<?= time() ?>">
    <style>
        .badge-status {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 12px;
            background: rgba(124, 58, 237, 0.12);
            color: var(--pbkk-color);
            box-shadow: var(--shadow-raised-sm);
        }
        .notice-card {
            background-color: var(--bg-color);
            padding: 24px;
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-inset);
            margin-bottom: 35px;
            display: flex;
            align-items: center;
            gap: 18px;
        }
        .notice-icon {
            font-size: 2.2rem;
            flex-shrink: 0;
        }
        .notice-text h3 {
            margin: 0 0 6px 0;
            color: var(--text-heading);
            font-size: 1.1rem;
        }
        .notice-text p {
            margin: 0;
            font-size: 0.92rem;
            color: var(--text-muted);
        }
    </style>
</head>
<body>

    <div class="container">
        <!-- Navigasi Kembali ke Portal -->
        <div class="subportal-nav">
            <a href="../" class="tombol-kembali" style="margin-bottom:0;">&larr; Kembali ke Portal Kelas</a>
            <span class="badge-course-type">
                <span class="badge-dot pbkk"></span> Pemrograman Berbasis Kerangka Kerja (PBKK)
            </span>
        </div>

        <header>
            <h1>Portal Tugas PBKK</h1>
            <p>Repositori tugas, implementasi arsitektur framework web modern, pengembangan REST API, dan proyek aplikasi skala enterprise oleh Ageng Prayogo.</p>
        </header>

        <!-- Banner Info Modul Aktif -->
        <div class="notice-card">
            <div class="notice-icon">💡</div>
            <div class="notice-text">
                <h3>Semester Berjalan • Modul Siap Digunakan</h3>
                <p>Direktori ini disiapkan untuk pengumpulan seluruh tugas mata kuliah Pemrograman Berbasis Kerangka Kerja (PBKK). Setiap tugas baru dapat ditambahkan ke dalam folder <code>pbkk/</code> dengan struktur yang seragam.</p>
            </div>
        </div>

        <main class="tugas-grid">
            <!-- <div class="tugas-card" style="cursor: default;">
                <span class="badge-status">Siap Diisi</span>
                <div class="card-icon">🚀</div>
                <h2>Tugas Pertemuan 1: Setup Framework & Environment</h2>
                <p>Konfigurasi lingkungan pengembangan framework, virtual host, manajemen dependensi (Composer/NPM), dan struktur direktori MVC.</p>
            </div> -->

            <a href="pertemuan2/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">💻</div>
                <h2>Tugas Pertemuan 2: C# Console App (CRUD Mahasiswa)</h2>
                <p>Implementasi aplikasi sistem data mahasiswa berbasis C# .NET dengan List collection, enkapsulasi OOP, pencarian, dan validasi input.</p>
            </a>

            <a href="pertemuan3/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🧮</div>
                <h2>Tugas Pertemuan 3: Kalkulator Desktop (C# WinForms)</h2>
                <p>Pengembangan aplikasi GUI desktop kalkulator dengan Windows Forms, event handler terpadu, dan exception handling.</p>
            </a>

            <a href="pertemuan4/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">📋</div>
                <h2>Tugas Pertemuan 4: Student Registration App (WPF)</h2>
                <p>Aplikasi GUI registrasi data mahasiswa dengan WPF, XAML layouting, input validation, dan data listing.</p>
            </a>

            <a href="pertemuan5/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🏛️</div>
                <h2>Tugas Pertemuan 5: Student Management System (MVVM)</h2>
                <p>Aplikasi manajemen mahasiswa berbasis .NET Avalonia UI dengan pola arsitektur MVVM, DataGrid, pencarian, dan dashboard statistik.</p>
            </a>

            <a href="pertemuan6/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🗄️</div>
                <h2>Tugas Pertemuan 6: Student Management + Database (SQLite)</h2>
                <p>Integrasi persisten Student Management System MVVM ke database SQLite menggunakan Entity Framework Core dan Repository Pattern.</p>
            </a>

            <a href="ets/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia &bull; PRD &amp; Laporan</span>
                <div class="card-icon">💼</div>
                <h2>Evaluasi Tengah Semester (ETS): SkillForge</h2>
                <p>Student Portfolio &amp; Internship Readiness System berbasis C# .NET 8 WPF, MVVM Pattern, ADO.NET Transaksional, dan SQL Server.</p>
            </a>

            <a href="pertemuan9/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🔥</div>
                <h2>Tugas Pertemuan 9: Profil Mahasiswa Statis (CodeIgniter 4)</h2>
                <p>Halaman data diri statis mahasiswa (Nama, NRP, Teknik Informatika, Angkatan 2024, Semester 5) dengan layout terpusat menggunakan CodeIgniter 4.</p>
            </a>

            <a href="pertemuan10/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🛒</div>
                <h2>Tugas Pertemuan 10: ShopEase Landing Page &amp; Routing (CI4)</h2>
                <p>Setup CodeIgniter 4, koneksi MariaDB, Routing, Controller, View Layouting, serta desain Landing Page ShopEase (Beranda, Tentang Kami, Kontak).</p>
            </a>

            <a href="pertemuan11/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🔐</div>
                <h2>Tugas Pertemuan 11: Authentication &amp; AuthFilter (CI4)</h2>
                <p>Implementasi Registrasi, Login, Logout, password hashing, session management, dan pembatasan akses role admin menggunakan AuthFilter.</p>
            </a>

            <a href="pertemuan12/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">📦</div>
                <h2>Tugas Pertemuan 12: Admin Sidebar &amp; CRUD Kategori + Produk</h2>
                <p>Panel Admin Terminal bergaya sidebar kiri, Dashboard inventaris, CRUD Kategori berelasi FK, dan CRUD Produk + Upload Gambar di ShopEase.</p>
            </a>

            <a href="pertemuan13/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🚀</div>
                <h2>Tugas Pertemuan 13: Instalasi &amp; Hello World (Laravel 13)</h2>
                <p>Instalasi framework Laravel 13 via Composer, Artisan CLI, serta implementasi routing dan Blade view sederhana Hello World.</p>
            </a>

            <a href="pertemuan14/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia</span>
                <div class="card-icon">🎟️</div>
                <h2>Tugas Pertemuan 14: TIKETIN (CI4 + Midtrans + shadcn Admin)</h2>
                <p>Implementasi PRD aplikasi pemesanan tiket online TIKETIN berbasis CodeIgniter 4, RBAC 4 peran, Midtrans Webhook SHA-512, E-Ticket QR, dan console admin bergaya shadcn/ui.</p>
            </a>

            <a href="eas/" class="tugas-card">
                <span class="badge-status" style="background: rgba(16, 185, 129, 0.15); color: #059669;">Tersedia &bull; Berkelompok</span>
                <div class="card-icon">🎯</div>
                <h2>Evaluasi Akhir Semester (EAS): PresensiKu</h2>
                <p>Proyek kelompok (Ageng Prayogo &amp; Farrel Prastita Ramadhan): Sistem presensi multi-user HRD berbasis Laravel 13, React TypeScript, Bootstrap 5, Face AI (Browser 128D &amp; Azure), OpenStreetMap Anti-Fake GPS, &amp; Lembur WFO.</p>
            </a>
        </main>

        <footer class="portal-footer">
            <p>&copy; 2026 <strong>Ageng Prayogo</strong> (NRP: 5025241225) &bull; Pemrograman Berbasis Kerangka Kerja &bull; <a href="https://github.com/YOGA3321/tugas-pweb---pbo" target="_blank" rel="noopener noreferrer">GitHub Repository</a> &bull; <a href="../">Kembali ke Portal Kelas</a></p>
        </footer>
    </div>

</body>
</html>
