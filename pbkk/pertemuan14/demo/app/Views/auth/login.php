<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding:36px 20px; max-width:920px;">
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:24px; align-items:start;">
        <div class="shadcn-card" style="padding:26px;">
            <h1 style="margin:0 0 6px; font-size:1.45rem;">Masuk ke TIKETIN</h1>
            <p style="margin:0 0 18px; font-size:0.86rem; color:#64748b;">Akses Storefront Customer, shadcn Admin Console, atau Gate Officer.</p>

            <form method="post" action="<?= base_url('login') ?>">
                <div style="margin-bottom:14px;">
                    <label class="shadcn-label" for="email">Email</label>
                    <input id="email" type="email" name="email" value="<?= esc(old('email')) ?>" class="shadcn-input" placeholder="nama@tiketin.test" required>
                </div>
                <div style="margin-bottom:18px;">
                    <label class="shadcn-label" for="password">Kata Sandi</label>
                    <input id="password" type="password" name="password" class="shadcn-input" placeholder="••••••••" required>
                </div>
                <button type="submit" class="shadcn-btn shadcn-btn-primary" style="width:100%; height:40px;">Sign In</button>
            </form>

            <div style="margin-top:14px; font-size:0.84rem; color:#64748b; text-align:center;">
                Belum punya akun? <a href="<?= base_url('register') ?>" style="color:#2563eb; font-weight:600;">Daftar Customer</a>
            </div>
        </div>

        <div class="shadcn-card" style="padding:22px; background:#ffffff;">
            <div style="font-size:0.9rem; font-weight:700; margin-bottom:4px;">Akun Pengujian RBAC (4 Role)</div>
            <p style="margin:0 0 14px; font-size:0.8rem; color:#71717a;">Klik salah satu akun untuk mengisi form login otomatis (password: <code>tiketin123</code>).</p>

            <div style="display:flex; flex-direction:column; gap:8px;">
                <?php
                $demos = [
                    ['role' => 'Super Admin', 'email' => 'admin@tiketin.test', 'desc' => 'shadcn Console penuh, kelola user & transaksi'],
                    ['role' => 'Event Organizer', 'email' => 'organizer@tiketin.test', 'desc' => 'Buat & kelola event serta kategori tiket'],
                    ['role' => 'Ticket Officer', 'email' => 'officer@tiketin.test', 'desc' => 'Portal scan & validasi QR Code gate'],
                    ['role' => 'Customer', 'email' => 'customer@tiketin.test', 'desc' => 'Beli tiket, bayar Midtrans & unduh E-Ticket'],
                ];
                ?>
                <?php foreach ($demos as $demo): ?>
                    <button type="button"
                        onclick="document.getElementById('email').value='<?= esc($demo['email']) ?>'; document.getElementById('password').value='tiketin123';"
                        style="text-align:left; padding:10px 12px; border:1px solid #e4e4e7; border-radius:8px; background:#fafafa; cursor:pointer;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <strong style="font-size:0.84rem; color:#09090b;"><?= esc($demo['role']) ?></strong>
                            <span class="mono" style="color:#2563eb;"><?= esc($demo['email']) ?></span>
                        </div>
                        <div style="font-size:0.75rem; color:#71717a; margin-top:2px;"><?= esc($demo['desc']) ?></div>
                    </button>
                <?php endforeach; ?>
            </div>
        </div>
    </div>
</div>
<?= $this->endSection() ?>
