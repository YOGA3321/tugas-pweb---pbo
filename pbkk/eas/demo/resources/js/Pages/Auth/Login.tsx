import React, { useEffect, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, MapPin, Moon, ScanFace, ShieldCheck, Sun } from 'lucide-react';
import { applyThemeAttributes } from '@/Components/AppLayout';
import type { ThemeMode } from '@/types';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [themeMode, setThemeMode] = useState<ThemeMode>('light');

    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    useEffect(() => {
        const saved = localStorage.getItem('pk_theme');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                const mode: ThemeMode = parsed.mode === 'dark' ? 'dark' : 'light';
                setThemeMode(mode);
                applyThemeAttributes(mode, parsed.accent || 'blue');
                return;
            } catch {
                // ignore malformed storage
            }
        }
        applyThemeAttributes('light', 'blue');
    }, []);

    const toggleTheme = () => {
        const next: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
        setThemeMode(next);
        localStorage.setItem('pk_theme', JSON.stringify({ mode: next, accent: 'blue', locale: 'id' }));
        applyThemeAttributes(next, 'blue');
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <div className="pk-login-shell">
            <Head title="Masuk" />

            {/* Left Branded Enterprise Showcase */}
            <div className="d-none d-lg-flex col-lg-6 pk-login-showcase flex-column justify-content-between p-5">
                <div className="position-relative" style={{ zIndex: 2 }}>
                    <div className="d-flex align-items-center gap-3">
                        <span className="pk-brand-mark" style={{ width: 42, height: 42, fontSize: '1rem' }}>PK</span>
                        <div>
                            <div className="fw-bold fs-5 lh-1 text-white pk-heading">PresensiKu</div>
                            <small style={{ color: 'rgba(248, 250, 252, 0.65)', fontSize: '0.78rem' }}>
                                Enterprise Attendance &amp; Workforce Suite
                            </small>
                        </div>
                    </div>
                </div>

                <div className="position-relative my-auto py-4" style={{ zIndex: 2, maxWidth: 500 }}>
                    <span
                        className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3"
                        style={{
                            background: 'rgba(56, 189, 248, 0.14)',
                            border: '1px solid rgba(56, 189, 248, 0.3)',
                            color: '#7dd3fc',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                        }}
                    >
                        <span className="pk-dot pk-dot-pulse" style={{ backgroundColor: '#38bdf8' }} />
                        Biometric &amp; OpenStreetMap Verified
                    </span>

                    <h1 className="display-6 fw-bold text-white mb-3 pk-heading" style={{ lineHeight: 1.18 }}>
                        Presensi kerja modern yang akurat, aman, dan transparan.
                    </h1>
                    <p className="mb-4" style={{ color: 'rgba(226, 232, 240, 0.78)', fontSize: '0.94rem', lineHeight: 1.65 }}>
                        Kelola kehadiran WFO/WFA, validasi wajah biometrik 128D, geofencing kantor, cuti karyawan, dan analitik HRD dalam satu platform terpadu.
                    </p>

                    <div className="d-flex flex-column gap-3">
                        <div className="pk-login-feature d-flex align-items-start gap-3">
                            <div
                                className="pk-icon-box flex-shrink-0"
                                style={{ background: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8' }}
                            >
                                <ScanFace size={19} />
                            </div>
                            <div>
                                <div className="fw-semibold text-white small mb-1">Verifikasi Wajah Biometrik 128D</div>
                                <div style={{ color: 'rgba(226, 232, 240, 0.7)', fontSize: '0.79rem' }}>
                                    Ekstraksi vektor wajah langsung di browser dengan proteksi enrollment khusus HRD &amp; Super Admin.
                                </div>
                            </div>
                        </div>

                        <div className="pk-login-feature d-flex align-items-start gap-3">
                            <div
                                className="pk-icon-box flex-shrink-0"
                                style={{ background: 'rgba(34, 197, 94, 0.16)', color: '#4ade80' }}
                            >
                                <MapPin size={19} />
                            </div>
                            <div>
                                <div className="fw-semibold text-white small mb-1">Anti-Fake GPS &amp; Geofencing OSM</div>
                                <div style={{ color: 'rgba(226, 232, 240, 0.7)', fontSize: '0.79rem' }}>
                                    Sampling lokasi 3 lapis, nonce challenge, deteksi teleportasi, dan pemetaan radius WFO otomatis.
                                </div>
                            </div>
                        </div>

                        <div className="pk-login-feature d-flex align-items-start gap-3">
                            <div
                                className="pk-icon-box flex-shrink-0"
                                style={{ background: 'rgba(167, 139, 250, 0.16)', color: '#c4b5fd' }}
                            >
                                <ShieldCheck size={19} />
                            </div>
                            <div>
                                <div className="fw-semibold text-white small mb-1">RBAC Dinamis &amp; Audit Trail Lengkap</div>
                                <div style={{ color: 'rgba(226, 232, 240, 0.7)', fontSize: '0.79rem' }}>
                                    Kontrol hak akses modular, monitoring live HRD, pengajuan cuti, dan ekspor laporan CSV siap pakai.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="position-relative d-flex justify-content-between align-items-center" style={{ zIndex: 2, fontSize: '0.78rem', color: 'rgba(203, 213, 225, 0.6)' }}>
                    <span>PresensiKu · PBKK Teknik Informatika ITS</span>
                    <span>Laravel 13 · React TypeScript</span>
                </div>
            </div>

            {/* Right Clean Enterprise Form Panel */}
            <div className="col-12 col-lg-6 d-flex flex-column justify-content-between p-4 p-md-5 position-relative">
                <div className="d-flex align-items-center justify-content-between">
                    <div className="d-flex d-lg-none align-items-center gap-2">
                        <span className="pk-brand-mark">PK</span>
                        <span className="fw-bold pk-heading">PresensiKu</span>
                    </div>
                    <div className="ms-auto">
                        <button
                            type="button"
                            className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-2 px-3"
                            onClick={toggleTheme}
                        >
                            {themeMode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                            <span className="small">{themeMode === 'dark' ? 'Terang' : 'Gelap'}</span>
                        </button>
                    </div>
                </div>

                <div className="mx-auto w-100 my-auto py-4" style={{ maxWidth: 420 }}>
                    <div className="mb-4">
                        <h2 className="h3 fw-bold mb-2 pk-heading">Masuk ke Workspace</h2>
                        <p className="mb-0" style={{ fontSize: '0.88rem', color: 'var(--pk-muted)' }}>
                            Gunakan kredensial perusahaan Anda untuk mengakses presensi &amp; dashboard.
                        </p>
                    </div>

                    <div className="pk-card p-4">
                        <form onSubmit={submit}>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Email Perusahaan</label>
                                <div className="input-group">
                                    <span className="input-group-text">
                                        <Mail size={15} />
                                    </span>
                                    <input
                                        type="email"
                                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        placeholder="nama@presensiku.test"
                                        autoComplete="email"
                                        autoFocus
                                        required
                                    />
                                </div>
                                {errors.email && <div className="invalid-feedback d-block mt-1">{errors.email}</div>}
                            </div>

                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Kata Sandi</label>
                                <div className="input-group">
                                    <span className="input-group-text">
                                        <Lock size={15} />
                                    </span>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Masukkan kata sandi"
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="btn pk-btn-ghost d-inline-flex align-items-center px-3"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                        title={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                {errors.password && <div className="invalid-feedback d-block mt-1">{errors.password}</div>}
                            </div>

                            <div className="d-flex align-items-center justify-content-between mb-4">
                                <div className="form-check mb-0">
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
                            </div>

                            <button
                                type="submit"
                                className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                disabled={processing}
                            >
                                <span>{processing ? 'Memverifikasi Kredensial...' : 'Masuk ke Dashboard'}</span>
                                {!processing && <ArrowRight size={16} />}
                            </button>
                        </form>
                    </div>

                    <div
                        className="mt-3 p-3 rounded-3 d-flex align-items-start gap-2"
                        style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.77rem', color: 'var(--pk-muted)' }}
                    >
                        <ShieldCheck size={16} className="flex-shrink-0 mt-1" style={{ color: 'var(--pk-accent)' }} />
                        <div>
                            Akses dilindungi oleh sesi terenkripsi &amp; log audit otomatis. Pastikan izin <strong>Lokasi (GPS)</strong> dan <strong>Kamera</strong> aktif setelah masuk.
                        </div>
                    </div>
                </div>

                <div className="text-center" style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                    &copy; {new Date().getFullYear()} PresensiKu · Portal Presensi Multi-User
                </div>
            </div>
        </div>
    );
}
