<?= $this->extend('layouts/admin') ?>

<?= $this->section('content') ?>
<div class="shadcn-page-header">
    <div>
        <h1 class="shadcn-h1">Overview &amp; Sales</h1>
        <p class="shadcn-desc">Ringkasan pendapatan Midtrans, performa penjualan tiket, dan status gate check-in.</p>
    </div>
    <div style="display:flex; gap:8px;">
        <a href="<?= base_url('admin/events') ?>" class="shadcn-btn shadcn-btn-primary">+ Create Event</a>
        <a href="<?= base_url('officer/checkin') ?>" class="shadcn-btn shadcn-btn-outline">Open QR Gate</a>
    </div>
</div>

<div class="shadcn-grid-4">
    <div class="shadcn-card">
        <div class="shadcn-stat-label"><span>Total Revenue</span><span>IDR</span></div>
        <div class="shadcn-stat-val">Rp <?= number_format((float) ($stats['revenue'] ?? 0), 0, ',', '.') ?></div>
        <div class="shadcn-stat-sub"><?= esc((string) ($stats['paid_bookings'] ?? 0)) ?> transaksi terverifikasi lunas</div>
    </div>
    <div class="shadcn-card">
        <div class="shadcn-stat-label"><span>Tickets Sold</span><span>#</span></div>
        <div class="shadcn-stat-val"><?= esc((string) ($ticketStats['sold_qty'] ?? 0)) ?></div>
        <div class="shadcn-stat-sub"><?= esc((string) ($ticketStats['remaining_qty'] ?? 0)) ?> kursi tersedia</div>
    </div>
    <div class="shadcn-card">
        <div class="shadcn-stat-label"><span>Active Events</span><span>CAL</span></div>
        <div class="shadcn-stat-val"><?= esc((string) count($events)) ?></div>
        <div class="shadcn-stat-sub">Published di katalog storefront</div>
    </div>
    <div class="shadcn-card">
        <div class="shadcn-stat-label"><span>Gate Check-ins</span><span>QR</span></div>
        <div class="shadcn-stat-val"><?= esc((string) $checkedInCount) ?></div>
        <div class="shadcn-stat-sub">E-Ticket tervalidasi di lokasi</div>
    </div>
</div>

<div class="shadcn-grid-2">
    <div class="shadcn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <div>
                <h2 style="margin:0; font-size:1rem; font-weight:600;">Recent Transactions</h2>
                <p style="margin:2px 0 0; font-size:0.78rem; color:#71717a;">Pemesanan terbaru &amp; status settlement Midtrans.</p>
            </div>
            <a href="<?= base_url('admin/bookings') ?>" class="shadcn-btn shadcn-btn-outline shadcn-btn-sm">View All</a>
        </div>

        <div class="shadcn-table-wrap">
            <table class="shadcn-table">
                <thead>
                    <tr>
                        <th>Booking</th>
                        <th>Customer</th>
                        <th>Event</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($recentBookings)): ?>
                        <tr><td colspan="5" style="color:#71717a;">Belum ada transaksi.</td></tr>
                    <?php else: ?>
                        <?php foreach ($recentBookings as $b): ?>
                            <tr>
                                <td class="mono nowrap"><?= esc($b['booking_code']) ?></td>
                                <td class="nowrap"><?= esc($b['customer_name']) ?></td>
                                <td><?= esc(mb_strimwidth($b['event_name'], 0, 34, '...')) ?></td>
                                <td class="nowrap">Rp <?= number_format((float) $b['total_amount'], 0, ',', '.') ?></td>
                                <td>
                                    <span class="shadcn-badge <?= $b['status'] === 'Paid' ? 'badge-paid' : ($b['status'] === 'Pending' ? 'badge-pending' : 'badge-danger') ?>">
                                        <?= esc($b['status']) ?>
                                    </span>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>

    <div class="shadcn-card">
        <h2 style="margin:0 0 4px; font-size:1rem; font-weight:600;">Recent Activity Audit</h2>
        <p style="margin:0 0 14px; font-size:0.78rem; color:#71717a;">Catatan aktivitas sistem &amp; gateway webhook.</p>

        <div style="display:flex; flex-direction:column; gap:10px;">
            <?php foreach ($recentLogs as $log): ?>
                <div style="padding:10px 12px; border:1px solid #e4e4e7; border-radius:6px; background:#fafafa;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <span class="mono" style="font-weight:600; color:#18181b;"><?= esc($log['activity']) ?></span>
                        <span style="font-size:0.7rem; color:#71717a;"><?= esc(date('H:i', strtotime($log['created_at']))) ?></span>
                    </div>
                    <div style="font-size:0.8rem; color:#52525b; margin-top:3px;"><?= esc($log['description']) ?></div>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</div>
<?= $this->endSection() ?>
