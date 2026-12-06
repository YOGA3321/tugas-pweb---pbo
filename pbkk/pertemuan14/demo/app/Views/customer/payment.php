<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding:28px 20px 44px; max-width:960px;">
    <div style="margin-bottom:16px;">
        <a href="<?= base_url('bookings') ?>" style="color:#2563eb; font-weight:600; font-size:0.86rem;">&larr; Kembali ke Daftar Pesanan</a>
    </div>

    <div style="display:grid; grid-template-columns:1.1fr 0.9fr; gap:22px; align-items:start;">
        <div class="shadcn-card" style="padding:24px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                <div>
                    <div style="font-size:0.78rem; color:#64748b;">Kode Pesanan</div>
                    <h1 class="mono" style="margin:2px 0 0; font-size:1.25rem;"><?= esc($booking['booking_code']) ?></h1>
                </div>
                <span class="shadcn-badge badge-pending">Menunggu Pembayaran</span>
            </div>

            <div style="padding:14px; border-radius:10px; background:#f8fafc; border:1px solid #e2e8f0; margin-bottom:16px;">
                <div style="font-weight:700; font-size:1rem; color:#0f172a;"><?= esc($booking['event_name']) ?></div>
                <div style="font-size:0.82rem; color:#64748b; margin-top:4px;">
                    <?= esc(date('d M Y', strtotime($booking['event_date']))) ?> · <?= esc($booking['venue']) ?>
                </div>
            </div>

            <table class="shadcn-table" style="margin-bottom:14px;">
                <thead>
                    <tr>
                        <th>Tiket</th>
                        <th>Qty</th>
                        <th style="text-align:right;">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($items as $item): ?>
                        <tr>
                            <td><?= esc($item['ticket_name']) ?></td>
                            <td><?= esc((string) $item['quantity']) ?>x</td>
                            <td style="text-align:right;">Rp <?= number_format((float) $item['subtotal'], 0, ',', '.') ?></td>
                        </tr>
                    <?php endforeach; ?>
                    <tr>
                        <td colspan="2" style="color:#64748b;">Biaya Layanan Platform</td>
                        <td style="text-align:right;">Rp <?= number_format((float) $booking['admin_fee'], 0, ',', '.') ?></td>
                    </tr>
                    <tr>
                        <td colspan="2"><strong>Total Pembayaran</strong></td>
                        <td style="text-align:right; font-size:1.05rem; color:#123b72;"><strong>Rp <?= number_format((float) $booking['total_amount'], 0, ',', '.') ?></strong></td>
                    </tr>
                </tbody>
            </table>

            <div style="font-size:0.78rem; color:#64748b;">
                Snap Reference: <span class="mono"><?= esc($snapPayload['snap_token']) ?></span><br>
                Batas waktu bayar: <strong><?= esc($booking['expired_at']) ?></strong>
            </div>
        </div>

        <div class="shadcn-card" style="padding:24px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                <h2 style="margin:0; font-size:1.1rem;">Midtrans Payment Gateway</h2>
                <span class="shadcn-badge badge-neutral">Sandbox</span>
            </div>

            <?php if (! empty($snapPayload['error'])): ?>
                <div class="shadcn-alert" style="background:#fefce8; border-color:#fef08a; color:#854d0e; font-size:0.8rem;">
                    <?= esc($snapPayload['error']) ?>
                </div>
            <?php endif; ?>

            <?php if ($snapPayload['mode'] === 'midtrans_snap'): ?>
                <p style="font-size:0.84rem; color:#475569; margin:0 0 14px;">
                    Klik tombol di bawah untuk membuka popup pembayaran resmi <strong>Midtrans Snap</strong>.
                </p>
                <button type="button" id="pay-button" class="sf-btn-primary" style="width:100%; padding:12px; margin-bottom:12px;">
                    Buka Popup Midtrans Snap
                </button>
                <script src="<?= esc($snapPayload['snap_js_url']) ?>" data-client-key="<?= esc($snapPayload['client_key']) ?>"></script>
                <script>
                    document.getElementById('pay-button').addEventListener('click', function () {
                        window.snap.pay('<?= esc($snapPayload['snap_token']) ?>', {
                            onSuccess: function () { window.location.href = '<?= base_url('e-tickets/' . $booking['booking_code']) ?>'; },
                            onPending: function () { window.location.reload(); }
                        });
                    });
                </script>
            <?php else: ?>
                <p style="font-size:0.83rem; color:#475569; margin:0 0 14px;">
                    Mode <strong>Midtrans Sandbox Simulator</strong> aktif (karena `.env` memakai key placeholder demo). Aksi di bawah mengirim notifikasi resmi beserta <strong>SHA-512 Signature</strong> ke webhook <code>/payment/midtrans/callback</code>.
                </p>

                <form method="post" action="<?= base_url('bookings/simulate-pay/' . $booking['booking_code']) ?>">
                    <div style="margin-bottom:14px;">
                        <label class="shadcn-label">Pilih Kanal Pembayaran Midtrans</label>
                        <select name="channel" class="shadcn-select">
                            <option value="midtrans_qris">QRIS (Midtrans Instant)</option>
                            <option value="bca_va">BCA Virtual Account</option>
                            <option value="bri_va">BRI Virtual Account</option>
                            <option value="gopay">GoPay / E-Wallet</option>
                        </select>
                    </div>
                    <button type="submit" class="shadcn-btn shadcn-btn-primary" style="width:100%; height:42px;">
                        Simulasikan Bayar Lunas (Webhook SHA-512)
                    </button>
                </form>
            <?php endif; ?>
        </div>
    </div>
</div>
<?= $this->endSection() ?>
