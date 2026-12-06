<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Detail Tugas: Instalasi &amp; Hello World Laravel 13 - PBKK</title>
    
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
        .code-summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin: 25px 0; }
        .code-summary-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-raised-sm); }
        .code-summary-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1.05rem; }
        .code-summary-box p { margin: 0; font-size: 0.92rem; line-height: 1.6; color: var(--text-muted); }
        .terminal-box {
            background: #1e1e1e; color: #d4d4d4; padding: 16px 20px; border-radius: 10px;
            font-family: 'Consolas', 'Courier New', monospace; font-size: 0.92rem; margin: 15px 0;
            border-left: 4px solid var(--pbkk-color); overflow-x: auto;
        }
        .terminal-box span.prompt { color: #4ec9b0; }
        .test-table { width: 100%; border-collapse: collapse; margin: 20px 0; background-color: var(--bg-color); border-radius: var(--radius-md); overflow: hidden; box-shadow: var(--shadow-raised-sm); }
        .test-table th, .test-table td { padding: 12px 16px; text-align: left; border-bottom: 1px solid rgba(163, 177, 198, 0.3); }
        .test-table th { background: rgba(124, 58, 237, 0.12); color: var(--pbkk-color); font-weight: 700; }
        .status-badge-ok { background: rgba(16, 185, 129, 0.15); color: #059669; padding: 4px 10px; border-radius: 6px; font-size: 0.82rem; font-weight: 700; }
        .qa-box { background-color: var(--bg-color); padding: 20px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); margin-bottom: 20px; }
        .qa-box h4 { margin: 0 0 8px 0; color: var(--text-heading); font-size: 1rem; }
        .qa-box p { margin: 0; font-size: 0.93rem; color: var(--text-muted); line-height: 1.6; }
        .screenshot-frame { background-color: var(--bg-color); padding: 18px; border-radius: var(--radius-md); box-shadow: var(--shadow-inset); text-align: center; margin: 20px 0; }
        .screenshot-frame img { margin: 0; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.35); }
    </style>
</head>
<body>

    <div class="container">
        <a href="../" class="tombol-kembali">&larr; Kembali ke Daftar Tugas PBKK</a>

        <div class="konten-tugas">
            <span class="badge-subject">🚀 Pertemuan 13 &bull; PBKK (Pemrograman Berbasis Kerangka Kerja)</span>
            <h1>Instalasi &amp; Aplikasi &ldquo;Hello World&rdquo; Framework Laravel 13</h1>
            
            <div class="meta-info">
                <strong>Nama:</strong> Ageng Prayogo &bull; 
                <strong>NRP:</strong> 5025241225 &bull; 
                <strong>Teknologi:</strong> Laravel 13 (<code>laravel/framework v13.45.0</code>), PHP 8.5, Blade Template Engine &bull; 
                <strong>Fokus:</strong> Instalasi via Composer, Routing, Controller (<code>HaloController</code>), &amp; View Blade/HTML Polos
            </div>

            <div class="github-box">
                <div class="github-box-info">
                    <strong>📦 Repositori GitHub Source Code</strong>
                    <span>https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/pertemuan13/demo</span>
                </div>
                <a href="https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/pertemuan13/demo" target="_blank" rel="noopener noreferrer" class="btn-github">🔗 Lihat di GitHub &rarr;</a>
            </div>

            <hr>

            <!-- 1. Ringkasan -->
            <h2>1. Pendahuluan &amp; Pengenalan Laravel</h2>
            <p>
                Pada Minggu ke-13 mata kuliah <strong>Pemrograman Berbasis Kerangka Kerja (PBKK)</strong>, dilakukan pengenalan framework PHP populer <strong>Laravel</strong> (versi <strong>13.45.0</strong>). Praktikum dimulai dengan instalasi project baru menggunakan <strong>Composer</strong>, pemeriksaan struktur direktori bawaan Laravel, menjalankan development server via <strong>Artisan CLI</strong>, membuat rute sederhana <em>Hello World</em> (<code>/hello</code>), serta mengimplementasikan <strong>Controller</strong> (<code>HaloController</code>) pada rute <code>/halo</code> yang merender tampilan HTML biasa tanpa CSS (<code>halo.blade.php</code>).
            </p>

            <div class="code-summary-grid">
                <div class="code-summary-box">
                    <h4>📦 Instalasi via Composer</h4>
                    <p>Membuat project Laravel lengkap dengan <code>.env</code>, <code>APP_KEY</code> otomatis, dan migrasi awal SQLite hanya dengan satu perintah <code>composer create-project</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>🛠️ Artisan CLI</h4>
                    <p>Tool baris perintah bawaan Laravel (<code>php artisan serve</code>, <code>php artisan route:list</code>) untuk menjalankan server lokal dan mengelola proyek.</p>
                </div>
                <div class="code-summary-box">
                    <h4>🧭 Routing (<code>routes/web.php</code>)</h4>
                    <p>Mendefinisikan rute <code>/</code> (halaman Welcome default Laravel 13) dan <code>/hello</code> yang mengirim data nama &amp; NRP ke view Blade.</p>
                </div>
                <div class="code-summary-box">
                    <h4>🎨 Blade Template (<code>.blade.php</code>)</h4>
                    <p>Engine templating Laravel yang memakai sintaks ekspresi <code>{{ $variabel }}</code> dengan <em>auto-escaping</em> bawaan demi keamanan.</p>
                </div>
            </div>

            <hr>

            <!-- 2. Langkah Instalasi & Menjalankan -->
            <h2>2. Langkah Instalasi &amp; Menjalankan Laravel</h2>
            <p>Berikut perintah terminal yang digunakan untuk menginstal dan menjalankan project Laravel di folder <code>pbkk/pertemuan13/demo</code>:</p>

            <div class="terminal-box">
                <span class="prompt"># 1. Buat proyek Laravel baru menggunakan Composer:</span><br>
                composer create-project laravel/laravel pbkk/pertemuan13/demo<br><br>
                <span class="prompt"># 2. Masuk ke direktori proyek:</span><br>
                cd pbkk/pertemuan13/demo<br><br>
                <span class="prompt"># 3. Cek daftar route yang terdaftar:</span><br>
                php artisan route:list<br><br>
                <span class="prompt"># 4. Jalankan server pengembangan lokal Laravel:</span><br>
                php artisan serve --port 8091<br><br>
                <span class="prompt"># 5. Buka di browser:</span><br>
                http://127.0.0.1:8091/       (Halaman Welcome Default)<br>
                http://127.0.0.1:8091/hello  (Halaman Hello World Blade)<br>
                http://127.0.0.1:8091/halo   (Controller HaloController &amp; HTML polos tanpa CSS)
            </div>

            <hr>

            <!-- 3. Source Code -->
            <h2>3. Source Code (Routing &amp; View Hello World)</h2>

            <h3>A. File Routing: <code>routes/web.php</code></h3>
            <div class="code-block-container">
                <button onclick="copyCode(this, 'codeRoutes13')">Copy Code</button>
                <pre><code id="codeRoutes13">&lt;?php

use App\Http\Controllers\HaloController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/hello', function () {
    return view('hello', [
        'nama' =&gt; 'Ageng Prayogo',
        'nrp' =&gt; '5025241225',
    ]);
});

Route::get('/halo', [HaloController::class, 'index']);</code></pre>
            </div>

            <h3>B. Controller: <code>app/Http/Controllers/HaloController.php</code></h3>
            <div class="code-block-container">
                <button onclick="copyCode(this, 'codeCtrl13')">Copy Code</button>
                <pre><code id="codeCtrl13">&lt;?php

namespace App\Http\Controllers;

class HaloController extends Controller
{
    public function index()
    {
        return view('halo', [
            'nama' =&gt; 'Ageng Prayogo',
            'nrp' =&gt; '5025241225',
        ]);
    }
}</code></pre>
            </div>

            <h3>C. View HTML Polos Tanpa CSS: <code>resources/views/halo.blade.php</code></h3>
            <div class="code-block-container">
                <button onclick="copyCode(this, 'codeHalo13')">Copy Code</button>
                <pre><code id="codeHalo13">&lt;!DOCTYPE html&gt;
&lt;html lang="id"&gt;
&lt;head&gt;
    &lt;meta charset="UTF-8"&gt;
    &lt;title&gt;Halaman Halo - Laravel&lt;/title&gt;
&lt;/head&gt;
&lt;body&gt;
    &lt;h1&gt;Halo!&lt;/h1&gt;
    &lt;p&gt;Ini adalah halaman halo dari Laravel menggunakan Controller dan HTML biasa tanpa CSS.&lt;/p&gt;
    &lt;ul&gt;
        &lt;li&gt;Nama: {{ $nama }}&lt;/li&gt;
        &lt;li&gt;NRP: {{ $nrp }}&lt;/li&gt;
        &lt;li&gt;Versi Laravel: {{ app()-&gt;version() }}&lt;/li&gt;
    &lt;/ul&gt;
    &lt;p&gt;&lt;a href="/"&gt;Kembali ke Welcome&lt;/a&gt;&lt;/p&gt;
&lt;/body&gt;
&lt;/html&gt;</code></pre>
            </div>

            <h3>D. File Blade View Hello World: <code>resources/views/hello.blade.php</code></h3>
            <div class="code-block-container">
                <button onclick="copyCode(this, 'codeView13')">Copy Code</button>
                <pre><code id="codeView13">&lt;!DOCTYPE html&gt;
&lt;html lang="id"&gt;
&lt;head&gt;
    &lt;meta charset="UTF-8"&gt;
    &lt;meta name="viewport" content="width=device-width, initial-scale=1.0"&gt;
    &lt;title&gt;Hello World - Laravel&lt;/title&gt;
    &lt;style&gt;
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #fff5f5 0%, #f8fafc 60%, #fef2f2 100%);
            color: #1e293b;
            padding: 24px;
        }
        .card {
            background: #ffffff;
            border: 1px solid #fecaca;
            border-radius: 20px;
            padding: 36px 32px;
            max-width: 480px;
            width: 100%;
            text-align: center;
            box-shadow: 0 18px 40px rgba(239, 68, 68, 0.08);
        }
        .badge {
            display: inline-block;
            background: #fee2e2;
            color: #dc2626;
            font-size: 0.78rem;
            font-weight: 700;
            padding: 5px 14px;
            border-radius: 999px;
            margin-bottom: 14px;
        }
        h1 { font-size: 1.85rem; color: #0f172a; margin-bottom: 8px; }
        p.sub { color: #64748b; font-size: 0.95rem; margin-bottom: 22px; line-height: 1.6; }
        .meta {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 14px 18px;
            text-align: left;
            font-size: 0.9rem;
            margin-bottom: 18px;
        }
        .meta-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            border-bottom: 1px solid #e2e8f0;
        }
        .meta-row:last-child { border-bottom: none; }
        .meta-row span { color: #64748b; }
        .meta-row strong { color: #0f172a; }
        a.btn-back {
            display: inline-block;
            margin-top: 12px;
            padding: 8px 16px;
            border-radius: 8px;
            background: #ef4444;
            color: #ffffff;
            text-decoration: none;
            font-size: 0.85rem;
            font-weight: 600;
        }
    &lt;/style&gt;
&lt;/head&gt;
&lt;body&gt;
    &lt;main class="card"&gt;
        &lt;span class="badge"&gt;PBKK &amp;bull; Minggu 13&lt;/span&gt;
        &lt;h1&gt;Hello World dari Laravel!&lt;/h1&gt;
        &lt;p class="sub"&gt;Instalasi framework Laravel berhasil dijalankan menggunakan &lt;code&gt;php artisan serve&lt;/code&gt; dan Blade Template Engine.&lt;/p&gt;

        &lt;div class="meta"&gt;
            &lt;div class="meta-row"&gt;&lt;span&gt;Nama&lt;/span&gt;&lt;strong&gt;{{ $nama }}&lt;/strong&gt;&lt;/div&gt;
            &lt;div class="meta-row"&gt;&lt;span&gt;NRP&lt;/span&gt;&lt;strong&gt;{{ $nrp }}&lt;/strong&gt;&lt;/div&gt;
            &lt;div class="meta-row"&gt;&lt;span&gt;Laravel Version&lt;/span&gt;&lt;strong&gt;v{{ app()-&gt;version() }}&lt;/strong&gt;&lt;/div&gt;
            &lt;div class="meta-row"&gt;&lt;span&gt;PHP Runtime&lt;/span&gt;&lt;strong&gt;v{{ PHP_VERSION }}&lt;/strong&gt;&lt;/div&gt;
        &lt;/div&gt;

        &lt;a href="/" class="btn-back"&gt;Lihat Halaman Welcome Default &amp;rarr;&lt;/a&gt;
    &lt;/main&gt;
&lt;/body&gt;
&lt;/html&gt;</code></pre>
            </div>

            <hr>

            <!-- 4. Tabel Pengujian -->
            <h2>4. Tabel Pengujian Instalasi &amp; Routing</h2>
            <table class="test-table">
                <thead>
                    <tr>
                        <th style="width: 50px;">No</th>
                        <th>Skenario Pengujian</th>
                        <th>Perintah / URL</th>
                        <th>Hasil yang Diharapkan</th>
                        <th style="width: 110px;">Status</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>1</td>
                        <td>Instalasi Laravel &amp; Key Generate</td>
                        <td><code>composer create-project laravel/laravel</code></td>
                        <td>Laravel v13.45.0 terinstal, <code>APP_KEY</code> terbentuk, dan migrasi awal SQLite berhasil.</td>
                        <td><span class="status-badge-ok">&#10003; Berhasil</span></td>
                    </tr>
                    <tr>
                        <td>2</td>
                        <td>Halaman Welcome Default Laravel</td>
                        <td><code>GET /</code></td>
                        <td>Tampilan halaman Welcome resmi Laravel 13 muncul dengan status HTTP 200.</td>
                        <td><span class="status-badge-ok">&#10003; Berhasil</span></td>
                    </tr>
                    <tr>
                        <td>3</td>
                        <td>Halaman Hello World Blade</td>
                        <td><code>GET /hello</code></td>
                        <td>View <code>hello.blade.php</code> menampilkan teks Hello World, Nama, NRP, versi Laravel &amp; PHP (HTTP 200).</td>
                        <td><span class="status-badge-ok">&#10003; Berhasil</span></td>
                    </tr>
                    <tr>
                        <td>4</td>
                        <td>Controller <code>HaloController</code> &amp; HTML Polos</td>
                        <td><code>GET /halo</code></td>
                        <td><code>HaloController@index</code> merender <code>halo.blade.php</code> sebagai halaman HTML standar tanpa CSS (HTTP 200).</td>
                        <td><span class="status-badge-ok">&#10003; Berhasil</span></td>
                    </tr>
                </tbody>
            </table>

            <hr>

            <!-- 5. Screenshot -->
            <h2>5. Tangkapan Layar (Screenshot)</h2>
            <p>Berikut adalah hasil tampilan aplikasi Laravel 13 yang berjalan di <code>php artisan serve</code>. Klik gambar untuk memperbesar:</p>

            <div id="screenshot-container">
                <div class="screenshot-frame">
                    <img src="../../img/pbkk-m13-welcome.png" alt="Halaman Welcome Default Laravel 13" onclick="openModal(this)">
                    <p class="caption">Gambar 1: Halaman Welcome default Laravel 13 (v13.45.0) setelah instalasi berhasil dijalankan.</p>
                </div>

                <div class="screenshot-frame">
                    <img src="../../img/pbkk-m13-hello.png" alt="Halaman Hello World Laravel Blade" onclick="openModal(this)">
                    <p class="caption">Gambar 2: Halaman rute /hello menggunakan Blade Template Engine (hello.blade.php).</p>
                </div>

                <div class="screenshot-frame">
                    <img src="../../img/pbkk-m13-halo.png" alt="Halaman Halo Controller HTML Tanpa CSS" onclick="openModal(this)">
                    <p class="caption">Gambar 3: Halaman rute /halo melalui HaloController@index menggunakan HTML standar polos tanpa CSS.</p>
                </div>
            </div>

            <hr>

            <!-- 6. Q&A -->
            <h2>6. Pertanyaan Pemahaman Dasar Laravel</h2>
            <div class="qa-box">
                <h4>Q1: Apa fungsi perintah <code>php artisan serve</code> pada Laravel?</h4>
                <p><strong>Jawaban:</strong> Perintah <code>php artisan serve</code> menjalankan built-in web server PHP lokal (default port 8000) yang langsung mengarah ke folder <code>public/</code> tanpa perlu konfigurasi Apache/Nginx terlebih dahulu.</p>
            </div>
            <div class="qa-box">
                <h4>Q2: Apa kelebihan Blade Template Engine (<code>{{ $var }}</code>) dibandingkan tag PHP biasa?</h4>
                <p><strong>Jawaban:</strong> Sintaks <code>{{ $var }}</code> otomatis memanggil fungsi <code>htmlspecialchars()</code> untuk melindungi tampilan dari serangan XSS, sekaligus mendukung fitur inheritance seperti <code>@extends</code> dan <code>@section</code>.</p>
            </div>
        </div>

        <footer class="portal-footer">
            <p>&copy; 2026 <strong>Ageng Prayogo</strong> (NRP: 5025241225) &bull; PBKK Pertemuan 13 &bull; <a href="https://github.com/YOGA3321/tugas-pweb---pbo" target="_blank" rel="noopener noreferrer">GitHub Repository</a> &bull; <a href="../">Kembali ke Daftar Tugas PBKK</a></p>
        </footer>
    </div>

    <div id="myModal" class="modal" onclick="closeModal()">
        <span class="modal-close" onclick="closeModal()">&times;</span>
        <img class="modal-content" id="img01">
    </div>

    <script>
    function copyCode(button, elementId) {
        const codeElement = document.getElementById(elementId);
        navigator.clipboard.writeText(codeElement.innerText).then(function() {
            button.innerText = 'Copied!';
            setTimeout(function() { button.innerText = 'Copy Code'; }, 2000);
        }, function() {
            button.innerText = 'Gagal';
        });
    }
    var modal = document.getElementById('myModal');
    var modalImg = document.getElementById("img01");
    function openModal(element) { modal.style.display = "block"; modal.style.opacity = "1"; modalImg.src = element.src; }
    function closeModal() { modal.style.opacity = "0"; setTimeout(function() { modal.style.display = "none"; }, 300); }
    </script>
</body>
</html>
