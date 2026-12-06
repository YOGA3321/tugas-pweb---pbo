<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding-top:28px; padding-bottom:44px;">
    <div style="margin-bottom:16px; font-size:0.86rem; color:#64748b;">
        <a href="<?= base_url('/') ?>" style="color:#2563eb; font-weight:600;">&larr; Kembali ke Katalog Event</a>
    </div>

    <div style="display:grid; grid-template-columns:1.25fr 0.9fr; gap:24px; align-items:start;">
        <div class="shadcn-card" style="padding:26px;">
            <span class="shadcn-badge badge-neutral" style="margin-bottom:10px;"><?= esc($event['category_name']) ?></span>
            <h1 style="margin:0 0 12px; font-size:1.75rem; color:#0f172a; line-height:1.25;"><?= esc($event['event_name']) ?></h1>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px,1fr)); gap:12px; padding:14px; background:#f8fafc; border-radius:10px; border:1px solid #e2e8f0; margin-bottom:18px; font-size:0.86rem;">
                <div>
                    <div style="color:#64748b; font-size:0.75rem;">Tanggal &amp; Jam</div>
                    <strong><?= esc(date('d M Y', strtotime($event['event_date']))) ?> · <?= esc(substr($event['start_time'], 0, 5)) ?>–<?= esc(substr($event['end_time'], 0, 5)) ?></strong>
                </div>
                <div>
                    <div style="color:#64748b; font-size:0.75rem;">Lokasi Venue</div>
                    <strong><?= esc($event['venue']) ?>, <?= esc($event['city']) ?></strong>
                </div>
                <div>
                    <div style="color:#64748b; font-size:0.75rem;">Penyelenggara</div>
                    <strong><?= esc($event['organizer_name']) ?></strong>
                </div>
            </div>

            <h3 style="margin:0 0 8px; font-size:1rem;">Tentang Event</h3>
            <p style="margin:0 0 16px; color:#334155; font-size:0.93rem; line-height:1.65;"><?= nl2br(esc($event['description'])) ?></p>
            <div style="font-size:0.84rem; color:#64748b;">
                <strong>Alamat Lengkap:</strong> <?= esc($event['address']) ?>
            </div>
        </div>

        <div class="shadcn-card" style="padding:24px;">
            <h2 style="margin:0 0 6px; font-size:1.15rem;">Pilih Kategori Tiket</h2>
            <p style="margin:0 0 16px; font-size:0.83rem; color:#64748b;">Kuota terkunci otomatis selama 15 menit saat checkout.</p>

            <?php if (empty($ticketCategories)): ?>
                <div class="shadcn-alert">Kategori tiket belum ditambahkan oleh Organizer.</div>
            <?php else: ?>
                <form method="post" action="<?= base_url('bookings/checkout') ?>">
                    <input type="hidden" name="event_id" value="<?= esc((string) $event['id']) ?>">

                    <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
                        <?php foreach ($ticketCategories as $idx => $tc): ?>
                            <?php $avail = max(0, (int) $tc['quota'] - (int) $tc['reserved_qty'] - (int) $tc['sold_qty']); ?>
                            <label style="display:flex; justify-content:space-between; align-items:center; gap:12px; padding:12px 14px; border:1px solid #cbd5e1; border-radius:10px; cursor:pointer; background:#fff;">
                                <div style="display:flex; align-items:center; gap:10px;">
                                    <input type="radio" name="ticket_category_id" value="<?= esc((string) $tc['id']) ?>"
                                        <?= $idx === 0 && $avail > 0 ? 'checked' : '' ?>
                                        <?= $avail < 1 ? 'disabled' : '' ?>>
                                    <div>
                                        <div style="font-weight:700; font-size:0.92rem; color:#0f172a;"><?= esc($tc['ticket_name']) ?></div>
                                        <div style="font-size:0.76rem; color:#64748b;">
                                            Tersedia: <strong><?= esc((string) $avail) ?></strong> · Maks <?= esc((string) $tc['max_per_order']) ?>/order
                                        </div>
                                    </div>
                                </div>
                                <div style="font-weight:800; color:#123b72; font-size:0.95rem;">
                                    Rp <?= number_format((float) $tc['price'], 0, ',', '.') ?>
                                </div>
                            </label>
                        <?php endforeach; ?>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label class="shadcn-label" for="qty">Jumlah Tiket</label>
                        <input id="qty" type="number" name="quantity" class="shadcn-input" min="1" max="5" value="1" required>
                    </div>

                    <div style="padding:12px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; font-size:0.82rem; color:#475569; margin-bottom:16px;">
                        Biaya layanan platform: <strong>Rp 5.000</strong> / transaksi. Pembayaran diproses via <strong>Midtrans</strong>.
                    </div>

                    <?php if (session('user_id')): ?>
                        <button type="submit" class="sf-btn-primary" style="width:100%; padding:11px;">Pesan &amp; Lanjutkan ke Pembayaran</button>
                    <?php else: ?>
                        <a href="<?= base_url('login') ?>" class="sf-btn-primary" style="width:100%; padding:11px;">Login untuk Memesan Tiket</a>
                    <?php endif; ?>
                </form>
            <?php endif; ?>
        </div>
    </div>
</div>
<?= $this->endSection() ?>
