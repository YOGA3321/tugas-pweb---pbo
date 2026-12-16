import React, { useMemo, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Eye, EyeOff, Pencil, RotateCcw, ScanFace, Search, Trash2, UserCheck, UserPlus, Users, X } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import SearchableSelect, { type SearchableOption } from '@/Components/SearchableSelect';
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
    face_data?: {
        status: string;
        driver?: string;
        photo_url?: string | null;
        quality_score?: number | null;
        last_scanned_human?: string | null;
    } | null;
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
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
    const [previewFaceUser, setPreviewFaceUser] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [search, setSearch] = useState('');
    const [faceFilter, setFaceFilter] = useState<'all' | 'enrolled' | 'missing'>('all');

    const roleOptions: SearchableOption[] = useMemo(
        () => roles.map((r) => ({ value: r.id, label: r.name, keywords: r.slug })),
        [roles]
    );

    const departmentOptions: SearchableOption[] = useMemo(
        () => departments.map((d) => ({ value: d.id, label: d.name })),
        [departments]
    );

    const editDepartmentOptions: SearchableOption[] = useMemo(
        () => [{ value: '', label: '- Umum -', keywords: 'umum tanpa departemen' }, ...departmentOptions],
        [departmentOptions]
    );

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

    const stats = useMemo(() => {
        const active = users.filter((u) => u.status === 'active').length;
        const enrolled = users.filter((u) => u.face_data?.status === 'scanned').length;
        return {
            total: users.length,
            active,
            enrolled,
            missingFace: users.length - enrolled,
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            const hasFace = u.face_data?.status === 'scanned';
            if (faceFilter === 'enrolled' && !hasFace) return false;
            if (faceFilter === 'missing' && hasFace) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                const text = `${u.name} ${u.email} ${u.employee_code || ''} ${u.position || ''} ${u.role?.name || ''} ${u.department?.name || ''}`.toLowerCase();
                if (!text.includes(q)) return false;
            }
            return true;
        });
    }, [users, search, faceFilter]);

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
        <AppLayout
            title="Manajemen Karyawan & Biometrik"
            subtitle="Kelola akun karyawan, peran akses, status aktif, dan pendaftaran wajah AI"
            activePath="/admin/users"
        >
            <Head title="Karyawan" />

            {/* KPI Summary Strip */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Total Karyawan</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent"><Users size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.total}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Terdaftar di sistem</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Akun Aktif</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success"><UserCheck size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.active}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>{stats.total - stats.active} nonaktif</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Wajah Terdaftar</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success"><CheckCircle2 size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.enrolled}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Siap presensi 128D</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Belum Registrasi Wajah</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning"><ScanFace size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.missingFace}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Perlu enrollment HRD/Admin</div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* Form Tambah Karyawan */}
                <div className="col-12 col-xxl-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <UserPlus size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Tambah Karyawan Baru</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Kuota cuti tahunan otomatis dibuat untuk akun baru
                                </div>
                            </div>
                        </div>

                        <form onSubmit={createUser} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Nama Lengkap</label>
                                <input
                                    type="text"
                                    className={`form-control form-control-sm ${form.errors.name ? 'is-invalid' : ''}`}
                                    placeholder="Contoh: Raka Mahendra"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    required
                                />
                                {form.errors.name && <div className="invalid-feedback">{form.errors.name}</div>}
                            </div>
                            <div>
                                <label className="form-label small fw-semibold mb-1">Email Perusahaan</label>
                                <input
                                    type="email"
                                    className={`form-control form-control-sm ${form.errors.email ? 'is-invalid' : ''}`}
                                    placeholder="nama@presensiku.test"
                                    value={form.data.email}
                                    onChange={(e) => form.setData('email', e.target.value)}
                                    required
                                />
                                {form.errors.email && <div className="invalid-feedback">{form.errors.email}</div>}
                            </div>
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">NIP / NRP</label>
                                    <input
                                        type="text"
                                        className={`form-control form-control-sm tabular-nums ${form.errors.employee_code ? 'is-invalid' : ''}`}
                                        placeholder="EMP-005"
                                        value={form.data.employee_code}
                                        onChange={(e) => form.setData('employee_code', e.target.value)}
                                        required
                                    />
                                    {form.errors.employee_code && <div className="invalid-feedback">{form.errors.employee_code}</div>}
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Jabatan</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Frontend Engineer"
                                        value={form.data.position}
                                        onChange={(e) => form.setData('position', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="form-label small fw-semibold mb-1">No. HP (Opsional)</label>
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="0812..."
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                />
                            </div>
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Role Akses</label>
                                    <SearchableSelect
                                        options={roleOptions}
                                        value={form.data.role_id}
                                        onChange={(val) => form.setData('role_id', Number(val))}
                                        size="sm"
                                        placeholder="Pilih role..."
                                        searchPlaceholder="Cari role akses..."
                                        ariaLabel="Role Akses"
                                    />
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Departemen</label>
                                    <SearchableSelect
                                        options={departmentOptions}
                                        value={form.data.department_id}
                                        onChange={(val) => form.setData('department_id', Number(val))}
                                        size="sm"
                                        placeholder="Pilih departemen..."
                                        searchPlaceholder="Cari departemen..."
                                        ariaLabel="Departemen"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="form-label small fw-semibold mb-1">Kata Sandi Awal</label>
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
                                        className="btn pk-btn-ghost d-inline-flex align-items-center px-2"
                                        onClick={() => setShowInitPassword((v) => !v)}
                                        aria-label={showInitPassword ? 'Sembunyikan password' : 'Lihat password'}
                                    >
                                        {showInitPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                    </button>
                                </div>
                            </div>
                            <button type="submit" className="btn pk-btn-primary btn-sm py-2 mt-1" disabled={form.processing}>
                                {form.processing ? 'Menyimpan...' : '+ Simpan Pengguna Baru'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Daftar Akun Pengguna */}
                <div className="col-12 col-xxl-8">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                            <div>
                                <h2 className="h6 fw-bold mb-0">Daftar Akun Pengguna</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Menampilkan {filteredUsers.length} dari {users.length} karyawan
                                </div>
                            </div>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                                <div className="input-group input-group-sm" style={{ width: 210 }}>
                                    <span className="input-group-text"><Search size={13} /></span>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Cari nama, NIP, email..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                                <div className="d-flex gap-1">
                                    <button
                                        type="button"
                                        className={`pk-chip-btn ${faceFilter === 'all' ? 'active' : ''}`}
                                        onClick={() => setFaceFilter('all')}
                                    >
                                        Semua
                                    </button>
                                    <button
                                        type="button"
                                        className={`pk-chip-btn ${faceFilter === 'enrolled' ? 'active' : ''}`}
                                        onClick={() => setFaceFilter('enrolled')}
                                    >
                                        Terdaftar
                                    </button>
                                    <button
                                        type="button"
                                        className={`pk-chip-btn ${faceFilter === 'missing' ? 'active' : ''}`}
                                        onClick={() => setFaceFilter('missing')}
                                    >
                                        Belum Wajah
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="table-responsive">
                            <table className="table pk-table align-middle">
                                <thead>
                                    <tr>
                                        <th>Karyawan</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Biometrik Wajah</th>
                                        <th>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={5}>
                                                <div className="pk-empty-state py-4">
                                                    <div className="pk-empty-icon"><Users size={22} /></div>
                                                    <div className="small fw-semibold">Tidak ada karyawan yang cocok dengan pencarian.</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((u) => {
                                            const isSelf = u.id === currentUserId;
                                            return (
                                                <tr key={u.id}>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            {u.face_data?.photo_url ? (
                                                                <button
                                                                    type="button"
                                                                    className="p-0 border-0 bg-transparent rounded-circle overflow-hidden flex-shrink-0"
                                                                    style={{
                                                                        width: 38,
                                                                        height: 38,
                                                                        border: '1.5px solid var(--pk-border)',
                                                                        cursor: 'pointer',
                                                                    }}
                                                                    onClick={() => setPreviewFaceUser(u)}
                                                                    title={`Lihat foto wajah terdaftar ${u.name}`}
                                                                    aria-label={`Lihat foto wajah ${u.name}`}
                                                                >
                                                                    <img
                                                                        src={u.face_data.photo_url}
                                                                        alt={`Wajah ${u.name}`}
                                                                        className="w-100 h-100"
                                                                        style={{ objectFit: 'cover' }}
                                                                    />
                                                                </button>
                                                            ) : (
                                                                <div className="pk-avatar flex-shrink-0" style={{ width: 38, height: 38 }}>
                                                                    {getInitials(u.name)}
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div className="fw-semibold d-flex align-items-center gap-1 flex-wrap">
                                                                    <span>{u.name}</span>
                                                                    {isSelf && <span className="pk-badge-soft pk-badge-accent">Anda</span>}
                                                                </div>
                                                                <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                                    <span className="tabular-nums">{u.employee_code}</span> · {u.email}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <SearchableSelect
                                                            options={roleOptions}
                                                            value={u.role_id}
                                                            onChange={(val) => updateRole(u, Number(val), u.status)}
                                                            size="sm"
                                                            style={{ minWidth: 150 }}
                                                            searchPlaceholder="Cari role..."
                                                            ariaLabel={`Ubah role ${u.name}`}
                                                        />
                                                    </td>
                                                    <td>
                                                        <select
                                                            className="form-select form-select-sm"
                                                            style={{ minWidth: 90 }}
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
                                                                {u.face_data.photo_url && (
                                                                    <button
                                                                        type="button"
                                                                        className="btn pk-btn-ghost btn-sm py-1 px-2 d-inline-flex align-items-center gap-1"
                                                                        style={{ fontSize: '0.74rem' }}
                                                                        onClick={() => setPreviewFaceUser(u)}
                                                                        title={`Bandingkan foto wajah ${u.name}`}
                                                                    >
                                                                        <Eye size={12} /> Foto
                                                                    </button>
                                                                )}
                                                                <Link
                                                                    href={`/face?user_id=${u.id}`}
                                                                    className="btn pk-btn-ghost btn-sm py-1 px-2"
                                                                    style={{ fontSize: '0.74rem' }}
                                                                >
                                                                    Perbarui
                                                                </Link>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-danger btn-sm py-1 px-2 d-inline-flex align-items-center gap-1"
                                                                    style={{ fontSize: '0.74rem' }}
                                                                    onClick={() => router.post(`/admin/users/${u.id}/reset-face`)}
                                                                >
                                                                    <RotateCcw size={12} /> Reset
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="d-flex flex-wrap align-items-center gap-1">
                                                                <span className="pk-badge-soft pk-badge-neutral">Belum</span>
                                                                <Link
                                                                    href={`/face?user_id=${u.id}`}
                                                                    className="btn pk-btn-primary btn-sm py-1 px-2 d-inline-flex align-items-center gap-1"
                                                                    style={{ fontSize: '0.74rem' }}
                                                                >
                                                                    <ScanFace size={12} /> Daftarkan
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
                                        })
                                    )}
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
                                <div className="d-flex align-items-center gap-2">
                                    {editingUser.face_data?.photo_url ? (
                                        <img
                                            src={editingUser.face_data.photo_url}
                                            alt={editingUser.name}
                                            className="rounded-circle border"
                                            style={{ width: 38, height: 38, objectFit: 'cover' }}
                                        />
                                    ) : (
                                        <div className="pk-avatar" style={{ width: 38, height: 38 }}>
                                            {getInitials(editingUser.name)}
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="h6 fw-bold mb-0">Edit Profil: {editingUser.name}</h3>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                            {editingUser.face_data?.photo_url ? 'Foto wajah tersimpan tersedia sebagai pembanding' : 'Belum ada foto wajah tersimpan'}
                                        </div>
                                    </div>
                                </div>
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
                                    <SearchableSelect
                                        options={roleOptions}
                                        value={editForm.data.role_id}
                                        onChange={(val) => editForm.setData('role_id', Number(val))}
                                        size="sm"
                                        searchPlaceholder="Cari role..."
                                        ariaLabel="Edit Role"
                                    />
                                </div>
                                <div className="col-12 col-sm-4">
                                    <label className="form-label small fw-semibold mb-1">Departemen</label>
                                    <SearchableSelect
                                        options={editDepartmentOptions}
                                        value={editForm.data.department_id}
                                        onChange={(val) => editForm.setData('department_id', val ? Number(val) : '')}
                                        size="sm"
                                        searchPlaceholder="Cari departemen..."
                                        ariaLabel="Edit Departemen"
                                    />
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

            {/* Modal Pratinjau Foto Wajah Pembanding */}
            {previewFaceUser && previewFaceUser.face_data?.photo_url && (
                <div
                    className="modal d-block"
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.65)', zIndex: 1060 }}
                    onClick={() => setPreviewFaceUser(null)}
                >
                    <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content pk-card border-0 p-3 p-md-4">
                            <div className="d-flex justify-content-between align-items-start gap-2 pb-2 mb-3 border-bottom">
                                <div>
                                    <h3 className="h6 fw-bold mb-0">Foto Wajah Terdaftar</h3>
                                    <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                        {previewFaceUser.name} · {previewFaceUser.employee_code}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => setPreviewFaceUser(null)}
                                >
                                    <X size={15} />
                                </button>
                            </div>
                            <div
                                className="rounded-3 overflow-hidden mb-3"
                                style={{ background: '#0b1220', aspectRatio: '4 / 3', border: '1px solid var(--pk-border)' }}
                            >
                                <img
                                    src={previewFaceUser.face_data.photo_url}
                                    alt={`Foto Wajah ${previewFaceUser.name}`}
                                    className="w-100 h-100"
                                    style={{ objectFit: 'cover' }}
                                />
                            </div>
                            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                <span>
                                    Skor kualitas:{' '}
                                    <strong className="text-body tabular-nums">
                                        {previewFaceUser.face_data.quality_score ? `${previewFaceUser.face_data.quality_score}%` : '-'}
                                    </strong>
                                </span>
                                <span>
                                    Scan:{' '}
                                    <strong className="text-body tabular-nums">
                                        {previewFaceUser.face_data.last_scanned_human || '-'}
                                    </strong>
                                </span>
                            </div>
                            <div className="d-flex justify-content-end gap-2">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary btn-sm"
                                    onClick={() => setPreviewFaceUser(null)}
                                >
                                    Tutup
                                </button>
                                <Link
                                    href={`/face?user_id=${previewFaceUser.id}`}
                                    className="btn pk-btn-primary btn-sm px-3 d-inline-flex align-items-center gap-1"
                                >
                                    <ScanFace size={14} /> Perbarui Wajah
                                </Link>
                            </div>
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
