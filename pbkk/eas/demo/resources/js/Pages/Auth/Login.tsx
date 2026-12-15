import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

const DEMO_ACCOUNTS = [
    { role: 'Super Admin', name: 'Ageng Prayogo (5025241225)', email: 'admin@presensiku.test', desc: 'Role dinamis, lokasi OSM, user & audit' },
    { role: 'HRD Manager', name: 'Farrel Prastita R. (5025241219)', email: 'hrd@presensiku.test', desc: 'Dashboard rekap, jadwal shift, approval cuti' },
    { role: 'Supervisor', name: 'Nadia Kartika', email: 'supervisor@presensiku.test', desc: 'Pantau divisi & review cuti' },
    { role: 'Karyawan', name: 'Bima Pratama', email: 'staff@presensiku.test', desc: 'Presensi harian Face AI + GPS + Cuti' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const fillDemo = (email: string) => {
        setData((prev) => ({ ...prev, email, password: 'presensi123' }));
    };

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-3 p-md-4" style={{ background: 'var(--pk-bg)' }}>
            <Head title="Masuk" />
            <div className="container" style={{ maxWidth: 960 }}>
                <div className="row g-4 align-items-stretch">
                    <div className="col-12 col-lg-6">
                        <div className="pk-card p-4 p-md-5 h-100 d-flex flex-column justify-content-center">
                            <div className="d-flex align-items-center gap-2 mb-3">
                                <span
                                    className="d-inline-flex align-items-center justify-content-center fw-bold text-white"
                                    style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--pk-accent)' }}
                                >
                                    PK
                                </span>
                                <div>
                                    <div className="fw-bold fs-5 lh-1">PresensiKu</div>
                                    <small style={{ color: 'var(--pk-muted)' }}>Sistem Presensi Face AI &amp; OpenStreetMap</small>
                                </div>
                            </div>

                            <h1 className="h4 fw-bold mb-1">Masuk ke Akun Anda</h1>
                            <p className="mb-4" style={{ fontSize: '0.86rem', color: 'var(--pk-muted)' }}>
                                Multi-User HRD &amp; Karyawan · Domain Target <code>presensi.lopyta.com</code>
                            </p>

                            <form onSubmit={submit}>
                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Email Perusahaan</label>
                                    <input
                                        type="email"
                                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="nama@presensiku.test"
                                        required
                                    />
                                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                                </div>

                                <div className="mb-3">
                                    <label className="form-label small fw-semibold">Kata Sandi</label>
                                    <input
                                        type="password"
                                        className="form-control"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>

                                <div className="form-check mb-4">
                                    <input
                                        id="rememberMe"
                                        type="checkbox"
                                        className="form-check-input"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                    />
                                    <label htmlFor="rememberMe" className="form-check-label small" style={{ color: 'var(--pk-muted)' }}>
                                        Ingat sesi di perangkat ini
                                    </label>
                                </div>

                                <button type="submit" className="btn pk-btn-primary w-100 py-2" disabled={processing}>
                                    {processing ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
                                </button>
                            </form>
                        </div>
                    </div>

                    <div className="col-12 col-lg-6">
                        <div className="pk-card p-4 h-100">
                            <div className="d-flex align-items-center gap-2 mb-2">
                                <ShieldCheck size={18} style={{ color: 'var(--pk-accent)' }} />
                                <h2 className="h6 fw-bold mb-0">Akun Demo Pengujian (4 Peran)</h2>
                            </div>
                            <p className="mb-3" style={{ fontSize: '0.82rem', color: 'var(--pk-muted)' }}>
                                Klik salah satu kartu di bawah untuk mengisi form login otomatis (password: <code>presensi123</code>).
                            </p>

                            <div className="d-flex flex-column gap-2">
                                {DEMO_ACCOUNTS.map((acc) => (
                                    <button
                                        key={acc.email}
                                        type="button"
                                        onClick={() => fillDemo(acc.email)}
                                        className="btn text-start p-3 rounded-3 border"
                                        style={{ background: 'var(--pk-surface-subtle)', borderColor: 'var(--pk-border)' }}
                                    >
                                        <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                                            <span className="fw-bold small" style={{ color: 'var(--pk-text)' }}>{acc.name}</span>
                                            <span className="pk-badge-soft pk-badge-accent">{acc.role}</span>
                                        </div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--pk-accent-ink)' }}>{acc.email}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>{acc.desc}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
