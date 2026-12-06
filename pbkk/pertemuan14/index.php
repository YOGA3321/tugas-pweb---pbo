<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tugas Pertemuan 14: Aplikasi TIKETIN (CodeIgniter 4 + Midtrans + shadcn Admin) - PBKK</title>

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
        .architecture-card { background: linear-gradient(135deg, rgba(124, 58, 237, 0.05), rgba(37, 99, 235, 0.05)); border: 1px solid rgba(124, 58, 237, 0.2); border-radius: var(--radius-md); padding: 24px; margin: 25px 0; }
        .architecture-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 15px; margin-top: 15px; }
        .architecture-step { background: var(--bg-color); padding: 15px; border-radius: var(--radius-sm); box-shadow: var(--shadow-raised-sm); border-left: 3px solid var(--pbkk-color); }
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
            <span class="badge-subject">🎟️ Pertemuan 14 &bull; PBKK (Pemrograman Berbasis Kerangka Kerja)</span>
            <h1>TIKETIN: Sistem Pemesanan &amp; Manajemen Tiket Online (CodeIgniter 4 + Midtrans + shadcn Admin)</h1>

            <div class="meta-info">
                <strong>Nama:</strong> Ageng Prayogo &bull;
                <strong>NRP:</strong> 5025241225 &bull;
                <strong>Framework:</strong> CodeIgniter 4.7.6 (PHP 8.5) &bull;
                <strong>Database:</strong> MariaDB 11.8 Native Ubuntu (<code>127.0.0.1:3305</code>, <code>db_tiketin</code>) &bull;
                <strong>Payment:</strong> Midtrans Snap + Webhook SHA-512
            </div>

            <div class="github-box">
                <div class="github-box-info">
                    <strong>📦 Source Code Aplikasi &amp; PRD Implementasi (GitHub Repository)</strong>
                    <span>https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/pertemuan14</span>
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <a href="PRD_TIKETIN.md" target="_blank" class="btn-github" style="background:#2563eb;">📄 Baca PRD Markdown</a>
                    <a href="https://github.com/YOGA3321/tugas-pweb---pbo/tree/main/pbkk/pertemuan14/demo" target="_blank" rel="noopener noreferrer" class="btn-github">🔗 Source Code CI4 &rarr;</a>
                </div>
            </div>

            <hr>

            <!-- 1. Pendahuluan -->
            <h2>1. Pendahuluan &amp; Adaptasi PRD</h2>
            <p>
                Pada Pertemuan 14, studi kasus <strong>PRD Aplikasi TIKETIN CodeIgniter 4</strong> diadaptasi menjadi dokumen spesifikasi implementasi individu (<a href="PRD_TIKETIN.md" target="_blank"><code>PRD_TIKETIN.md</code></a>) serta prototipe aplikasi web nyata di direktori <code>pbkk/pertemuan14/demo/</code>. Aplikasi dirancang mencakup seluruh siklus inti pemesanan tiket event: katalog publik, reservasi kuota atomik, integrasi pembayaran <strong>Midtrans</strong> (Snap Token &amp; Webhook <code>SHA-512</code> dengan mode Sandbox Simulator), penerbitan E-Ticket QR Code SVG (<code>chillerlan/php-qrcode</code>), hingga validasi check-in di gate lokasi.
            </p>
            <p>
                Sesuai kebutuhan desain, antarmuka dipisah menjadi dua pengalaman visual: <strong>Storefront Event Modern</strong> untuk pelanggan di halaman depan, serta <strong>shadcn/ui Console</strong> (tema monokrom Zinc dengan sidebar kiri dan border tipis yang bersih) untuk portal Super Admin, Event Organizer, dan Ticket Officer.
            </p>

            <div class="architecture-card">
                <h3 style="margin-top:0; color:var(--text-heading); font-size:1.12rem;">🧭 Arsitektur RBAC 4 Peran &amp; Alur End-to-End</h3>
                <div class="architecture-grid">
                    <div class="architecture-step">
                        <strong>1. Customer (<code>customer</code>)</strong>
                        <span>Menjelajah event, memesan kategori tiket (kuota terkunci 15 menit), membayar via Midtrans, dan mengunduh E-Ticket QR.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>2. Event Organizer (<code>organizer</code>)</strong>
                        <span>Mempublikasikan event milik sendiri serta menambah kategori tiket (<code>Early Bird</code>, <code>Regular</code>, <code>VIP</code>) dan kuota di panel shadcn.</span>
                    </div>
                    <div class="architecture-step">
                        <strong>3. Super Admin (<code>admin</code>)</strong>
                        <span>Mengontrol seluruh metrik penjualan, verifikasi transaksi manual bila diperlukan, serta mengelola peran user (RBAC).</span>
                    </div>
                    <div class="architecture-step">
                        <strong>4. Ticket Officer (<code>officer</code>)</strong>
                        <span>Memindai / menginput kode <code>QR-TIKETIN-...</code> di Gate Terminal untuk validasi keaslian dan check-in atomik (<code>Valid</code> &rarr; <code>Used</code>).</span>
                    </div>
                </div>
            </div>

            <!-- 2. Basis Data & Midtrans -->
            <h2>2. Skema MariaDB (13 Tabel) &amp; Integrasi Midtrans di <code>.env</code></h2>
            <p>
                Database dijalankan pada <strong>MariaDB 11.8 native Ubuntu di port <code>3305</code></strong> (<code>db_tiketin</code>) yang diinisialisasi melalui <code>pbkk/pertemuan14/demo/database_tiketin.sql</code>. Seluruh relasi inti pada PRD diterapkan:
            </p>
            <div class="code-summary-grid">
                <div class="code-summary-box">
                    <h4>👥 Akses &amp; Event</h4>
                    <p><code>roles</code>, <code>users</code>, <code>event_categories</code>, <code>events</code>, <code>ticket_categories</code> (menghitung stok nyata: <code>quota - reserved_qty - sold_qty</code>), dan <code>event_officers</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>💳 Pemesanan &amp; Midtrans</h4>
                    <p><code>bookings</code>, <code>booking_items</code>, <code>payments</code>, serta <code>payment_logs</code> untuk menyimpan audit webhook JSON dan flag <code>signature_valid</code>.</p>
                </div>
                <div class="code-summary-box">
                    <h4>🎫 E-Ticket &amp; Audit Gate</h4>
                    <p><code>e_tickets</code>, <code>check_ins</code> (riwayat scan gate oleh officer beserta timestamp), dan <code>activity_logs</code>.</p>
                </div>
            </div>

            <pre><code># pbkk/pertemuan14/demo/.env
CI_ENVIRONMENT = development
app.baseURL = 'http://127.0.0.1:8092/'

database.default.hostname = 127.0.0.1
database.default.database = db_tiketin
database.default.username = tiketin
database.default.password = tiketin123
database.default.DBDriver = MySQLi
database.default.port = 3305

midtrans.isProduction = false
midtrans.merchantId = 'G000000000'
midtrans.clientKey = 'SB-Mid-client-TIKETIN-DEMO-KEY'
midtrans.serverKey = 'SB-Mid-server-TIKETIN-DEMO-KEY'
midtrans.adminFee = 5000</code></pre>

            <!-- 3. Inti Service Layer -->
            <h2>3. Implementasi Service Layer: Midtrans Signature &amp; QR Check-in</h2>
            <p>
                Untuk menjaga controller tetap ringkas, logika transaksi dipisahkan ke tiga class service utama: <code>BookingService.php</code>, <code>PaymentService.php</code>, dan <code>TicketService.php</code>.
            </p>
            <pre><code>// Potongan App/Services/PaymentService.php — Verifikasi Signature SHA-512 Midtrans
public function computeSignature(string $orderId, string $statusCode, string $grossAmount): string
{
    return hash('sha512', $orderId . $statusCode . $grossAmount . $this->config->serverKey);
}

public function handleWebhookPayload(array $payload): array
{
    // ... simpan audit ke payment_logs &amp; cek hash_equals()
    if (! $sigOk) {
        return ['ok' => false, 'http_code' => 403, 'message' => 'Signature SHA-512 Midtrans tidak valid.'];
    }
    // Idempotency check + konversi reserved_qty -&gt; sold_qty + TicketService::issueTicketsForBooking()
}</code></pre>

            <!-- 4. Hasil Pengujian -->
            <h2>4. Pengujian Fungsionalitas &amp; Keamanan RBAC</h2>
            <p>
                Aplikasi dijalankan dengan <code>php spark serve --host 127.0.0.1 --port 8092</code> terhubung langsung ke MariaDB port <code>3305</code>. Seluruh skenario diuji langsung melalui request HTTP terautentikasi maupun webhook API:
            </p>
            <table class="test-table">
                <thead>
                    <tr>
                        <th>Skenario Uji</th>
                        <th>Endpoint / Peran</th>
                        <th>Hasil Aktual</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Katalog &amp; Detail Event Publik + CSS</td>
                        <td><code>GET /</code>, <code>GET /events/surabaya-soundwave-festival-2026</code></td>
                        <td>HTTP <code>200</code>, 4 event tampil dengan kuota real-time dan stylesheet dimuat.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Isolasi RBAC Guest, Customer &amp; Organizer</td>
                        <td>Akses <code>/admin/dashboard</code> &amp; <code>/admin/users</code> oleh role non-berwenang</td>
                        <td>HTTP <code>302</code> redirect ke <code>/login</code> (guest) atau ditolak kembali ke beranda.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Validasi Signature Webhook Midtrans</td>
                        <td><code>POST /payment/midtrans/callback</code> (signature salah vs SHA-512 valid)</td>
                        <td>Signature palsu ditolak HTTP <code>403</code>; simulasi SHA-512 valid melunasi pesanan.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Penerbitan E-Ticket &amp; QR Code SVG</td>
                        <td><code>GET /e-tickets/{bookingCode}</code> setelah settlement</td>
                        <td>E-Ticket terbit dengan token <code>QR-TIKETIN-...</code> dan gambar QR SVG Base64.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                    <tr>
                        <td>Gate QR Check-in &amp; Anti-Duplikasi</td>
                        <td><code>POST /officer/checkin/verify</code> (scan ke-1 dan scan ke-2 token yang sama)</td>
                        <td>Scan ke-1: <strong>CHECK-IN VALID</strong> (<code>Used</code>); Scan ke-2: <strong>CHECK-IN DITOLAK</strong>.</td>
                        <td><span class="status-badge-ok">Lulus</span></td>
                    </tr>
                </tbody>
            </table>

            <!-- 5. Screenshots -->
            <h2>5. Dokumentasi Tampilan Aplikasi (Screenshot Langsung)</h2>

            <div class="screenshot-frame">
                <img src="screenshots/01-storefront-home.png" alt="Public Storefront TIKETIN">
                <div class="screenshot-caption">Gambar 1: Halaman Storefront Publik TIKETIN — pencarian event, filter kategori, dan kartu event real-time.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/02-midtrans-payment.png" alt="Midtrans Payment Gateway Simulator">
                <div class="screenshot-caption">Gambar 2: Halaman Checkout &amp; Pembayaran Midtrans Sandbox Simulator lengkap dengan biaya layanan dan webhook SHA-512.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/03-eticket-qr.png" alt="Digital E-Ticket QR Code SVG">
                <div class="screenshot-caption">Gambar 3: E-Ticket Digital setelah settlement Midtrans — menampilkan kode booking, status tiket Valid, dan QR Code SVG.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/04-admin-shadcn-dashboard.png" alt="shadcn Admin Dashboard Console">
                <div class="screenshot-caption">Gambar 4: Admin Console bergaya shadcn/ui (Zinc Monochrome) — metrik pendapatan, tiket terjual, transaksi terbaru, dan audit log.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/05-admin-events.png" alt="shadcn Admin Events & Ticket Tiers">
                <div class="screenshot-caption">Gambar 5: Manajemen Event &amp; Kategori Tiket pada Admin/Organizer Console (Publish Event dan tambah tier harga/kuota).</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/06-officer-checkin.png" alt="Ticket Officer Gate Check-in Terminal">
                <div class="screenshot-caption">Gambar 6: Gate QR Check-in Terminal untuk Ticket Officer — validasi token QR berhasil dan terekam pada Recent Gate Check-ins.</div>
            </div>

            <div class="screenshot-frame">
                <img src="screenshots/07-admin-mobile-drawer.png" alt="Mobile Responsive Drawer Console" style="max-width: 390px;">
                <div class="screenshot-caption">Gambar 7: Tampilan Responsif Mobile (390px) pada shadcn Console lengkap dengan slide-out navigation drawer tanpa horizontal overflow.</div>
            </div>

            <!-- 6. Tanya Jawab -->
            <h2>6. Tanya Jawab Implementasi</h2>
            <div class="qa-box">
                <h4>Bagaimana aplikasi tetap bisa diuji pembayarannya jika belum memasukkan Server Key / Client Key Midtrans asli di <code>.env</code>?</h4>
                <p>
                    <code>PaymentService</code> memeriksa apakah <code>midtrans.serverKey</code> masih berupa placeholder demo. Jika key Sandbox resmi dari Midtrans Dashboard dimasukkan, sistem memanggil <code>\Midtrans\Snap::getSnapToken()</code> dan membuka popup Snap resmi. Jika masih placeholder, UI menampilkan <strong>Midtrans Sandbox Simulator</strong> yang tetap mengeksekusi hash signature <code>SHA-512</code> ke alur <code>handleWebhookPayload()</code> sehingga log webhook, konversi kuota, dan penerbitan E-Ticket tetap teruji sepenuhnya.
                </p>
            </div>
            <div class="qa-box">
                <h4>Bagaimana mencegah overselling kuota tiket dan check-in ganda di pintu masuk?</h4>
                <p>
                    Saat checkout (<code>BookingService::createBooking</code>), pembaruan <code>reserved_qty</code> dibungkus transaksi database <code>transBegin()</code>/<code>transCommit()</code> terhadap sisa <code>quota - reserved_qty - sold_qty</code>. Saat Gate Officer memindai QR (<code>TicketService::validateAndCheckIn</code>), sistem mewajibkan status booking <code>Paid</code> dan status e-ticket <code>Valid</code> sebelum mengubahnya secara atomik menjadi <code>Used</code> dan mencatat baris di tabel <code>check_ins</code>.
                </p>
            </div>

        </div>
    </div>

</body>
</html>
