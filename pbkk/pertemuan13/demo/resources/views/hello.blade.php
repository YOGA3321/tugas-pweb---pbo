<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hello World - Laravel</title>
    <style>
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
        h1 {
            font-size: 1.85rem;
            color: #0f172a;
            margin-bottom: 8px;
        }
        p.sub {
            color: #64748b;
            font-size: 0.95rem;
            margin-bottom: 22px;
            line-height: 1.6;
        }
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
        .footer {
            font-size: 0.8rem;
            color: #94a3b8;
        }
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
    </style>
</head>
<body>
    <main class="card">
        <span class="badge">PBKK &bull; Minggu 13</span>
        <h1>Hello World dari Laravel!</h1>
        <p class="sub">Instalasi framework Laravel berhasil dijalankan menggunakan <code>php artisan serve</code> dan Blade Template Engine.</p>

        <div class="meta">
            <div class="meta-row"><span>Nama</span><strong>{{ $nama }}</strong></div>
            <div class="meta-row"><span>NRP</span><strong>{{ $nrp }}</strong></div>
            <div class="meta-row"><span>Laravel Version</span><strong>v{{ app()->version() }}</strong></div>
            <div class="meta-row"><span>PHP Runtime</span><strong>v{{ PHP_VERSION }}</strong></div>
        </div>

        <a href="/" class="btn-back">Lihat Halaman Welcome Default &rarr;</a>
    </main>
</body>
</html>
