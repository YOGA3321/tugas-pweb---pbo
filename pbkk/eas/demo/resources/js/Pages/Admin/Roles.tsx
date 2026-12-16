import React from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Lock, Plus, Shield, Trash2, Users } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { Role, SharedPageProps } from '@/types';

export default function AdminRoles({ roles }: { roles: Role[] }) {
    const { availablePermissions } = usePage<SharedPageProps>().props;
    const permKeys = Object.keys(availablePermissions);

    const form = useForm({
        name: '',
        description: '',
        permissions: ['attendance.own', 'leaves.own'] as string[],
    });

    const toggleFormPerm = (key: string) => {
        const current = form.data.permissions;
        form.setData(
            'permissions',
            current.includes(key) ? current.filter((p) => p !== key) : [...current, key]
        );
    };

    const createRole = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/roles', {
            onSuccess: () => form.reset('name', 'description'),
        });
    };

    const toggleRolePerm = (role: Role, permKey: string) => {
        const next = role.permissions.includes(permKey)
            ? role.permissions.filter((p) => p !== permKey)
            : [...role.permissions, permKey];

        router.put(`/admin/roles/${role.id}`, {
            name: role.name,
            description: role.description || '',
            permissions: next.length > 0 ? next : ['attendance.own'],
        });
    };

    return (
        <AppLayout
            title="Manajemen Role Dinamis (RBAC)"
            subtitle="Konfigurasi peran pengguna dan matriks hak akses modul secara granular"
            activePath="/admin/roles"
        >
            <Head title="Manajemen Role" />

            <div className="row g-4">
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <Plus size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Buat Role Baru</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Tambahkan peran kustom beserta hak akses modulnya
                                </div>
                            </div>
                        </div>

                        <form onSubmit={createRole} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Nama Role</label>
                                <input
                                    type="text"
                                    className={`form-control form-control-sm ${form.errors.name ? 'is-invalid' : ''}`}
                                    placeholder="Contoh: Kepala Cabang"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    required
                                />
                                {form.errors.name && <div className="invalid-feedback">{form.errors.name}</div>}
                            </div>
                            <div>
                                <label className="form-label small fw-semibold mb-1">Deskripsi Singkat</label>
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Ringkasan tanggung jawab role..."
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                />
                            </div>
                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <label className="form-label small fw-semibold mb-0">Izin Modul</label>
                                    <span className="pk-badge-soft pk-badge-accent tabular-nums">
                                        {form.data.permissions.length}/{permKeys.length} dipilih
                                    </span>
                                </div>
                                <div className="d-flex flex-column gap-2">
                                    {permKeys.map((k) => {
                                        const checked = form.data.permissions.includes(k);
                                        return (
                                            <label
                                                key={k}
                                                className={`pk-perm-tile ${checked ? 'is-checked' : ''}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="form-check-input mt-0 flex-shrink-0"
                                                    checked={checked}
                                                    onChange={() => toggleFormPerm(k)}
                                                />
                                                <span style={{ lineHeight: 1.35 }}>{availablePermissions[k]}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                                {form.errors.permissions && (
                                    <div className="invalid-feedback d-block mt-1">{form.errors.permissions}</div>
                                )}
                            </div>
                            <button type="submit" className="btn pk-btn-primary btn-sm py-2" disabled={form.processing}>
                                {form.processing ? 'Menyimpan...' : 'Simpan Role Baru'}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-xl-8 d-flex flex-column gap-3">
                    {roles.map((r) => {
                        const isSuper = r.slug === 'super-admin';
                        const activeCount = isSuper ? permKeys.length : r.permissions.length;
                        return (
                            <div key={r.id} className="pk-card p-3 p-md-4">
                                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3 pb-3" style={{ borderBottom: '1px solid var(--pk-border)' }}>
                                    <div className="d-flex align-items-start gap-3">
                                        <div className={`pk-icon-box ${isSuper ? 'pk-icon-accent' : 'pk-icon-neutral'}`}>
                                            {isSuper ? <Lock size={17} /> : <Shield size={17} />}
                                        </div>
                                        <div>
                                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                                <h3 className="h6 fw-bold mb-0">{r.name}</h3>
                                                <span className="pk-badge-soft pk-badge-neutral">{r.slug}</span>
                                                <span className="pk-badge-soft pk-badge-accent tabular-nums">
                                                    <Users size={11} /> {r.users_count ?? 0} user
                                                </span>
                                                <span className="pk-badge-soft pk-badge-success tabular-nums">
                                                    {activeCount}/{permKeys.length} izin
                                                </span>
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--pk-muted)' }}>
                                                {r.description || 'Tidak ada deskripsi role.'}
                                            </div>
                                        </div>
                                    </div>

                                    {!r.is_system && (r.users_count ?? 0) === 0 && (
                                        <button
                                            type="button"
                                            className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                            onClick={() => router.delete(`/admin/roles/${r.id}`)}
                                        >
                                            <Trash2 size={13} /> Hapus
                                        </button>
                                    )}
                                </div>

                                <div className="row g-2">
                                    {permKeys.map((k) => {
                                        const active = isSuper || r.permissions.includes(k);
                                        return (
                                            <div key={k} className="col-12 col-md-6">
                                                <label
                                                    className={`pk-perm-tile h-100 ${active ? 'is-checked' : ''}`}
                                                    style={{ opacity: isSuper ? 0.85 : 1, cursor: isSuper ? 'default' : 'pointer' }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        className="form-check-input mt-0 flex-shrink-0"
                                                        checked={active}
                                                        disabled={isSuper}
                                                        onChange={() => toggleRolePerm(r, k)}
                                                    />
                                                    <div>
                                                        <div className="fw-medium" style={{ lineHeight: 1.3 }}>
                                                            {availablePermissions[k]}
                                                        </div>
                                                        <div style={{ fontSize: '0.69rem', color: 'var(--pk-muted)' }}>{k}</div>
                                                    </div>
                                                </label>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}
