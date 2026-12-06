<?= $this->extend('layouts/admin') ?>

<?= $this->section('content') ?>
<div class="shadcn-page-header">
    <div>
        <h1 class="shadcn-h1">Events &amp; Ticket Categories</h1>
        <p class="shadcn-desc">Buat event baru dan kelola kuota kategori tiket (Early Bird, Regular, VIP).</p>
    </div>
    <a href="<?= base_url('/') ?>" class="shadcn-btn shadcn-btn-outline">Preview Storefront</a>
</div>

<div class="shadcn-grid-2" style="grid-template-columns: 0.95fr 1.45fr; align-items:start;">
    <div class="shadcn-card">
        <h2 style="margin:0 0 4px; font-size:1rem; font-weight:600;">Publish New Event</h2>
        <p style="margin:0 0 14px; font-size:0.78rem; color:#71717a;">Event langsung tayang di halaman katalog publik.</p>

        <form method="post" action="<?= base_url('admin/events') ?>">
            <div style="margin-bottom:10px;">
                <label class="shadcn-label">Event Name</label>
                <input type="text" name="event_name" class="shadcn-input" placeholder="Contoh: Surabaya Tech Expo 2026" required>
            </div>
            <div style="margin-bottom:10px;">
                <label class="shadcn-label">Category</label>
                <select name="category_id" class="shadcn-select" required>
                    <?php foreach ($categories as $cat): ?>
                        <option value="<?= esc((string) $cat['id']) ?>"><?= esc($cat['category_name']) ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-bottom:10px;">
                <div>
                    <label class="shadcn-label">Date</label>
                    <input type="date" name="event_date" class="shadcn-input" value="<?= date('Y-m-d', strtotime('+14 days')) ?>" required>
                </div>
                <div>
                    <label class="shadcn-label">Start</label>
                    <input type="time" name="start_time" class="shadcn-input" value="18:00" required>
                </div>
                <div>
                    <label class="shadcn-label">End</label>
                    <input type="time" name="end_time" class="shadcn-input" value="22:00" required>
                </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
                <div>
                    <label class="shadcn-label">Venue</label>
                    <input type="text" name="venue" class="shadcn-input" placeholder="Graha ITS" required>
                </div>
                <div>
                    <label class="shadcn-label">City</label>
                    <input type="text" name="city" class="shadcn-input" value="Surabaya" required>
                </div>
            </div>
            <div style="margin-bottom:10px;">
                <label class="shadcn-label">Address</label>
                <input type="text" name="address" class="shadcn-input" placeholder="Jl. Teknik Kimia, Sukolilo" required>
            </div>
            <div style="margin-bottom:14px;">
                <label class="shadcn-label">Description</label>
                <textarea name="description" rows="3" class="shadcn-textarea" required></textarea>
            </div>
            <button type="submit" class="shadcn-btn shadcn-btn-primary" style="width:100%;">Publish Event</button>
        </form>
    </div>

    <div style="display:flex; flex-direction:column; gap:14px;">
        <?php foreach ($events as $ev): ?>
            <div class="shadcn-card">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:10px;">
                    <div>
                        <span class="shadcn-badge badge-neutral"><?= esc($ev['category_name']) ?></span>
                        <h3 style="margin:6px 0 2px; font-size:1.02rem;"><?= esc($ev['event_name']) ?></h3>
                        <div style="font-size:0.78rem; color:#71717a;">
                            <?= esc(date('d M Y', strtotime($ev['event_date']))) ?> · <?= esc($ev['venue']) ?>, <?= esc($ev['city']) ?>
                        </div>
                    </div>
                    <a href="<?= base_url('events/' . $ev['slug']) ?>" class="shadcn-btn shadcn-btn-outline shadcn-btn-sm">View</a>
                </div>

                <table class="shadcn-table" style="margin-bottom:12px;">
                    <thead>
                        <tr>
                            <th>Tier</th>
                            <th>Price</th>
                            <th>Quota / Sold</th>
                            <th>Max Order</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php if (empty($ev['ticket_categories'])): ?>
                            <tr><td colspan="4" style="color:#71717a;">Belum ada kategori tiket.</td></tr>
                        <?php else: ?>
                            <?php foreach ($ev['ticket_categories'] as $tc): ?>
                                <tr>
                                    <td><strong><?= esc($tc['ticket_name']) ?></strong></td>
                                    <td>Rp <?= number_format((float) $tc['price'], 0, ',', '.') ?></td>
                                    <td><?= esc((string) $tc['sold_qty']) ?> / <?= esc((string) $tc['quota']) ?> (res: <?= esc((string) $tc['reserved_qty']) ?>)</td>
                                    <td><?= esc((string) $tc['max_per_order']) ?></td>
                                </tr>
                            <?php endforeach; ?>
                        <?php endif; ?>
                    </tbody>
                </table>

                <form method="post" action="<?= base_url('admin/events/' . $ev['id'] . '/tickets') ?>" style="display:grid; grid-template-columns:1.4fr 1fr 0.7fr 0.7fr auto; gap:8px; align-items:center; padding-top:10px; border-top:1px solid #f4f4f5;">
                    <input type="text" name="ticket_name" class="shadcn-input" placeholder="Kategori baru (VIP)" required>
                    <input type="number" name="price" class="shadcn-input" placeholder="Harga" min="0" step="1000" required>
                    <input type="number" name="quota" class="shadcn-input" placeholder="Kuota" min="1" required>
                    <input type="number" name="max_per_order" class="shadcn-input" placeholder="Max" value="4" min="1" required>
                    <button type="submit" class="shadcn-btn shadcn-btn-primary shadcn-btn-sm">+ Tier</button>
                </form>
            </div>
        <?php endforeach; ?>
    </div>
</div>
<?= $this->endSection() ?>
