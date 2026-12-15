import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, CheckCircle2, Eye, EyeOff, Globe, Moon, Palette, Sparkles, Sun, UserCog } from 'lucide-react';
import AppLayout, { applyThemeAttributes } from '@/Components/AppLayout';
import type { AccentName, SharedPageProps, ThemeMode } from '@/types';

const ACCENT_OPTIONS: { name: AccentName; color: string; label: string }[] = [
    { name: 'blue', color: '#0284c7', label: 'Sky Blue' },
    { name: 'zinc', color: '#18181b', label: 'Monochrome' },
    { name: 'violet', color: '#7c3aed', label: 'Royal Violet' },
    { name: 'rose', color: '#e11d48', label: 'Crimson Rose' },
    { name: 'amber', color: '#d97706', label: 'Warm Amber' },
    { name: 'emerald', color: '#059669', label: 'Forest Emerald' },
    { name: 'teal', color: '#0d9488', label: 'Ocean Teal' },
];

export default function Personalization() {
    const { auth } = usePage<SharedPageProps>().props;
    const pref = auth.user?.theme_preference || { mode: 'light', accent: 'blue', locale: 'id' };

    const [mode, setMode] = useState<ThemeMode>(pref.mode);
    const [accent, setAccent] = useState<AccentName>(pref.accent);
    const [locale, setLocale] = useState<'id' | 'en'>(pref.locale);
    const [saving, setSaving] = useState(false);
    const [showPwd, setShowPwd] = useState(false);

    const profileForm = useForm({
        name: auth.user?.name || '',
        email: auth.user?.email || '',
        phone: auth.user?.phone || '',
        position: auth.user?.position || '',
        password: '',
    });

    const saveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        profileForm.post('/profile', {
            preserveScroll: true,
            onSuccess: () => profileForm.setData('password', ''),
        });
    };

    const updateAndSave = (nextMode: ThemeMode, nextAccent: AccentName, nextLocale: 'id' | 'en') => {
        setMode(nextMode);
        setAccent(nextAccent);
        setLocale(nextLocale);

        const nextPref = { mode: nextMode, accent: nextAccent, locale: nextLocale };
        localStorage.setItem('pk_theme', JSON.stringify(nextPref));
        applyThemeAttributes(nextMode, nextAccent);

        setSaving(true);
        router.post('/personalization', nextPref, {
            preserveScroll: true,
            onFinish: () => setSaving(false),
        });
    };

    return (
        <AppLayout
            title="Profil & Personalisasi Tampilan"
            subtitle="Perbarui profil akun serta sesuaikan tema terang/gelap, warna aksen, dan bahasa"
            activePath="/personalization"
        >
            <Head title="Profil & Personalisasi" />

            <div className="row g-4">
                <div className="col-12 col-xl-8 d-flex flex-column gap-4">
                    {/* Profil Akun Saya */}
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                <UserCog size={17} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Profil Akun Saya</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Perbarui nama, email, jabatan, no. HP, atau kata sandi ({auth.user?.employee_code || auth.user?.role?.name})
                                </div>
                            </div>
                        </div>

                        <form onSubmit={saveProfile} className="row g-3">
                            <div className="col-12 col-md-6">
                                <label className="form-label small fw-semibold">Nama Lengkap</label>
                                <input
                                    type="text"
                                    className={`form-control ${profileForm.errors.name ? 'is-invalid' : ''}`}
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    required
                                />
                                {profileForm.errors.name && <div className="invalid-feedback">{profileForm.errors.name}</div>}
                            </div>
                            <div className="col-12 col-md-6">
                                <label className="form-label small fw-semibold">Email Perusahaan</label>
                                <input
                                    type="email"
                                    className={`form-control ${profileForm.errors.email ? 'is-invalid' : ''}`}
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    required
                                />
                                {profileForm.errors.email && <div className="invalid-feedback">{profileForm.errors.email}</div>}
                            </div>
                            <div className="col-12 col-md-6">
                                <label className="form-label small fw-semibold">Jabatan</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    value={profileForm.data.position}
                                    onChange={(e) => profileForm.setData('position', e.target.value)}
                                    placeholder="Contoh: Super Admin & Lead Developer"
                                />
                            </div>
                            <div className="col-12 col-md-6">
                                <label className="form-label small fw-semibold">No. HP / Telepon</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    value={profileForm.data.phone}
                                    onChange={(e) => profileForm.setData('phone', e.target.value)}
                                    placeholder="0812..."
                                />
                            </div>
                            <div className="col-12 col-md-6">
                                <label className="form-label small fw-semibold">Password Baru (Opsional)</label>
                                <div className="input-group">
                                    <input
                                        type={showPwd ? 'text' : 'password'}
                                        className={`form-control ${profileForm.errors.password ? 'is-invalid' : ''}`}
                                        value={profileForm.data.password}
                                        onChange={(e) => profileForm.setData('password', e.target.value)}
                                        placeholder="Kosongkan jika tidak ingin mengubah"
                                    />
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary d-inline-flex align-items-center"
                                        onClick={() => setShowPwd((v) => !v)}
                                        aria-label={showPwd ? 'Sembunyikan password' : 'Lihat password'}
                                    >
                                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                                {profileForm.errors.password && <div className="invalid-feedback d-block">{profileForm.errors.password}</div>}
                            </div>
                            <div className="col-12 d-flex justify-content-end">
                                <button type="submit" className="btn pk-btn-primary px-4" disabled={profileForm.processing}>
                                    {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil Saya'}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Mode Tampilan dengan Mini Wireframe Preview */}
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <Palette size={17} />
                                </div>
                                <div>
                                    <h2 className="h6 fw-bold mb-0">Mode Tampilan &amp; Warna Aksen</h2>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                        Perubahan diterapkan langsung dan tersimpan otomatis di akun Anda
                                    </div>
                                </div>
                            </div>
                            {saving && <span className="pk-badge-soft pk-badge-accent">Menyimpan...</span>}
                        </div>

                        <div className="row g-3 mb-4">
                            <div className="col-12 col-sm-6">
                                <div
                                    className={`pk-radio-card ${mode === 'light' ? 'selected' : ''}`}
                                    onClick={() => updateAndSave('light', accent, locale)}
                                >
                                    <div
                                        className="rounded-2 p-2 mb-3 border"
                                        style={{ background: '#f6f8fb', borderColor: '#e2e8f0' }}
                                    >
                                        <div className="d-flex gap-2">
                                            <div style={{ width: 26, height: 42, borderRadius: 6, background: '#ffffff', border: '1px solid #e2e8f0' }} />
                                            <div className="flex-grow-1 d-flex flex-column gap-1">
                                                <div style={{ height: 10, width: '65%', borderRadius: 4, background: '#cbd5e1' }} />
                                                <div style={{ height: 26, borderRadius: 6, background: '#ffffff', border: '1px solid #e2e8f0' }} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center gap-2">
                                            <Sun size={16} style={{ color: '#d97706' }} />
                                            <span className="fw-semibold small">Mode Terang</span>
                                        </div>
                                        <input type="radio" checked={mode === 'light'} readOnly className="form-check-input mt-0" />
                                    </div>
                                </div>
                            </div>

                            <div className="col-12 col-sm-6">
                                <div
                                    className={`pk-radio-card ${mode === 'dark' ? 'selected' : ''}`}
                                    onClick={() => updateAndSave('dark', accent, locale)}
                                >
                                    <div
                                        className="rounded-2 p-2 mb-3 border"
                                        style={{ background: '#090b10', borderColor: '#1e293b' }}
                                    >
                                        <div className="d-flex gap-2">
                                            <div style={{ width: 26, height: 42, borderRadius: 6, background: '#11141d', border: '1px solid #1e293b' }} />
                                            <div className="flex-grow-1 d-flex flex-column gap-1">
                                                <div style={{ height: 10, width: '65%', borderRadius: 4, background: '#334155' }} />
                                                <div style={{ height: 26, borderRadius: 6, background: '#11141d', border: '1px solid #1e293b' }} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center gap-2">
                                            <Moon size={16} style={{ color: '#38bdf8' }} />
                                            <span className="fw-semibold small">Mode Gelap</span>
                                        </div>
                                        <input type="radio" checked={mode === 'dark'} readOnly className="form-check-input mt-0" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="small fw-semibold mb-2">Warna Aksen Utama</div>
                        <div className="d-flex flex-wrap gap-3">
                            {ACCENT_OPTIONS.map((opt) => {
                                const isActive = accent === opt.name;
                                return (
                                    <button
                                        key={opt.name}
                                        type="button"
                                        className="btn p-0 border-0 d-flex flex-column align-items-center gap-1"
                                        style={{ background: 'transparent' }}
                                        onClick={() => updateAndSave(mode, opt.name, locale)}
                                    >
                                        <span
                                            className={`pk-swatch ${isActive ? 'active' : ''}`}
                                            style={{ backgroundColor: opt.color }}
                                        >
                                            {isActive && <Check size={16} />}
                                        </span>
                                        <span style={{ fontSize: '0.71rem', color: isActive ? 'var(--pk-text)' : 'var(--pk-muted)', fontWeight: isActive ? 600 : 500 }}>
                                            {opt.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Pilihan Bahasa */}
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-box-sm pk-icon-neutral">
                                <Globe size={17} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Preferensi Bahasa</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Tersimpan pada profil pengguna Anda
                                </div>
                            </div>
                        </div>

                        <div className="row g-3">
                            <div className="col-12 col-sm-6">
                                <div
                                    className={`pk-radio-card d-flex align-items-center justify-content-between ${locale === 'id' ? 'selected' : ''}`}
                                    onClick={() => updateAndSave(mode, accent, 'id')}
                                >
                                    <div>
                                        <div className="fw-semibold small">Bahasa Indonesia</div>
                                        <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Bawaan (id_ID)</div>
                                    </div>
                                    <input type="radio" checked={locale === 'id'} readOnly className="form-check-input mt-0" />
                                </div>
                            </div>
                            <div className="col-12 col-sm-6">
                                <div
                                    className={`pk-radio-card d-flex align-items-center justify-content-between ${locale === 'en' ? 'selected' : ''}`}
                                    onClick={() => updateAndSave(mode, accent, 'en')}
                                >
                                    <div>
                                        <div className="fw-semibold small">English</div>
                                        <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>International (en_US)</div>
                                    </div>
                                    <input type="radio" checked={locale === 'en'} readOnly className="form-check-input mt-0" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Live Component Preview */}
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <Sparkles size={16} style={{ color: 'var(--pk-accent)' }} />
                            <h2 className="h6 fw-bold mb-0">Pratinjau Langsung</h2>
                        </div>
                        <div className="p-3 rounded-3 mb-3" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="fw-bold small">PresensiKu UI</span>
                                <span className="pk-badge-soft pk-badge-accent">Aktif</span>
                            </div>
                            <div className="small mb-2" style={{ color: 'var(--pk-muted)' }}>
                                Contoh tampilan komponen dengan mode <strong>{mode}</strong> &amp; aksen <strong>{accent}</strong>.
                            </div>
                            <div className="pk-progress-track mb-3">
                                <div className="pk-progress-fill" style={{ width: '74%' }} />
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                <button type="button" className="btn pk-btn-primary btn-sm px-3">Tombol Utama</button>
                                <button type="button" className="btn pk-btn-ghost btn-sm px-3">Sekunder</button>
                            </div>
                        </div>
                        <div className="d-flex flex-wrap gap-2">
                            <span className="pk-badge-soft pk-badge-success"><CheckCircle2 size={12} /> WFO Terverifikasi</span>
                            <span className="pk-badge-soft pk-badge-warning">WFA</span>
                            <span className="pk-badge-soft pk-badge-accent">128D Face AI</span>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
