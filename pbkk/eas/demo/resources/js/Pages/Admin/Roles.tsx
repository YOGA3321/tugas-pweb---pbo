import React from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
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
        <AppLayout title="Manajemen Role Dinamis (RBAC)" activePath="/admin/roles">
            <Head title="Manajemen Role" />

            <div className="row g-4">
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-1">Buat Role Baru</h2>
                        <p className="mb-3" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Tambahkan peran baru beserta hak akses modulnya secara dinamis.
                        </p>

                        <form onSubmit={createRole} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold">Nama Role</label>
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Contoh: Kepala Cabang"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="form-label small fw-semibold">Deskripsi</label>
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="form-label small fw-semibold">Izin Modul</label>
                                <div className="d-flex flex-column gap-1">
                                    {permKeys.map((k) => (
                                        <label key={k} className="form-check small d-flex align-items-start gap-2">
                                            <input
                                                type="checkbox"
                                                className="form-check-input mt-1"
                                                checked={form.data.permissions.includes(k)}
                                                onChange={() => toggleFormPerm(k)}
                                            />
                                            <span>{availablePermissions[k]}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <button type="submit" className="btn pk-btn-primary btn-sm py-2" disabled={form.processing}>
                                Simpan Role Baru
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-xl-8 d-flex flex-column gap-3">
                    {roles.map((r) => (
                        <div key={r.id} className="pk-card p-3 p-md-4">
                            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                                <div>
                                    <div className="d-flex align-items-center gap-2">
                                        <h3 className="h6 fw-bold mb-0">{r.name}</h3>
                                        <span className="pk-badge-soft pk-badge-neutral">{r.slug}</span>
                                        <span className="pk-badge-soft pk-badge-accent">{r.users_count ?? 0} user</span>
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--pk-muted)' }}>{r.description}</div>
                                </div>
                                {!r.is_system && (r.users_count ?? 0) === 0 && (
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={() => router.delete(`/admin/roles/${r.id}`)}
                                    >
                                        <Trash2 size={14} /> Hapus
                                    </button>
                                )}
                            </div>

                            <div className="row g-2">
                                {permKeys.map((k) => {
                                    const active = r.slug === 'super-admin' || r.permissions.includes(k);
                                    return (
                                        <div key={k} className="col-12 col-md-6">
                                            <label className="form-check small d-flex align-items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    checked={active}
                                                    disabled={r.slug === 'super-admin'}
                                                    onChange={() => toggleRolePerm(r, k)}
                                                />
                                                <span>{availablePermissions[k]}</span>
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
