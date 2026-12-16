import React, { useEffect, useState } from 'react';

interface ProtocolItem {
    index: string;
    title: string;
    detail: string;
}

const OPERATIONAL_PROTOCOLS: ProtocolItem[] = [
    {
        index: '01',
        title: 'Verifikasi Biometrik Wajah',
        detail: 'Pemindaian wajah langsung saat mulai kerja serta transisi satu kali scan untuk lembur.',
    },
    {
        index: '02',
        title: 'Geofencing OpenStreetMap',
        detail: 'Deteksi koordinat area kantor WFO dan lokasi WFA dengan penguncian lokasi anti-rekayasa.',
    },
    {
        index: '03',
        title: 'Batas Shift & Lembur Terawasi',
        detail: 'Penutupan sesi reguler otomatis pukul 19:00 WIB dan penjadwalan lembur WFO oleh HRD.',
    },
];

/**
 * Jam waktu nyata terisolasi agar ticker detik tidak memicu re-render pada form login.
 */
function LiveShiftClock() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const timeLabel = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });

    const dateLabel = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="pk-login-clock-strip">
            <div>
                <div className="pk-login-micro-label">Waktu Operasional (WIB)</div>
                <div className="pk-login-clock-date">{dateLabel}</div>
            </div>
            <div className="pk-login-clock-value tabular-nums pk-heading">
                {timeLabel} <span className="pk-login-clock-tz">WIB</span>
            </div>
        </div>
    );
}

/**
 * Panel editorial kiri halaman Login dengan tata letak Swiss architectural grid adaptif (light/dark).
 */
export default function LoginShowcasePanel() {
    return (
        <section className="pk-login-editorial" aria-label="Informasi sistem PresensiKu">
            {/* Header Bar */}
            <header className="pk-login-editorial-top">
                <div className="d-flex align-items-center gap-3">
                    <span className="pk-brand-mark" style={{ width: 38, height: 38, fontSize: '0.92rem', borderRadius: 10 }}>
                        PK
                    </span>
                    <div>
                        <div className="fw-bold fs-6 lh-1 pk-heading" style={{ color: 'var(--pk-text)' }}>
                            PresensiKu
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)', marginTop: 3 }}>
                            Portal Kehadiran &amp; HRD
                        </div>
                    </div>
                </div>

                <div className="pk-login-coord tabular-nums" title="Koordinat acuan kantor pusat">
                    7.2801° S · 112.7973° E
                </div>
            </header>

            {/* Typographic Statement + Operational Ledger */}
            <div className="pk-login-editorial-body my-auto py-4">
                <div className="pk-login-eyebrow">
                    <span className="pk-login-eyebrow-rule" />
                    SISTEM PRESENSI MULTI-USER
                </div>

                <h1 className="pk-login-hero-title pk-heading">
                    Presensi kerja tercatat.{' '}
                    <span className="pk-login-hero-accent">Lokasi &amp; wajah tervalidasi.</span>
                </h1>

                <p className="pk-login-hero-desc">
                    Satu alur kerja untuk presensi masuk dan pulang, penugasan lembur WFO, pengajuan cuti, serta rekap kehadiran tim secara tertib.
                </p>

                <LiveShiftClock />

                <ol className="pk-login-protocol-list">
                    {OPERATIONAL_PROTOCOLS.map((item) => (
                        <li key={item.index} className="pk-login-protocol-item">
                            <span className="pk-login-protocol-idx tabular-nums">{item.index}</span>
                            <div>
                                <div className="pk-login-protocol-title">{item.title}</div>
                                <div className="pk-login-protocol-detail">{item.detail}</div>
                            </div>
                        </li>
                    ))}
                </ol>
            </div>

            {/* Footer Meta */}
            <footer className="pk-login-editorial-foot">
                <span>PBKK · Teknik Informatika ITS</span>
                <span className="tabular-nums">presensiku.lopyta.com</span>
            </footer>
        </section>
    );
}
