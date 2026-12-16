import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CalendarClock,
    CheckCircle2,
    CheckSquare,
    Clock,
    FileSpreadsheet,
    LayoutDashboard,
    LogOut,
    MapPin,
    Menu,
    Moon,
    Palette,
    ScanFace,
    Shield,
    Sun,
    Timer,
    Users,
    X,
} from 'lucide-react';
import type { AccentName, AuthUser, SharedPageProps, ThemeMode } from '@/types';

interface Props {
    title: string;
    subtitle?: string;
    activePath: string;
    children: React.ReactNode;
}

export function applyThemeAttributes(mode?: string, accent?: string) {
    const m = mode === 'dark' ? 'dark' : 'light';
    const a = accent || 'blue';
    document.documentElement.setAttribute('data-bs-theme', m);
    document.documentElement.setAttribute('data-accent', a);
}

function hasPerm(user: AuthUser | null, perm: string): boolean {
    if (!user || !user.role) return false;
    if (user.role.slug === 'super-admin') return true;
    return user.role.permissions.includes(perm);
}

function getInitials(name?: string | null): string {
    if (!name) return 'PK';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
}

export default function AppLayout({ title, subtitle, activePath, children }: Props) {
    const { auth, flash } = usePage<SharedPageProps>().props;
    const user = auth.user;

    const [mobileOpen, setMobileOpen] = useState(false);
    const [themeMode, setThemeMode] = useState<ThemeMode>(user?.theme_preference?.mode || 'light');
    const [accent, setAccent] = useState<AccentName>(user?.theme_preference?.accent || 'blue');
    const [dismissedFlash, setDismissedFlash] = useState<string | null>(null);

    useEffect(() => {
        const savedLocal = localStorage.getItem('pk_theme');
        let mode: ThemeMode = user?.theme_preference?.mode || 'light';
        let acc: AccentName = user?.theme_preference?.accent || 'blue';

        if (savedLocal) {
            try {
                const parsed = JSON.parse(savedLocal);
                if (parsed.mode === 'dark' || parsed.mode === 'light') mode = parsed.mode;
                if (parsed.accent) acc = parsed.accent;
            } catch {
                // ignore malformed local storage
            }
        }
        setThemeMode(mode);
        setAccent(acc);
        applyThemeAttributes(mode, acc);
    }, [user?.theme_preference?.mode, user?.theme_preference?.accent]);

    const flashKey = `${flash?.id || ''}|${flash?.success || ''}|${flash?.error || ''}`;

    useEffect(() => {
        setDismissedFlash(null);
        if (!flash?.success && !flash?.error) return;
        const timer = setTimeout(() => setDismissedFlash(flashKey), 5500);
        return () => clearTimeout(timer);
    }, [flashKey, flash?.id, flash?.success, flash?.error]);

    const toggleQuickTheme = () => {
        const nextMode: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
        const nextPref = {
            mode: nextMode,
            accent,
            locale: user?.theme_preference?.locale || 'id',
        };
        setThemeMode(nextMode);
        localStorage.setItem('pk_theme', JSON.stringify(nextPref));
        applyThemeAttributes(nextMode, accent);
        router.post('/personalization', nextPref, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const handleLogout = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/logout');
    };

    const showToast = Boolean((flash?.success || flash?.error) && dismissedFlash !== flashKey);

    const navContent = (
        <div className="d-flex flex-column h-100" style={{ minHeight: 0 }}>
            <Link
                href="/attendance"
                onClick={() => setMobileOpen(false)}
                className="d-flex align-items-center justify-content-between text-decoration-none px-2 pb-3 mb-1 flex-shrink-0"
                style={{ borderBottom: '1px solid var(--pk-border)' }}
            >
                <div className="d-flex align-items-center gap-2.5" style={{ gap: 10 }}>
                    <span className="pk-brand-mark">PK</span>
                    <div>
                        <div className="fw-bold lh-1 pk-heading" style={{ color: 'var(--pk-text)', fontSize: '1.02rem' }}>
                            PresensiKu
                        </div>
                        <small style={{ color: 'var(--pk-muted)', fontSize: '0.72rem' }}>
                            Workspace Suite
                        </small>
                    </div>
                </div>
                <span className="pk-badge-soft pk-badge-neutral" style={{ fontSize: '0.66rem', padding: '2px 7px' }}>
                    v2
                </span>
            </Link>

            <div className="pk-sidebar-nav pe-1">
                <div className="pk-nav-section">Utama</div>
                <Link
                    href="/attendance"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/attendance' ? 'active' : ''}`}
                >
                    <Clock size={17} />
                    <span>Presensi Kerja</span>
                </Link>
                <Link
                    href="/face"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/face' ? 'active' : ''}`}
                >
                    <ScanFace size={17} />
                    <span className="flex-grow-1">Verifikasi Wajah</span>
                    {!user?.has_face_data && (
                        <span
                            className="pk-dot"
                            title="Wajah belum terdaftar"
                            style={{ backgroundColor: 'var(--pk-warning)' }}
                        />
                    )}
                </Link>
                <Link
                    href="/leaves"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/leaves' ? 'active' : ''}`}
                >
                    <CheckSquare size={17} />
                    <span>Cuti &amp; Izin</span>
                </Link>
                <Link
                    href="/overtimes"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/overtimes' ? 'active' : ''}`}
                >
                    <Timer size={17} />
                    <span>Lembur WFO</span>
                </Link>

                {(hasPerm(user, 'hrd.dashboard') || hasPerm(user, 'hrd.leaves') || hasPerm(user, 'hrd.overtimes') || hasPerm(user, 'hrd.schedules')) && (
                    <>
                        <div className="pk-nav-section">Manajemen HRD</div>
                        {hasPerm(user, 'hrd.dashboard') && (
                            <Link
                                href="/hrd/dashboard"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/hrd/dashboard' ? 'active' : ''}`}
                            >
                                <LayoutDashboard size={17} />
                                <span>Dashboard HRD</span>
                            </Link>
                        )}
                        {hasPerm(user, 'hrd.leaves') && (
                            <Link
                                href="/hrd/leaves"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/hrd/leaves' ? 'active' : ''}`}
                            >
                                <FileSpreadsheet size={17} />
                                <span>Approval Cuti</span>
                            </Link>
                        )}
                        {(hasPerm(user, 'hrd.overtimes') || hasPerm(user, 'hrd.leaves')) && (
                            <Link
                                href="/hrd/overtimes"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/hrd/overtimes' ? 'active' : ''}`}
                            >
                                <Timer size={17} />
                                <span>Kelola Lembur</span>
                            </Link>
                        )}
                        {hasPerm(user, 'hrd.schedules') && (
                            <Link
                                href="/hrd/schedules"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/hrd/schedules' ? 'active' : ''}`}
                            >
                                <CalendarClock size={17} />
                                <span>Jadwal &amp; Libur</span>
                            </Link>
                        )}
                    </>
                )}

                {(hasPerm(user, 'admin.users') || hasPerm(user, 'admin.roles') || hasPerm(user, 'admin.locations')) && (
                    <>
                        <div className="pk-nav-section">Administrasi</div>
                        {hasPerm(user, 'admin.users') && (
                            <Link
                                href="/admin/users"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/admin/users' ? 'active' : ''}`}
                            >
                                <Users size={17} />
                                <span>Karyawan</span>
                            </Link>
                        )}
                        {hasPerm(user, 'admin.roles') && (
                            <Link
                                href="/admin/roles"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/admin/roles' ? 'active' : ''}`}
                            >
                                <Shield size={17} />
                                <span>Manajemen Role</span>
                            </Link>
                        )}
                        {hasPerm(user, 'admin.locations') && (
                            <Link
                                href="/admin/locations"
                                onClick={() => setMobileOpen(false)}
                                className={`pk-sidebar-link ${activePath === '/admin/locations' ? 'active' : ''}`}
                            >
                                <MapPin size={17} />
                                <span>Lokasi Kantor (OSM)</span>
                            </Link>
                        )}
                    </>
                )}

                <div className="pk-nav-section">Preferensi</div>
                <Link
                    href="/personalization"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/personalization' ? 'active' : ''}`}
                >
                    <Palette size={17} />
                    <span>Profil &amp; Personalisasi</span>
                </Link>
            </div>

            <div className="flex-shrink-0 pt-3 mt-2" style={{ borderTop: '1px solid var(--pk-border)' }}>
                <Link
                    href="/personalization"
                    onClick={() => setMobileOpen(false)}
                    className="d-flex align-items-center gap-2 p-2 rounded-3 mb-2 text-decoration-none"
                    style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', color: 'var(--pk-text)' }}
                    title="Edit Profil & Personalisasi"
                >
                    <div className="position-relative flex-shrink-0">
                        <div
                            className="pk-avatar"
                            style={{ background: 'var(--pk-accent)', color: 'var(--pk-accent-contrast)' }}
                        >
                            {getInitials(user?.name)}
                        </div>
                        <span
                            className="position-absolute bottom-0 end-0 rounded-circle"
                            style={{
                                width: 10,
                                height: 10,
                                backgroundColor: '#22c55e',
                                border: '2px solid var(--pk-surface-subtle)',
                            }}
                        />
                    </div>
                    <div className="min-w-0 flex-grow-1">
                        <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem', color: 'var(--pk-text)' }}>
                            {user?.name}
                        </div>
                        <div className="text-truncate tabular-nums" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                            {user?.employee_code || user?.email}
                        </div>
                    </div>
                </Link>
                <form onSubmit={handleLogout}>
                    <button
                        type="submit"
                        className="btn pk-btn-ghost btn-sm w-100 d-flex align-items-center justify-content-center gap-2 py-2"
                    >
                        <LogOut size={14} /> Keluar
                    </button>
                </form>
            </div>
        </div>
    );

    return (
        <div className="pk-shell">
            <aside className="pk-sidebar">{navContent}</aside>

            {mobileOpen && (
                <div
                    className="offcanvas-backdrop fade show d-lg-none"
                    onClick={() => setMobileOpen(false)}
                />
            )}
            <div
                className={`offcanvas offcanvas-start d-lg-none ${mobileOpen ? 'show' : ''}`}
                style={{ width: 280, visibility: mobileOpen ? 'visible' : 'hidden', background: 'var(--pk-sidebar-bg)' }}
                tabIndex={-1}
            >
                <div className="offcanvas-body p-3 d-flex flex-column h-100">{navContent}</div>
            </div>

            <div className="pk-main">
                <header className="pk-topbar">
                    <div className="d-flex align-items-center gap-3 min-w-0">
                        <button
                            type="button"
                            className="btn pk-btn-ghost btn-sm d-lg-none p-2 d-inline-flex align-items-center"
                            aria-label="Toggle Menu"
                            onClick={() => setMobileOpen(true)}
                        >
                            <Menu size={18} />
                        </button>
                        <div className="min-w-0">
                            <h1 className="h6 mb-0 fw-bold text-truncate pk-heading" style={{ fontSize: '0.98rem' }}>
                                {title}
                            </h1>
                            {subtitle && (
                                <div className="text-truncate d-none d-md-block" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                    {subtitle}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        <span className="pk-badge-soft pk-badge-neutral d-none d-md-inline-flex">
                            {user?.department?.name || 'Umum'}
                        </span>
                        <span className="pk-badge-soft pk-badge-accent">
                            {user?.role?.name || 'User'}
                        </span>
                        <button
                            type="button"
                            className="btn pk-btn-ghost btn-sm p-2 d-inline-flex align-items-center justify-content-center"
                            onClick={toggleQuickTheme}
                            title={themeMode === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                            aria-label="Ganti tema terang atau gelap"
                            style={{ width: 34, height: 34 }}
                        >
                            {themeMode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>
                </header>

                {/* Floating Enterprise Toast Notifications */}
                {showToast && (
                    <div className="pk-toast-stack" role="status" aria-live="polite">
                        {flash?.success && (
                            <div className="pk-toast pk-toast-success">
                                <CheckCircle2 size={18} className="flex-shrink-0 mt-1" style={{ color: 'var(--pk-success)' }} />
                                <div className="flex-grow-1" style={{ fontSize: '0.84rem' }}>
                                    <div className="fw-semibold mb-0">Berhasil</div>
                                    <div style={{ color: 'var(--pk-text-secondary)' }}>{flash.success}</div>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm p-0 border-0 text-muted"
                                    onClick={() => setDismissedFlash(flashKey)}
                                    aria-label="Tutup notifikasi"
                                >
                                    <X size={15} />
                                </button>
                            </div>
                        )}
                        {flash?.error && (
                            <div className="pk-toast pk-toast-danger">
                                <AlertCircle size={18} className="flex-shrink-0 mt-1" style={{ color: 'var(--pk-danger)' }} />
                                <div className="flex-grow-1" style={{ fontSize: '0.84rem' }}>
                                    <div className="fw-semibold mb-0">Perhatian</div>
                                    <div style={{ color: 'var(--pk-text-secondary)' }}>{flash.error}</div>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm p-0 border-0 text-muted"
                                    onClick={() => setDismissedFlash(flashKey)}
                                    aria-label="Tutup notifikasi"
                                >
                                    <X size={15} />
                                </button>
                            </div>
                        )}
                    </div>
                )}

                <main className="pk-content container-fluid">{children}</main>
            </div>
        </div>
    );
}
