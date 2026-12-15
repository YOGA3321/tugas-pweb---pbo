import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { Department, Role } from '@/types';

interface UserRow {
    id: number;
    name: string;
    email: string;
    employee_code?: string;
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
    const [showInitPassword, setShowInitPassword] = useState(false);
    const form = useForm({
        name: '',
        email: '',
        employee_code: '',
        password: 'presensi123',
        role_id: roles.find((r) => r.slug === 'employee')?.id || roles[0]?.id || '',
        department_id: departments[0]?.id || '',
        position: '',
    });

    const createUser = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/users', { onSuccess: () => form.reset('name', 'email', 'employee_code', 'position') });
    };

    const updateRole = (u: UserRow, roleId: number, status: string) => {
        router.post(`/admin/users/${u.id}`, {
            role_id: roleId,
            department_id: u.department_id,
            status,
            position: u.position || '',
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
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((u) => (
                                        <tr key={u.id}>
                                            <td>
                                                <div className="fw-semibold">{u.name}</div>
                                                <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                                    {u.employee_code} · {u.email}
                                                </div>
                                            </td>
                                            <td>
                                                <select
                                                    className="form-select form-select-sm"
                                                    style={{ minWidth: 165 }}
                                                    value={u.role_id}
                                                    onChange={(e) => updateRole(u, Number(e.target.value), u.status)}
                                                >
                                                    {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                                </select>
                                            </td>
                                            <td>
                                                <select
                                                    className="form-select form-select-sm"
                                                    style={{ minWidth: 96 }}
                                                    value={u.status}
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
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
