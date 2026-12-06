<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding:36px 20px; max-width:480px;">
    <div class="shadcn-card" style="padding:26px;">
        <h1 style="margin:0 0 6px; font-size:1.4rem;">Daftar Akun Customer</h1>
        <p style="margin:0 0 18px; font-size:0.85rem; color:#64748b;">Buat akun untuk memesan tiket dan menyimpan E-Ticket QR Anda.</p>

        <form method="post" action="<?= base_url('register') ?>">
            <div style="margin-bottom:12px;">
                <label class="shadcn-label">Nama Lengkap</label>
                <input type="text" name="name" value="<?= esc(old('name')) ?>" class="shadcn-input" required>
            </div>
            <div style="margin-bottom:12px;">
                <label class="shadcn-label">Email</label>
                <input type="email" name="email" value="<?= esc(old('email')) ?>" class="shadcn-input" required>
            </div>
            <div style="margin-bottom:12px;">
                <label class="shadcn-label">Nomor HP / WhatsApp</label>
                <input type="text" name="phone" value="<?= esc(old('phone')) ?>" class="shadcn-input" placeholder="0812...">
            </div>
            <div style="margin-bottom:18px;">
                <label class="shadcn-label">Kata Sandi</label>
                <input type="password" name="password" class="shadcn-input" minlength="6" required>
            </div>
            <button type="submit" class="sf-btn-primary" style="width:100%; padding:10px;">Buat Akun Sekarang</button>
        </form>
    </div>
</div>
<?= $this->endSection() ?>
