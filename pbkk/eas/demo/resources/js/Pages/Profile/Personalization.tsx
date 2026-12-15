import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout, { applyThemeAttributes } from '@/Components/AppLayout';
import type { AccentName, SharedPageProps, ThemeMode } from '@/types';

const ACCENT_OPTIONS: { name: AccentName; color: string; label: string }[] = [
    { name: 'blue', color: '#0284c7', label: 'myITS Sky Blue' },
    { name: 'zinc', color: '#18181b', label: 'shadcn Monochrome' },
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
        <AppLayout title="Personalisasi Tampilan" activePath="/personalization">
            <Head title="Personalisasi" />

            <div className="d-flex flex-column gap-4" style={{ maxWidth: 880 }}>
                {/* Mode Tampilan + 7 Warna Aksen (terinspirasi screenshot mia.its.ac.id/personalisasi) */}
                <div className="pk-card p-4">
                    <h2 className="h6 fw-bold mb-1">Mode tampilan</h2>
                    <p className="mb-3" style={{ fontSize: '0.84rem', color: 'var(--pk-muted)' }}>
                        Pilih mode tampilan website {saving && '· Menyimpan...'}
                    </p>

                    <div className="row g-3 mb-4">
                        <div className="col-12 col-sm-6">
                            <div
                                className={`pk-radio-card d-flex align-items-center gap-2 ${mode === 'light' ? 'selected' : ''}`}
                                onClick={() => updateAndSave('light', accent, locale)}
                            >
                                <input type="radio" checked={mode === 'light'} readOnly className="form-check-input mt-0" />
                                <span className="fw-semibold small">Mode terang</span>
                            </div>
                        </div>
                        <div className="col-12 col-sm-6">
                            <div
                                className={`pk-radio-card d-flex align-items-center gap-2 ${mode === 'dark' ? 'selected' : ''}`}
                                onClick={() => updateAndSave('dark', accent, locale)}
                            >
                                <input type="radio" checked={mode === 'dark'} readOnly className="form-check-input mt-0" />
                                <span className="fw-semibold small">Mode gelap</span>
                            </div>
                        </div>
                    </div>

                    <div className="d-flex flex-wrap gap-3">
                        {ACCENT_OPTIONS.map((opt) => (
                            <button
                                key={opt.name}
                                type="button"
                                title={opt.label}
                                className={`pk-swatch ${accent === opt.name ? 'active' : ''}`}
                                style={{ backgroundColor: opt.color }}
                                onClick={() => updateAndSave(mode, opt.name, locale)}
                            />
                        ))}
                    </div>
                </div>

                {/* Pilihan Bahasa */}
                <div className="pk-card p-4">
                    <h2 className="h6 fw-bold mb-1">Bahasa</h2>
                    <p className="mb-3" style={{ fontSize: '0.84rem', color: 'var(--pk-muted)' }}>
                        Pilih bahasa antarmuka aplikasi
                    </p>

                    <div className="row g-3">
                        <div className="col-12 col-sm-6">
                            <div
                                className={`pk-radio-card d-flex align-items-center gap-2 ${locale === 'id' ? 'selected' : ''}`}
                                onClick={() => updateAndSave(mode, accent, 'id')}
                            >
                                <input type="radio" checked={locale === 'id'} readOnly className="form-check-input mt-0" />
                                <span className="fw-semibold small">Indonesia</span>
                            </div>
                        </div>
                        <div className="col-12 col-sm-6">
                            <div
                                className={`pk-radio-card d-flex align-items-center gap-2 ${locale === 'en' ? 'selected' : ''}`}
                                onClick={() => updateAndSave(mode, accent, 'en')}
                            >
                                <input type="radio" checked={locale === 'en'} readOnly className="form-check-input mt-0" />
                                <span className="fw-semibold small">Inggris</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
