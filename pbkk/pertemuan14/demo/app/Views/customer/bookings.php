<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<div class="sf-container" style="padding:28px 20px 44px;">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
        <div>
            <h1 style="margin:0; font-size:1.5rem;">Pesanan &amp; E-Ticket Saya</h1>
            <p style="margin:3px 0 0; font-size:0.86rem; color:#64748b;">Kelola pembayaran Midtrans dan akses E-Ticket QR Code Anda.</p>
        </div>
        <a href="<?= base_url('/') ?>" class="sf-btn-outline">Cari Event Lain</a>
    </div>

    <div class="shadcn-card">
        <?php if (empty($bookings)): ?>
            <div style="text-align:center; padding:30px 10px; color:#64748b;">
                Anda belum memiliki pesanan tiket. <a href="<?= base_url('/') ?>" style="color:#2563eb; font-weight:600;">Jelajahi event sekarang</a>.
            </div>
        <?php else: ?>
            <div class="shadcn-table-wrap">
                <table class="shadcn-table">
                    <thead>
                        <tr>
                            <th>Kode Booking</th>
                            <th>Event</th>
                            <th>Jumlah</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($bookings as $b): ?>
                            <tr>
                                <td class="mono"><strong><?= esc($b['booking_code']) ?></strong></td>
                                <td>
                                    <div style="font-weight:600;"><?= esc($b['event_name']) ?></div>
                                    <div style="font-size:0.76rem; color:#71717a;"><?= esc(date('d M Y', strtotime($b['event_date']))) ?></div>
                                </td>
                                <td><?= esc((string) $b['total_tickets']) ?> tiket</td>
                                <td><strong>Rp <?= number_format((float) $b['total_amount'], 0, ',', '.') ?></strong></td>
                                <td>
                                    <?php $badgeClass = $b['status'] === 'Paid' ? 'badge-paid' : ($b['status'] === 'Pending' ? 'badge-pending' : 'badge-danger'); ?>
                                    <span class="shadcn-badge <?= $badgeClass ?>"><?= esc($b['status']) ?></span>
                                </td>
                                <td>
                                    <?php if ($b['status'] === 'Pending'): ?>
                                        <a href="<?= base_url('bookings/pay/' . $b['booking_code']) ?>" class="sf-btn-primary" style="padding:6px 12px; font-size:0.8rem;">Bayar (Midtrans)</a>
                                    <?php elseif ($b['status'] === 'Paid'): ?>
                                        <a href="<?= base_url('e-tickets/' . $b['booking_code']) ?>" class="shadcn-btn shadcn-btn-primary shadcn-btn-sm">Lihat E-Ticket QR</a>
                                    <?php else: ?>
                                        <span style="color:#71717a; font-size:0.8rem;">-</span>
                                    <?php endif; ?>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>
</div>
<?= $this->endSection() ?>
