<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding:28px 20px 44px; max-width:920px;">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
        <div>
            <a href="<?= base_url('bookings') ?>" style="color:#2563eb; font-size:0.84rem; font-weight:600;">&larr; Pesanan Saya</a>
            <h1 style="margin:4px 0 0; font-size:1.5rem;">E-Ticket Digital &amp; QR Code</h1>
        </div>
        <button type="button" onclick="window.print()" class="sf-btn-outline">Cetak / Simpan PDF</button>
    </div>

    <?php foreach ($tickets as $t): ?>
        <div class="eticket-card">
            <div class="eticket-left">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
                    <span class="shadcn-badge <?= $t['status'] === 'Valid' ? 'badge-valid' : ($t['status'] === 'Used' ? 'badge-used' : 'badge-danger') ?>">
                        Status: <?= esc($t['status']) ?>
                    </span>
                    <span class="mono" style="color:#64748b;"><?= esc($t['ticket_code']) ?></span>
                </div>

                <h2 style="margin:0 0 6px; font-size:1.25rem; color:#0f172a;"><?= esc($t['event_name']) ?></h2>
                <div style="font-size:0.86rem; color:#475569; margin-bottom:14px;">
                    <?= esc(date('d M Y', strtotime($t['event_date']))) ?> · <?= esc(substr($t['start_time'], 0, 5)) ?> WIB · <?= esc($t['venue']) ?>, <?= esc($t['city']) ?>
                </div>

                <div style="display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; padding-top:12px; border-top:1px solid #e2e8f0; font-size:0.82rem;">
                    <div>
                        <div style="color:#64748b; font-size:0.72rem;">Kategori Tiket</div>
                        <strong><?= esc($t['ticket_name']) ?></strong>
                    </div>
                    <div>
                        <div style="color:#64748b; font-size:0.72rem;">Pemegang Tiket</div>
                        <strong><?= esc($t['attendee_name']) ?></strong>
                    </div>
                    <div>
                        <div style="color:#64748b; font-size:0.72rem;">Kode Booking</div>
                        <strong class="mono"><?= esc($t['booking_code']) ?></strong>
                    </div>
                </div>

                <?php if (! empty($t['checkin_time'])): ?>
                    <div style="margin-top:10px; font-size:0.78rem; color:#166534;">
                        Check-in tercatat pada: <strong><?= esc($t['checkin_time']) ?></strong>
                    </div>
                <?php endif; ?>
            </div>

            <div class="eticket-right">
                <img src="<?= esc($t['qr_svg_uri']) ?>" alt="QR Code <?= esc($t['ticket_code']) ?>" class="eticket-qr-img">
                <div class="mono" style="margin-top:8px; font-size:0.72rem; word-break:break-all; color:#334155;">
                    <?= esc($t['qr_token']) ?>
                </div>
                <div style="font-size:0.7rem; color:#64748b; margin-top:4px;">Tunjukkan ke Ticket Officer di Gate</div>
            </div>
        </div>
    <?php endforeach; ?>
</div>
<?= $this->endSection() ?>
