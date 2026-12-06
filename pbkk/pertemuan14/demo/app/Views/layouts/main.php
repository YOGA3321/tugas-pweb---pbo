<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= esc($title ?? 'TIKETIN') ?></title>
    <link rel="stylesheet" href="<?= base_url('css/tiketin.css') ?>">
</head>
<body>
    <header class="sf-nav">
        <div class="sf-container sf-nav-inner">
            <a href="<?= base_url('/') ?>" class="sf-brand">
                <span class="sf-brand-mark">T</span>
                <span>TIKETIN</span>
            </a>

            <button type="button" class="sf-mobile-toggle" aria-label="Toggle Navigation"
                    onclick="document.getElementById('sfNavLinks').classList.toggle('open')">&#9776;</button>

            <nav class="sf-nav-links" id="sfNavLinks">
                <a href="<?= base_url('/') ?>" class="sf-link">Jelajah Event</a>
                <?php if (session('user_id')): ?>
                    <a href="<?= base_url('bookings') ?>" class="sf-link">Pesanan Saya</a>

                    <?php if (in_array(session('role_name'), ['admin', 'organizer'], true)): ?>
                        <a href="<?= base_url('admin/dashboard') ?>" class="sf-link">Console Admin</a>
                    <?php endif; ?>

                    <?php if (in_array(session('role_name'), ['officer', 'organizer', 'admin'], true)): ?>
                        <a href="<?= base_url('officer/checkin') ?>" class="sf-link">Gate Check-in</a>
                    <?php endif; ?>

                    <span class="shadcn-badge badge-neutral"><?= esc(session('user_name')) ?> (<?= esc(strtoupper((string) session('role_name'))) ?>)</span>
                    <a href="<?= base_url('logout') ?>" class="sf-btn-outline">Keluar</a>
                <?php else: ?>
                    <a href="<?= base_url('login') ?>" class="sf-link">Masuk</a>
                    <a href="<?= base_url('register') ?>" class="sf-btn-primary">Daftar</a>
                <?php endif; ?>
            </nav>
        </div>
    </header>

    <?php if (session()->getFlashdata('success')): ?>
        <div class="sf-container" style="margin-top: 16px;">
            <div class="shadcn-alert alert-success"><?= esc(session()->getFlashdata('success')) ?></div>
        </div>
    <?php endif; ?>

    <?php if (session()->getFlashdata('error')): ?>
        <div class="sf-container" style="margin-top: 16px;">
            <div class="shadcn-alert alert-error"><?= esc(session()->getFlashdata('error')) ?></div>
        </div>
    <?php endif; ?>

    <?= $this->renderSection('content') ?>

    <footer style="border-top: 1px solid #e2e8f0; background: #ffffff; padding: 26px 0; margin-top: 40px;">
        <div class="sf-container" style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; font-size:0.84rem; color:#64748b;">
            <div>
                <strong style="color:#0f172a;">TIKETIN</strong> — Online Ticket Booking &amp; Management System (CodeIgniter 4 + Midtrans Sandbox)
            </div>
            <div>PBKK Pertemuan 14 · Ageng Prayogo (5025241225)</div>
        </div>
    </footer>
</body>
</html>
