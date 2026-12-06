<?= $this->extend('layouts/admin') ?>

<?= $this->section('content') ?>
<div class="shadcn-page-header">
    <div>
        <h1 class="shadcn-h1">Users &amp; Role Access</h1>
        <p class="shadcn-desc">Manajemen peran pengguna (Super Admin, Event Organizer, Ticket Officer, Customer).</p>
    </div>
</div>

<div class="shadcn-card">
    <div class="shadcn-table-wrap">
        <table class="shadcn-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Update</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($users as $u): ?>
                    <tr>
                        <td class="mono">#<?= esc((string) $u['id']) ?></td>
                        <td><strong><?= esc($u['name']) ?></strong></td>
                        <td><?= esc($u['email']) ?></td>
                        <td><span class="shadcn-badge badge-neutral"><?= esc($u['role_name']) ?></span></td>
                        <td>
                            <span class="shadcn-badge <?= $u['status'] === 'Active' ? 'badge-active' : 'badge-danger' ?>">
                                <?= esc($u['status']) ?>
                            </span>
                        </td>
                        <td>
                            <form method="post" action="<?= base_url('admin/users/' . $u['id'] . '/role') ?>" style="display:flex; gap:6px; align-items:center;">
                                <select name="role_id" class="shadcn-select" style="width:140px; padding:4px 8px;">
                                    <?php foreach ($roles as $r): ?>
                                        <option value="<?= esc((string) $r['id']) ?>" <?= (int) $r['id'] === (int) $u['role_id'] ? 'selected' : '' ?>>
                                            <?= esc($r['role_name']) ?>
                                        </option>
                                    <?php endforeach; ?>
                                </select>
                                <select name="status" class="shadcn-select" style="width:110px; padding:4px 8px;">
                                    <?php foreach (['Active', 'Inactive', 'Suspended'] as $st): ?>
                                        <option value="<?= $st ?>" <?= $st === $u['status'] ? 'selected' : '' ?>><?= $st ?></option>
                                    <?php endforeach; ?>
                                </select>
                                <button type="submit" class="shadcn-btn shadcn-btn-primary shadcn-btn-sm">Save</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>
<?= $this->endSection() ?>
