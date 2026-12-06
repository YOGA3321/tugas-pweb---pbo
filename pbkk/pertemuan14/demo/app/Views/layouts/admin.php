<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= esc($title ?? 'TIKETIN Console') ?></title>
    <link rel="stylesheet" href="<?= base_url('css/tiketin.css') ?>">
</head>
<body class="shadcn-body">
<?php
$role       = (string) session('role_name');
$activeMenu = $activeMenu ?? 'dashboard';
$userName   = (string) session('user_name');
$initials   = strtoupper(substr($userName !== '' ? $userName : 'TK', 0, 2));
?>
<div class="shadcn-shell">
    <div class="shadcn-backdrop" id="sidebarBackdrop" onclick="toggleAdminSidebar(false)"></div>

    <aside class="shadcn-sidebar" id="adminSidebar">
        <a href="<?= base_url('/') ?>" class="shadcn-brand">
            <div class="shadcn-logo-box">T</div>
            <div class="shadcn-brand-text">
                <span class="shadcn-brand-title">TIKETIN</span>
                <span class="shadcn-brand-sub">shadcn Console · <?= esc(strtoupper($role)) ?></span>
            </div>
        </a>

        <?php if (in_array($role, ['admin', 'organizer'], true)): ?>
            <div class="shadcn-nav-group">Workspace</div>
            <a href="<?= base_url('admin/dashboard') ?>" class="shadcn-nav-link <?= $activeMenu === 'dashboard' ? 'active' : '' ?>">
                <span>Overview &amp; Sales</span>
            </a>
            <a href="<?= base_url('admin/events') ?>" class="shadcn-nav-link <?= $activeMenu === 'events' ? 'active' : '' ?>">
                <span>Events &amp; Tickets</span>
            </a>
            <a href="<?= base_url('admin/bookings') ?>" class="shadcn-nav-link <?= $activeMenu === 'bookings' ? 'active' : '' ?>">
                <span>Transactions</span>
            </a>
        <?php endif; ?>

        <?php if ($role === 'admin'): ?>
            <a href="<?= base_url('admin/users') ?>" class="shadcn-nav-link <?= $activeMenu === 'users' ? 'active' : '' ?>">
                <span>Users &amp; Roles</span>
            </a>
        <?php endif; ?>

        <div class="shadcn-nav-group">Operations</div>
        <a href="<?= base_url('officer/checkin') ?>" class="shadcn-nav-link <?= $activeMenu === 'checkin' ? 'active' : '' ?>">
            <span>QR Gate Check-in</span>
        </a>
        <a href="<?= base_url('/') ?>" class="shadcn-nav-link">
            <span>Public Storefront &nearr;</span>
        </a>

        <div class="shadcn-sidebar-footer">
            <div class="shadcn-user-box">
                <div class="shadcn-avatar"><?= esc($initials) ?></div>
                <div style="min-width:0; flex:1;">
                    <div style="font-size:0.8rem; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        <?= esc($userName) ?>
                    </div>
                    <div style="font-size:0.7rem; color:#71717a;"><?= esc(session('user_email')) ?></div>
                </div>
            </div>
            <a href="<?= base_url('logout') ?>" class="shadcn-btn shadcn-btn-outline" style="width:100%; margin-top:8px;">
                Sign Out
            </a>
        </div>
    </aside>

    <div class="shadcn-main">
        <header class="shadcn-topbar">
            <div style="display:flex; align-items:center; gap:10px; font-size:0.84rem; color:#71717a;">
                <button type="button" class="shadcn-menu-btn" aria-label="Toggle Menu" onclick="toggleAdminSidebar()">&#9776;</button>
                <span>Console</span>
                <span>/</span>
                <strong style="color:#09090b;"><?= esc(ucfirst($activeMenu)) ?></strong>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
                <span class="shadcn-badge badge-neutral shadcn-topbar-pill-hide">Midtrans Sandbox Ready</span>
                <span class="shadcn-badge badge-dark"><?= esc(strtoupper($role)) ?></span>
            </div>
        </header>

        <main class="shadcn-content">
            <?php if (session()->getFlashdata('success')): ?>
                <div class="shadcn-alert alert-success"><?= esc(session()->getFlashdata('success')) ?></div>
            <?php endif; ?>
            <?php if (session()->getFlashdata('error')): ?>
                <div class="shadcn-alert alert-error"><?= esc(session()->getFlashdata('error')) ?></div>
            <?php endif; ?>

            <?= $this->renderSection('content') ?>
        </main>
    </div>
</div>
<script>
function toggleAdminSidebar(forceState) {
    var sidebar = document.getElementById('adminSidebar');
    var backdrop = document.getElementById('sidebarBackdrop');
    if (!sidebar || !backdrop) return;
    var next = typeof forceState === 'boolean' ? forceState : !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', next);
    backdrop.classList.toggle('open', next);
}
</script>
</body>
</html>
