<?= $this->extend('layouts/main') ?>

<?= $this->section('content') ?>
<section class="sf-hero">
    <div class="sf-container sf-hero-grid">
        <div>
            <span class="sf-pill-tag">Midtrans Sandbox · QR Code E-Ticket · Role-Based Access</span>
            <h1>Temukan Pengalaman Konser, Tech Summit &amp; Event Terbaik.</h1>
            <p>
                Pesan tiket event favoritmu secara instan dalam hitungan detik, bayar aman lewat Midtrans (QRIS, Virtual Account, E-Wallet), dan masuk lokasi cukup dengan scan QR Code.
            </p>
            <form method="get" action="<?= base_url('/') ?>" class="sf-search-bar">
                <input type="text" name="q" value="<?= esc($activeSearch ?? '') ?>" placeholder="Cari nama event, kota, atau stadion/venue...">
                <?php if (! empty($activeCategoryId)): ?>
                    <input type="hidden" name="category" value="<?= esc((string) $activeCategoryId) ?>">
                <?php endif; ?>
                <button type="submit" class="sf-btn-primary">Cari Event</button>
            </form>
        </div>

        <div class="sf-hero-card">
            <div style="font-size:0.85rem; font-weight:700; margin-bottom:10px; color:#bfdbfe;">Alur Pemesanan TIKETIN</div>
            <div class="sf-hero-step">
                <span class="sf-step-num">1</span>
                <div><strong>Pilih Event &amp; Kategori Tiket</strong><div style="font-size:0.78rem; color:#cbd5e1;">Early Bird, Regular, hingga VIP Front Stage.</div></div>
            </div>
            <div class="sf-hero-step">
                <span class="sf-step-num">2</span>
                <div><strong>Bayar via Midtrans Gateway</strong><div style="font-size:0.78rem; color:#cbd5e1;">QRIS, Virtual Account, &amp; verifikasi SHA-512 webhook.</div></div>
            </div>
            <div class="sf-hero-step">
                <span class="sf-step-num">3</span>
                <div><strong>E-Ticket QR &amp; Gate Check-in</strong><div style="font-size:0.78rem; color:#cbd5e1;">Tiket otomatis terbit &amp; divalidasi Ticket Officer di venue.</div></div>
            </div>
        </div>
    </div>
</section>

<div class="sf-container">
    <div class="sf-filter-row">
        <a href="<?= base_url('/' . ($activeSearch ? '?q=' . urlencode($activeSearch) : '')) ?>"
           class="sf-cat-chip <?= empty($activeCategoryId) ? 'active' : '' ?>">Semua Kategori</a>
        <?php foreach ($categories as $cat): ?>
            <?php
            $params = ['category' => $cat['id']];
            if (! empty($activeSearch)) {
                $params['q'] = $activeSearch;
            }
            ?>
            <a href="<?= base_url('/?' . http_build_query($params)) ?>"
               class="sf-cat-chip <?= (int) $activeCategoryId === (int) $cat['id'] ? 'active' : '' ?>">
                <?= esc($cat['category_name']) ?>
            </a>
        <?php endforeach; ?>
    </div>

    <?php if (empty($events)): ?>
        <div class="shadcn-card" style="text-align:center; padding:40px 20px; margin-bottom:40px;">
            <h3 style="margin:0 0 8px;">Belum ada event yang sesuai pencarian</h3>
            <p style="margin:0 0 16px; color:#64748b;">Coba ubah kata kunci atau pilih kategori event lainnya.</p>
            <a href="<?= base_url('/') ?>" class="sf-btn-primary">Lihat Semua Event</a>
        </div>
    <?php else: ?>
        <div class="sf-events-grid">
            <?php foreach ($events as $event): ?>
                <?php
                $posterClass = 'sf-poster-' . preg_replace('/[^a-z]/', '', strtolower((string) ($event['poster'] ?? 'custom')));
                $avail       = (int) $event['available_tickets'];
                ?>
                <article class="sf-event-card">
                    <div class="sf-poster <?= esc($posterClass) ?>">
                        <span class="sf-poster-badge"><?= esc($event['category_name']) ?></span>
                        <div>
                            <div style="font-size:0.78rem; opacity:0.86; font-weight:600;"><?= esc(date('d M Y', strtotime($event['event_date']))) ?></div>
                            <div style="font-size:0.88rem; font-weight:700;"><?= esc($event['city']) ?></div>
                        </div>
                    </div>
                    <div class="sf-card-body">
                        <div class="sf-card-meta"><?= esc($event['venue']) ?> · <?= esc($avail) ?> tiket tersisa</div>
                        <h2 class="sf-card-title"><?= esc($event['event_name']) ?></h2>
                        <p style="font-size:0.84rem; color:#475569; margin:0 0 12px;">
                            <?= esc(mb_strimwidth($event['description'], 0, 95, '...')) ?>
                        </p>
                        <div class="sf-card-footer">
                            <div>
                                <div style="font-size:0.7rem; color:#64748b;">Mulai dari</div>
                                <div class="sf-price">Rp <?= number_format((float) $event['min_price'], 0, ',', '.') ?></div>
                            </div>
                            <a href="<?= base_url('events/' . $event['slug']) ?>" class="sf-btn-primary">Beli Tiket</a>
                        </div>
                    </div>
                </article>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>
</div>
<?= $this->endSection() ?>
