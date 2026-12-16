import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Eye,
    EyeOff,
    Lock,
    Mail,
    Moon,
    ShieldCheck,
    Sun,
} from 'lucide-react';
import LoginShowcasePanel from '@/Components/Auth/LoginShowcasePanel';
import { useThemePreference } from '@/hooks/useThemePreference';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const { themeMode, toggleTheme } = useThemePreference();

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
        <div className="pk-login-shell">
            <Head title="Masuk · PresensiKu" />

            <LoginShowcasePanel />

            <section className="pk-login-form-pane">
                {/* Top Controls */}
                <div className="d-flex align-items-center justify-content-between">
                    <div className="d-flex d-lg-none align-items-center gap-2">
                        <span className="pk-brand-mark" style={{ width: 34, height: 34 }}>
                            PK
                        </span>
                        <span className="fw-bold pk-heading">PresensiKu</span>
                    </div>
                    <button
                        type="button"
                        className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-2 px-3 ms-auto"
                        onClick={toggleTheme}
                        style={{ height: 36, borderRadius: 999 }}
                    >
                        {themeMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                        <span className="small fw-medium">{themeMode === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
                    </button>
                </div>

                {/* Auth Form Centerpiece */}
                <div className="mx-auto w-100 my-auto py-4" style={{ maxWidth: 396 }}>
                    <div className="mb-4">
                        <span className="pk-badge-soft pk-badge-accent mb-3">
                            Portal Karyawan &amp; HRD
                        </span>
                        <h2 className="fw-bold mb-2 pk-heading" style={{ fontSize: '1.75rem', letterSpacing: '-0.03em' }}>
                            Masuk ke akun Anda
                        </h2>
                        <p className="mb-0" style={{ fontSize: '0.9rem', color: 'var(--pk-muted)', lineHeight: 1.55 }}>
                            Gunakan email perusahaan yang terdaftar untuk memulai presensi atau mengelola jadwal tim.
                        </p>
                    </div>

                    {(errors.email || errors.password) && (
                        <div className="pk-banner pk-banner-danger mb-3 py-2 px-3" role="alert">
                            <div className="d-flex align-items-center gap-2" style={{ fontSize: '0.82rem' }}>
                                <AlertCircle size={16} className="flex-shrink-0" />
                                <span>{errors.email || errors.password}</span>
                            </div>
                        </div>
                    )}

                    <form onSubmit={submit} className="d-flex flex-column gap-3">
                        <div>
                            <label htmlFor="loginEmail" className="form-label small fw-semibold mb-2">
                                Email Perusahaan
                            </label>
                            <div className={`pk-auth-field ${errors.email ? 'is-invalid' : ''}`}>
                                <span className="pk-auth-field-icon">
                                    <Mail size={17} />
                                </span>
                                <input
                                    id="loginEmail"
                                    type="email"
                                    className="pk-auth-input"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="nama@presensiku.test"
                                    autoComplete="email"
                                    autoFocus
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="loginPassword" className="form-label small fw-semibold mb-2">
                                Kata Sandi
                            </label>
                            <div className={`pk-auth-field ${errors.password ? 'is-invalid' : ''}`}>
                                <span className="pk-auth-field-icon">
                                    <Lock size={17} />
                                </span>
                                <input
                                    id="loginPassword"
                                    type={showPassword ? 'text' : 'password'}
                                    className="pk-auth-input"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="Masukkan kata sandi Anda"
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="pk-auth-eye-btn"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                    title={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </div>
                        </div>

                        <div className="d-flex align-items-center justify-content-between pt-1 pb-2">
                            <div className="form-check mb-0">
                                <input
                                    id="rememberMe"
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                />
                                <label
                                    htmlFor="rememberMe"
                                    className="form-check-label small"
                                    style={{ color: 'var(--pk-text-secondary)', cursor: 'pointer' }}
                                >
                                    Ingat sesi di perangkat ini
                                </label>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                Hubungi HRD jika lupa sandi
                            </span>
                        </div>

                        <button
                            type="submit"
                            className="btn pk-login-submit w-100 d-flex align-items-center justify-content-center gap-2"
                            disabled={processing}
                        >
                            <span>{processing ? 'Memverifikasi Kredensial...' : 'Masuk ke Workspace'}</span>
                            {!processing && <ArrowRight size={17} />}
                        </button>
                    </form>

                    <div
                        className="d-flex align-items-center justify-content-center gap-2 mt-4 pt-3 text-center"
                        style={{ borderTop: '1px solid var(--pk-border)', fontSize: '0.77rem', color: 'var(--pk-muted)' }}
                    >
                        <ShieldCheck size={15} style={{ color: 'var(--pk-accent)' }} />
                        <span>Sesi terenkripsi · Pastikan izin GPS &amp; Kamera aktif setelah login</span>
                    </div>
                </div>

                {/* Minimal Footer */}
                <div className="text-center" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                    &copy; {new Date().getFullYear()} PresensiKu · Sistem Manajemen Presensi Multi-User
                </div>
            </section>
        </div>
    );
}
