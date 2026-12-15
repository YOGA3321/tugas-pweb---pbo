import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    CalendarClock,
    CheckSquare,
    Clock,
    FileSpreadsheet,
    LayoutDashboard,
    LogOut,
    MapPin,
    Menu,
    Palette,
    ScanFace,
    Shield,
    Users,
} from 'lucide-react';
import type { AuthUser, SharedPageProps } from '@/types';

interface Props {
    title: string;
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

export default function AppLayout({ title, activePath, children }: Props) {
    const { auth, flash } = usePage<SharedPageProps>().props;
    const user = auth.user;
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const savedLocal = localStorage.getItem('pk_theme');
        let mode = user?.theme_preference?.mode || 'light';
        let accent = user?.theme_preference?.accent || 'blue';

        if (savedLocal) {
            try {
                const parsed = JSON.parse(savedLocal);
                mode = parsed.mode || mode;
                accent = parsed.accent || accent;
            } catch {
                // ignore malformed storage
            }
        }
        applyThemeAttributes(mode, accent);
    }, [user?.theme_preference?.mode, user?.theme_preference?.accent]);

    const handleLogout = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/logout');
    };

    const navContent = (
        <div className="d-flex flex-column h-100" style={{ minHeight: 0 }}>
            <Link href="/attendance" className="d-flex align-items-center gap-2 text-decoration-none px-2 pb-3 mb-2 border-bottom flex-shrink-0">
                <span
                    className="d-inline-flex align-items-center justify-content-center fw-bold text-white"
                    style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        background: 'var(--pk-accent)',
                    }}
                >
                    PK
                </span>
                <div>
                    <div className="fw-bold lh-1" style={{ color: 'var(--pk-text)', fontSize: '1.05rem' }}>
                        PresensiKu
                    </div>
                    <small style={{ color: 'var(--pk-muted)', fontSize: '0.72rem' }}>
                        {user?.role?.name || 'Portal Kerja'}
                    </small>
                </div>
            </Link>

            <div className="pk-sidebar-nav">
                <div className="pk-nav-section">Menu</div>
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
                <span>Verifikasi Wajah</span>
            </Link>
            <Link
                href="/leaves"
                onClick={() => setMobileOpen(false)}
                className={`pk-sidebar-link ${activePath === '/leaves' ? 'active' : ''}`}
            >
                <CheckSquare size={17} />
                <span>Cuti &amp; Izin</span>
            </Link>

            {(hasPerm(user, 'hrd.dashboard') || hasPerm(user, 'hrd.leaves') || hasPerm(user, 'hrd.schedules')) && (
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

                <div className="pk-nav-section">Settings</div>
                <Link
                    href="/personalization"
                    onClick={() => setMobileOpen(false)}
                    className={`pk-sidebar-link ${activePath === '/personalization' ? 'active' : ''}`}
                >
                    <Palette size={17} />
                    <span>Profil &amp; Personalisasi</span>
                </Link>
            </div>

            <div className="flex-shrink-0 pt-3 mt-2 border-top">
                <Link
                    href="/personalization"
                    onClick={() => setMobileOpen(false)}
                    className="d-flex align-items-center gap-2 p-2 rounded-3 mb-2 text-decoration-none"
                    style={{ background: 'var(--pk-surface-subtle)', color: 'var(--pk-text)' }}
                    title="Edit Profil & Personalisasi"
                >
                    <div
                        className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
                        style={{ width: 34, height: 34, background: 'var(--pk-accent)', fontSize: '0.8rem' }}
                    >
                        {(user?.name || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-grow-1">
                        <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>{user?.name}</div>
                        <div className="text-truncate" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                            {user?.employee_code || user?.email}
                        </div>
                    </div>
                </Link>
                <form onSubmit={handleLogout}>
                    <button type="submit" className="btn btn-outline-secondary btn-sm w-100 d-flex align-items-center justify-content-center gap-2">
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
                style={{ width: 272, visibility: mobileOpen ? 'visible' : 'hidden', background: 'var(--pk-sidebar-bg)' }}
                tabIndex={-1}
            >
                <div className="offcanvas-body p-3 d-flex flex-column h-100">{navContent}</div>
            </div>

            <div className="pk-main">
                <header className="pk-topbar">
                    <div className="d-flex align-items-center gap-2">
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm d-lg-none"
                            aria-label="Toggle Menu"
                            onClick={() => setMobileOpen(true)}
                        >
                            <Menu size={18} />
                        </button>
                        <h1 className="h6 mb-0 fw-bold">{title}</h1>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        <span className="pk-badge-soft pk-badge-neutral d-none d-sm-inline-flex">
                            {user?.department?.name || 'Umum'}
                        </span>
                        <span className="pk-badge-soft pk-badge-accent">
                            {user?.role?.name || 'User'}
                        </span>
                    </div>
                </header>

                <main className="pk-content container-fluid">
                    {flash?.success && (
                        <div className="alert alert-success alert-dismissible fade show rounded-3" role="alert">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="alert alert-danger alert-dismissible fade show rounded-3" role="alert">
                            {flash.error}
                        </div>
                    )}

                    {children}
                </main>
            </div>
        </div>
    );
}
