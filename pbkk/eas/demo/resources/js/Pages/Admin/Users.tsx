import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Eye, EyeOff, Pencil, Trash2, X } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { Department, Role, SharedPageProps } from '@/types';

interface UserRow {
    id: number;
    name: string;
    email: string;
    employee_code?: string;
    phone?: string | null;
    position?: string;
    status: string;
    role_id: number;
    department_id: number | null;
    role?: Role;
    department?: Department;
    face_data?: { status: string } | null;
}

export default function AdminUsers({
    users,
    roles,
    departments,
}: {
    users: UserRow[];
    roles: Role[];
    departments: Department[];
}) {
    const { auth } = usePage<SharedPageProps>().props;
    const currentUserId = auth.user?.id;

    const [showInitPassword, setShowInitPassword] = useState(false);
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [editingUser, setEditingUser] = useState<UserRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState(false);

    const form = useForm({
        name: '',
        email: '',
        employee_code: '',
        phone: '',
        password: 'presensi123',
        role_id: roles.find((r) => r.slug === 'employee')?.id || roles[0]?.id || '',
        department_id: departments[0]?.id || '',
        position: '',
    });

    const editForm = useForm({
        name: '',
        email: '',
        employee_code: '',
        phone: '',
        position: '',
        role_id: '' as string | number,
        department_id: '' as string | number,
        status: 'active',
        password: '',
    });

    const createUser = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/users', { onSuccess: () => form.reset('name', 'email', 'employee_code', 'phone', 'position') });
    };

    const openEditModal = (u: UserRow) => {
        setShowEditPassword(false);
        setEditingUser(u);
        editForm.setData({
            name: u.name,
            email: u.email,
            employee_code: u.employee_code || '',
            phone: u.phone || '',
            position: u.position || '',
            role_id: u.role_id,
            department_id: u.department_id || '',
            status: u.status,
            password: '',
        });
        editForm.clearErrors();
    };

    const submitEditUser = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        editForm.post(`/admin/users/${editingUser.id}`, {
            onSuccess: () => {
                setEditingUser(null);
                editForm.setData('password', '');
            },
        });
    };

    const updateRole = (u: UserRow, roleId: number, status: string) => {
        router.post(`/admin/users/${u.id}`, {
            role_id: roleId,
            department_id: u.department_id,
            status,
            position: u.position || '',
        });
    };

    const confirmDeleteUser = () => {
        if (!deleteTarget || deleteTarget.id === currentUserId) return;
        setDeleting(true);

        router.delete(`/admin/users/${deleteTarget.id}`, {
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout title="Manajemen Karyawan & Wajah" activePath="/admin/users">
            <Head title="Karyawan" />

            <div className="row g-4">
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Tambah Karyawan Baru</h2>
                        <form onSubmit={createUser} className="d-flex flex-column gap-2">
                            <input type="text" className="form-control form-control-sm" placeholder="Nama Lengkap" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                            <input type="email" className="form-control form-control-sm" placeholder="Email" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} required />
                            <input type="text" className="form-control form-control-sm" placeholder="NIP / NRP" value={form.data.employee_code} onChange={(e) => form.setData('employee_code', e.target.value)} required />
                            <input type="text" className="form-control form-control-sm" placeholder="No. HP (Opsional)" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                            <input type="text" className="form-control form-control-sm" placeholder="Jabatan" value={form.data.position} onChange={(e) => form.setData('position', e.target.value)} />
                            <div className="row g-2">
                                <div className="col-6">
                                    <select className="form-select form-select-sm" value={form.data.role_id} onChange={(e) => form.setData('role_id', Number(e.target.value))}>
                                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-6">
                                    <select className="form-select form-select-sm" value={form.data.department_id} onChange={(e) => form.setData('department_id', Number(e.target.value))}>
                                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="input-group input-group-sm">
                                <input
                                    type={showInitPassword ? 'text' : 'password'}
                                    className="form-control form-control-sm"
                                    placeholder="Password Awal"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary d-inline-flex align-items-center"
                                    onClick={() => setShowInitPassword((v) => !v)}
                                    aria-label={showInitPassword ? 'Sembunyikan password' : 'Lihat password'}
                                >
                                    {showInitPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                            </div>
                            <button type="submit" className="btn pk-btn-primary btn-sm py-2 mt-1" disabled={form.processing}>Simpan Pengguna</button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-xl-8">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Daftar Akun Pengguna ({users.length})</h2>
                        <div className="table-responsive">
                            <table className="table align-middle mb-0" style={{ fontSize: '0.84rem' }}>
                                <thead>
                                    <tr>
                                        <th>Karyawan</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Wajah AI</th>
                                        <th>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => {
                                        const isSelf = u.id === currentUserId;
                                        return (
                                            <tr key={u.id}>
                                                <td>
                                                    <div className="fw-semibold d-flex align-items-center gap-1 flex-wrap">
                                                        <span>{u.name}</span>
                                                        {isSelf && <span className="pk-badge-soft pk-badge-accent">Anda</span>}
                                                    </div>
                                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                                        {u.employee_code} · {u.email}
                                                    </div>
                                                </td>
                                                <td>
                                                    <select
                                                        className="form-select form-select-sm"
                                                        style={{ minWidth: 155 }}
                                                        value={u.role_id}
                                                        onChange={(e) => updateRole(u, Number(e.target.value), u.status)}
                                                    >
                                                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                                    </select>
                                                </td>
                                                <td>
                                                    <select
                                                        className="form-select form-select-sm"
                                                        style={{ minWidth: 94 }}
                                                        value={u.status}
                                                        disabled={isSelf}
                                                        onChange={(e) => updateRole(u, u.role_id, e.target.value)}
                                                    >
                                                        <option value="active">Active</option>
                                                        <option value="inactive">Inactive</option>
                                                    </select>
                                                </td>
                                                <td>
                                                    {u.face_data?.status === 'scanned' ? (
                                                        <div className="d-flex flex-wrap align-items-center gap-1">
                                                            <span className="pk-badge-soft pk-badge-success">Terdaftar</span>
                                                            <Link
                                                                href={`/face?user_id=${u.id}`}
                                                                className="btn btn-outline-primary btn-sm py-0 px-2"
                                                            >
                                                                Perbarui
                                                            </Link>
                                                            <button
                                                                type="button"
                                                                className="btn btn-outline-danger btn-sm py-0 px-2"
                                                                onClick={() => router.post(`/admin/users/${u.id}/reset-face`)}
                                                            >
                                                                Reset
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="d-flex flex-wrap align-items-center gap-1">
                                                            <span className="pk-badge-soft pk-badge-neutral">Belum</span>
                                                            <Link
                                                                href={`/face?user_id=${u.id}`}
                                                                className="btn btn-outline-primary btn-sm py-0 px-2"
                                                            >
                                                                Daftarkan
                                                            </Link>
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="d-flex align-items-center gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-secondary btn-sm py-1 px-2 d-inline-flex align-items-center gap-1"
                                                            onClick={() => openEditModal(u)}
                                                            title={`Edit profil ${u.name}`}
                                                        >
                                                            <Pencil size={13} /> Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-danger btn-sm py-1 px-2 d-inline-flex align-items-center"
                                                            disabled={isSelf}
                                                            onClick={() => setDeleteTarget(u)}
                                                            title={isSelf ? 'Akun sendiri tidak dapat dihapus' : `Hapus akun ${u.name}`}
                                                            aria-label={isSelf ? 'Akun sendiri tidak dapat dihapus' : `Hapus ${u.name}`}
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Edit Profil Karyawan (termasuk diri sendiri) */}
            {editingUser && (
                <div
                    className="modal d-block"
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.55)', zIndex: 1055 }}
                    onClick={() => !editForm.processing && setEditingUser(null)}
                >
                    <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content pk-card border-0 p-3 p-md-4">
                            <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
                                <h3 className="h6 fw-bold mb-0">Edit Profil: {editingUser.name}</h3>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => setEditingUser(null)}
                                    disabled={editForm.processing}
                                >
                                    <X size={15} />
                                </button>
                            </div>

                            <form onSubmit={submitEditUser} className="row g-2">
                                <div className="col-12 col-sm-6">
                                    <label className="form-label small fw-semibold mb-1">Nama Lengkap</label>
                                    <input
                                        type="text"
                                        className={`form-control form-control-sm ${editForm.errors.name ? 'is-invalid' : ''}`}
                                        value={editForm.data.name}
                                        onChange={(e) => editForm.setData('name', e.target.value)}
                                        required
                                    />
                                    {editForm.errors.name && <div className="invalid-feedback">{editForm.errors.name}</div>}
                                </div>
                                <div className="col-12 col-sm-6">
                                    <label className="form-label small fw-semibold mb-1">NIP / NRP</label>
                                    <input
                                        type="text"
                                        className={`form-control form-control-sm ${editForm.errors.employee_code ? 'is-invalid' : ''}`}
                                        value={editForm.data.employee_code}
                                        onChange={(e) => editForm.setData('employee_code', e.target.value)}
                                        required
                                    />
                                    {editForm.errors.employee_code && <div className="invalid-feedback">{editForm.errors.employee_code}</div>}
                                </div>
                                <div className="col-12 col-sm-6">
                                    <label className="form-label small fw-semibold mb-1">Email</label>
                                    <input
                                        type="email"
                                        className={`form-control form-control-sm ${editForm.errors.email ? 'is-invalid' : ''}`}
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        required
                                    />
                                    {editForm.errors.email && <div className="invalid-feedback">{editForm.errors.email}</div>}
                                </div>
                                <div className="col-12 col-sm-6">
                                    <label className="form-label small fw-semibold mb-1">No. HP / Telepon</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        value={editForm.data.phone}
                                        onChange={(e) => editForm.setData('phone', e.target.value)}
                                    />
                                </div>
                                <div className="col-12">
                                    <label className="form-label small fw-semibold mb-1">Jabatan</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        value={editForm.data.position}
                                        onChange={(e) => editForm.setData('position', e.target.value)}
                                    />
                                </div>
                                <div className="col-12 col-sm-4">
                                    <label className="form-label small fw-semibold mb-1">Role</label>
                                    <select
                                        className="form-select form-select-sm"
                                        value={editForm.data.role_id}
                                        onChange={(e) => editForm.setData('role_id', Number(e.target.value))}
                                    >
                                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-12 col-sm-4">
                                    <label className="form-label small fw-semibold mb-1">Departemen</label>
                                    <select
                                        className="form-select form-select-sm"
                                        value={editForm.data.department_id}
                                        onChange={(e) => editForm.setData('department_id', e.target.value ? Number(e.target.value) : '')}
                                    >
                                        <option value="">- Umum -</option>
                                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-12 col-sm-4">
                                    <label className="form-label small fw-semibold mb-1">Status</label>
                                    <select
                                        className="form-select form-select-sm"
                                        value={editForm.data.status}
                                        disabled={editingUser.id === currentUserId}
                                        onChange={(e) => editForm.setData('status', e.target.value)}
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>
                                <div className="col-12 mt-2">
                                    <label className="form-label small fw-semibold mb-1">Password Baru (Opsional)</label>
                                    <div className="input-group input-group-sm">
                                        <input
                                            type={showEditPassword ? 'text' : 'password'}
                                            className={`form-control form-control-sm ${editForm.errors.password ? 'is-invalid' : ''}`}
                                            value={editForm.data.password}
                                            onChange={(e) => editForm.setData('password', e.target.value)}
                                            placeholder="Kosongkan jika tidak diubah"
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary d-inline-flex align-items-center"
                                            onClick={() => setShowEditPassword((v) => !v)}
                                            aria-label={showEditPassword ? 'Sembunyikan password' : 'Lihat password'}
                                        >
                                            {showEditPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                    {editForm.errors.password && <div className="invalid-feedback d-block">{editForm.errors.password}</div>}
                                </div>

                                <div className="col-12 d-flex justify-content-end gap-2 mt-3 pt-3 border-top">
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary btn-sm"
                                        onClick={() => setEditingUser(null)}
                                        disabled={editForm.processing}
                                    >
                                        Batal
                                    </button>
                                    <button type="submit" className="btn pk-btn-primary btn-sm px-3" disabled={editForm.processing}>
                                        {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Hapus Pengguna */}
            {deleteTarget && (
                <div
                    className="modal d-block"
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.55)', zIndex: 1055 }}
                    onClick={() => !deleting && setDeleteTarget(null)}
                >
                    <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content pk-card border-0 p-3 p-md-4">
                            <h3 className="h6 fw-bold mb-2">Hapus Akun Pengguna?</h3>
                            <p className="mb-3" style={{ fontSize: '0.86rem', color: 'var(--pk-muted)' }}>
                                Akun <strong>{deleteTarget.name}</strong> ({deleteTarget.email}) beserta riwayat presensi dan data wajahnya akan dihapus permanen.
                            </p>
                            <div className="d-flex justify-content-end gap-2">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary btn-sm"
                                    onClick={() => setDeleteTarget(null)}
                                    disabled={deleting}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm px-3"
                                    onClick={confirmDeleteUser}
                                    disabled={deleting}
                                >
                                    {deleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
