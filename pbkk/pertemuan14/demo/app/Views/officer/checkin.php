<?= $this->extend('layouts/admin') ?>

<?= $this->section('content') ?>
<div class="shadcn-page-header">
    <div>
        <h1 class="shadcn-h1">Gate QR Check-in Terminal</h1>
        <p class="shadcn-desc">Validasi keaslian e-ticket, status pembayaran, dan ubah status menjadi Used secara atomik.</p>
    </div>
</div>

<div class="shadcn-grid-2" style="grid-template-columns: 0.95fr 1.25fr; align-items:start;">
    <div class="shadcn-card">
        <h2 style="margin:0 0 4px; font-size:1rem; font-weight:600;">Scan / Input E-Ticket Code</h2>
        <p style="margin:0 0 14px; font-size:0.78rem; color:#71717a;">Masukkan Kode Tiket (<code>ETK-...</code>) atau <code>QR-TIKETIN-...</code> token.</p>

        <form method="post" action="<?= base_url('officer/checkin/verify') ?>">
            <div style="margin-bottom:12px;">
                <label class="shadcn-label" for="qr-input">Ticket Code / QR Token</label>
                <input id="qr-input" type="text" name="code" class="shadcn-input mono" placeholder="Contoh: QR-TIKETIN-VALID-0001" autofocus required>
            </div>
            <button type="submit" class="shadcn-btn shadcn-btn-primary" style="width:100%; height:40px;">
                Validate &amp; Check In
            </button>
        </form>

        <div style="margin-top:14px; padding:12px; border-radius:6px; background:#fafafa; border:1px solid #e4e4e7; font-size:0.78rem; color:#52525b;">
            <strong>Sample Test Tokens:</strong><br>
            1. Valid ticket: <code style="cursor:pointer; color:#2563eb;" onclick="document.getElementById('qr-input').value='QR-TIKETIN-VALID-0001'">QR-TIKETIN-VALID-0001</code><br>
            2. Already used: <code style="cursor:pointer; color:#dc2626;" onclick="document.getElementById('qr-input').value='QR-TIKETIN-USED-0002'">QR-TIKETIN-USED-0002</code>
        </div>

        <?php if (! empty($scanResult)): ?>
            <div class="shadcn-alert <?= ! empty($scanResult['ok']) ? 'alert-success' : 'alert-error' ?>" style="margin-top:14px; margin-bottom:0;">
                <strong><?= ! empty($scanResult['ok']) ? 'CHECK-IN VALID' : 'CHECK-IN DITOLAK' ?></strong><br>
                <?= esc($scanResult['message']) ?>
                <?php if (! empty($scanResult['ticket'])): ?>
                    <div style="margin-top:8px; font-size:0.78rem;">
                        Pemegang: <strong><?= esc($scanResult['ticket']['attendee_name']) ?></strong> ·
                        Event: <strong><?= esc($scanResult['ticket']['event_name']) ?></strong> ·
                        Tier: <strong><?= esc($scanResult['ticket']['ticket_name']) ?></strong>
                    </div>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </div>

    <div class="shadcn-card">
        <h2 style="margin:0 0 4px; font-size:1rem; font-weight:600;">Recent Gate Check-ins</h2>
        <p style="margin:0 0 12px; font-size:0.78rem; color:#71717a;">Rekap kehadiran peserta di pintu masuk event.</p>

        <div class="shadcn-table-wrap">
            <table class="shadcn-table">
                <thead>
                    <tr>
                        <th>Ticket Code</th>
                        <th>Attendee</th>
                        <th>Event</th>
                        <th>Time</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($recentCheckIns)): ?>
                        <tr><td colspan="5" style="color:#71717a;">Belum ada peserta yang check-in.</td></tr>
                    <?php else: ?>
                        <?php foreach ($recentCheckIns as $ci): ?>
                            <tr>
                                <td class="mono"><?= esc($ci['ticket_code']) ?></td>
                                <td>
                                    <div><strong><?= esc($ci['attendee_name']) ?></strong></div>
                                    <div style="font-size:0.72rem; color:#71717a;"><?= esc($ci['ticket_name']) ?></div>
                                </td>
                                <td><?= esc($ci['event_name']) ?></td>
                                <td class="mono"><?= esc(date('d M H:i', strtotime($ci['checkin_time']))) ?></td>
                                <td><span class="shadcn-badge badge-used"><?= esc($ci['status']) ?></span></td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>
<?= $this->endSection() ?>
