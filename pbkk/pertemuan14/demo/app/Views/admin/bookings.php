<?= $this->extend('layouts/admin') ?>

<?= $this->section('content') ?>
<div class="shadcn-page-header">
    <div>
        <h1 class="shadcn-h1">Transactions &amp; Payment Verification</h1>
        <p class="shadcn-desc">Daftar seluruh pemesanan tiket, kanal Midtrans, dan verifikasi settlement.</p>
    </div>
</div>

<div class="shadcn-card">
    <div class="shadcn-table-wrap">
        <table class="shadcn-table">
            <thead>
                <tr>
                    <th>Booking Code</th>
                    <th>Customer</th>
                    <th>Event</th>
                    <th>Qty</th>
                    <th>Total</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($bookings)): ?>
                    <tr><td colspan="8" style="color:#71717a;">Belum ada transaksi.</td></tr>
                <?php else: ?>
                    <?php foreach ($bookings as $b): ?>
                        <tr>
                            <td class="mono"><strong><?= esc($b['booking_code']) ?></strong></td>
                            <td>
                                <div><?= esc($b['customer_name']) ?></div>
                                <div style="font-size:0.72rem; color:#71717a;"><?= esc($b['customer_email']) ?></div>
                            </td>
                            <td><?= esc($b['event_name']) ?></td>
                            <td><?= esc((string) $b['total_tickets']) ?></td>
                            <td><strong>Rp <?= number_format((float) $b['total_amount'], 0, ',', '.') ?></strong></td>
                            <td class="mono"><?= esc($b['payment_method'] ?? '-') ?></td>
                            <td>
                                <span class="shadcn-badge <?= $b['status'] === 'Paid' ? 'badge-paid' : ($b['status'] === 'Pending' ? 'badge-pending' : 'badge-danger') ?>">
                                    <?= esc($b['status']) ?>
                                </span>
                            </td>
                            <td>
                                <?php if ($b['status'] === 'Pending'): ?>
                                    <form method="post" action="<?= base_url('admin/bookings/' . $b['booking_code'] . '/verify') ?>" style="display:inline;">
                                        <button type="submit" class="shadcn-btn shadcn-btn-primary shadcn-btn-sm">Verify Paid</button>
                                    </form>
                                <?php elseif ($b['status'] === 'Paid'): ?>
                                    <a href="<?= base_url('e-tickets/' . $b['booking_code']) ?>" class="shadcn-btn shadcn-btn-outline shadcn-btn-sm">View E-Ticket</a>
                                <?php endif; ?>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
</div>
<?= $this->endSection() ?>
