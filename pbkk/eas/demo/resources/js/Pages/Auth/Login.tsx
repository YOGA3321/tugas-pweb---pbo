import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Eye, EyeOff } from 'lucide-react';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-3 p-md-4" style={{ background: 'var(--pk-bg)' }}>
            <Head title="Masuk" />
            <div className="container" style={{ maxWidth: 460 }}>
                <div className="pk-card p-4 p-md-5">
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
                        Portal Presensi Multi-User · <code>presensiku.lopyta.com</code>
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
                                autoComplete="email"
                                required
                            />
                            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                        </div>

                        <div className="mb-3">
                            <label className="form-label small fw-semibold">Kata Sandi</label>
                            <div className="input-group">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary d-inline-flex align-items-center"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                    title={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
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
        </div>
    );
}
