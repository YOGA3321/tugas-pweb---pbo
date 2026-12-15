import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import L from 'leaflet';
import {
    Activity,
    AlertTriangle,
    CalendarOff,
    CheckCircle2,
    Download,
    Eye,
    Filter,
    MapPin,
    Search,
    ShieldCheck,
    UserCheck,
    UserX,
    Users,
} from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import AttendanceDetailModal from '@/Components/AttendanceDetailModal';
import type { WorkAttendance } from '@/types';

interface Props {
    filters: { start_date: string; end_date: string };
    stats: {
        today_present: number;
        today_late: number;
        today_leave: number;
        today_missing: number;
        period_suspicious: number;
        period_wfo: number;
        period_wfa: number;
    };
    todayAttendances: WorkAttendance[];
    missingStaff: { id: number; name: string; email: string; employee_code?: string; role?: { name: string } }[];
    onLeaveStaff: { id: number; name: string; employee_code?: string; role?: { name: string } }[];
    periodAttendances: WorkAttendance[];
    staffSummary: {
        user_id: number;
        name: string;
        employee_code?: string;
        role: string;
        department: string;
        total_days: number;
        total_hours_label: string;
        late_count: number;
        suspicious_count: number;
        wfo_count: number;
        wfa_count: number;
    }[];
    recentAuditLogs: { id: number; action: string; description: string; created_at: string; actor?: { name: string } | null }[];
}

function getInitials(name?: string | null): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
}

function toIsoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function HrdDashboard({
    filters,
    stats,
    missingStaff,
    onLeaveStaff,
    periodAttendances,
    staffSummary,
    recentAuditLogs,
}: Props) {
    const [startDate, setStartDate] = useState(filters.start_date);
    const [endDate, setEndDate] = useState(filters.end_date);
    const [selectedDetail, setSelectedDetail] = useState<WorkAttendance | null>(null);
    const [rightTab, setRightTab] = useState<'missing' | 'leave' | 'audit'>('missing');
    const [logSearch, setLogSearch] = useState('');
    const [logFilter, setLogFilter] = useState<'ALL' | 'WFO' | 'WFA' | 'SUSPICIOUS'>('ALL');
    const mapRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!mapRef.current) return;
        const map = L.map(mapRef.current).setView([-7.2801154, 112.79733], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        const coords: [number, number][] = [];
        periodAttendances.slice(0, 25).forEach((att) => {
            if (att.latitude !== null && att.longitude !== null) {
                coords.push([att.latitude, att.longitude]);
                L.circleMarker([att.latitude, att.longitude], {
                    radius: 8,
                    color: '#ffffff',
                    weight: 2.5,
                    fillColor: att.is_location_suspicious ? '#dc2626' : att.work_type === 'WFO' ? '#16a34a' : '#d97706',
                    fillOpacity: 1,
                })
                    .addTo(map)
                    .bindPopup(
                        `<strong>${att.user?.name || '-'}</strong><br/>${att.date} · ${att.work_type} (${att.status})`
                    );
            }
        });

        if (coords.length > 0) {
            map.fitBounds(coords, { padding: [32, 32], maxZoom: 15 });
        }

        const timer = setTimeout(() => map.invalidateSize(), 220);

        return () => {
            clearTimeout(timer);
            map.remove();
        };
    }, [periodAttendances]);

    const applyRange = (nextStart: string, nextEnd: string) => {
        setStartDate(nextStart);
        setEndDate(nextEnd);
        router.get('/hrd/dashboard', { start_date: nextStart, end_date: nextEnd }, { preserveState: true });
    };

    const applyFilters = (e: React.FormEvent) => {
        e.preventDefault();
        applyRange(startDate, endDate);
    };

    const applyPreset = (preset: 'today' | '7d' | 'month') => {
        const now = new Date();
        const end = toIsoDate(now);
        if (preset === 'today') {
            applyRange(end, end);
        } else if (preset === '7d') {
            const s = new Date(now);
            s.setDate(s.getDate() - 6);
            applyRange(toIsoDate(s), end);
        } else {
            const s = new Date(now.getFullYear(), now.getMonth(), 1);
            applyRange(toIsoDate(s), end);
        }
    };

    const handleQuickStatus = (attId: number, status: string, clearSuspicious = false) => {
        router.post(`/hrd/attendances/${attId}/status`, {
            status,
            clear_suspicious: clearSuspicious,
        });
    };

    const filteredLogs = useMemo(() => {
        return periodAttendances.filter((att) => {
            if (logFilter === 'WFO' && att.work_type !== 'WFO') return false;
            if (logFilter === 'WFA' && att.work_type !== 'WFA') return false;
            if (logFilter === 'SUSPICIOUS' && !att.is_location_suspicious) return false;
            if (logSearch.trim()) {
                const q = logSearch.toLowerCase();
                const text = `${att.date} ${att.user?.name || ''} ${att.user?.role?.name || ''} ${att.status} ${att.work_type}`.toLowerCase();
                if (!text.includes(q)) return false;
            }
            return true;
        });
    }, [periodAttendances, logFilter, logSearch]);

    const totalWorkforceToday = Math.max(1, stats.today_present + stats.today_leave + stats.today_missing);
    const presentPct = Math.round((stats.today_present / totalWorkforceToday) * 100);
    const leavePct = Math.round((stats.today_leave / totalWorkforceToday) * 100);
    const missingPct = Math.max(0, 100 - presentPct - leavePct);

    const totalPeriodMode = Math.max(1, stats.period_wfo + stats.period_wfa);
    const wfoPct = Math.round((stats.period_wfo / totalPeriodMode) * 100);
    const wfaPct = Math.max(0, 100 - wfoPct);

    return (
        <AppLayout
            title="Dashboard Monitoring HRD"
            subtitle="Pantau kehadiran live, sebaran lokasi OpenStreetMap, anomali GPS, dan rekap jam kerja"
            activePath="/hrd/dashboard"
        >
            <Head title="Dashboard HRD" />

            {/* Filter Toolbar + Quick Presets + Export */}
            <div className="pk-card p-3 mb-4">
                <form onSubmit={applyFilters} className="row g-2 align-items-end">
                    <div className="col-12 col-sm-6 col-md-auto">
                        <label className="form-label small fw-semibold mb-1">Dari Tanggal</label>
                        <input
                            type="date"
                            className="form-control form-control-sm"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="col-12 col-sm-6 col-md-auto">
                        <label className="form-label small fw-semibold mb-1">Sampai Tanggal</label>
                        <input
                            type="date"
                            className="form-control form-control-sm"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <div className="col-auto">
                        <button type="submit" className="btn pk-btn-primary btn-sm px-3 d-inline-flex align-items-center gap-1">
                            <Filter size={13} /> Terapkan
                        </button>
                    </div>
                    <div className="col-auto d-flex flex-wrap gap-1 align-items-center">
                        <button type="button" className="pk-chip-btn" onClick={() => applyPreset('today')}>Hari Ini</button>
                        <button type="button" className="pk-chip-btn" onClick={() => applyPreset('7d')}>7 Hari</button>
                        <button type="button" className="pk-chip-btn" onClick={() => applyPreset('month')}>Bulan Ini</button>
                    </div>
                    <div className="col-auto ms-xl-auto">
                        <a
                            href={`/hrd/export-csv?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`}
                            className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-2 px-3"
                        >
                            <Download size={14} /> Export Rekap CSV
                        </a>
                    </div>
                </form>
            </div>

            {/* 4 Executive KPI Cards */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Hadir Hari Ini</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success">
                                <UserCheck size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.today_present}</div>
                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                            {stats.today_late} terlambat · {presentPct}% dari tim aktif
                        </div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Belum Presensi</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning">
                                <UserX size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.today_missing}</div>
                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                            Karyawan aktif belum clock-in
                        </div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Sedang Cuti</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                <CalendarOff size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.today_leave}</div>
                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                            Izin / cuti disetujui aktif
                        </div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label" style={{ color: stats.period_suspicious > 0 ? 'var(--pk-danger-ink)' : undefined }}>
                                Anomali GPS
                            </span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-danger">
                                <AlertTriangle size={16} />
                            </span>
                        </div>
                        <div
                            className="pk-kpi-value tabular-nums"
                            style={{ color: stats.period_suspicious > 0 ? 'var(--pk-danger)' : 'var(--pk-text)' }}
                        >
                            {stats.period_suspicious}
                        </div>
                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                            {stats.period_suspicious > 0 ? 'Perlu verifikasi IP/lokasi HRD' : 'Semua lokasi aman'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Lightweight Visual Distribution Analytics */}
            <div className="row g-3 mb-4">
                <div className="col-12 col-lg-6">
                    <div className="pk-card p-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="small fw-bold">Komposisi Kehadiran Hari Ini</span>
                            <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                {stats.today_present} Hadir · {stats.today_leave} Cuti · {stats.today_missing} Belum
                            </span>
                        </div>
                        <div className="pk-stacked-bar mb-2">
                            <div style={{ width: `${presentPct}%`, backgroundColor: 'var(--pk-success)' }} title={`Hadir ${presentPct}%`} />
                            <div style={{ width: `${leavePct}%`, backgroundColor: 'var(--pk-accent)' }} title={`Cuti ${leavePct}%`} />
                            <div style={{ width: `${missingPct}%`, backgroundColor: 'var(--pk-warning)' }} title={`Belum ${missingPct}%`} />
                        </div>
                        <div className="d-flex flex-wrap gap-3" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="pk-dot" style={{ backgroundColor: 'var(--pk-success)' }} /> Hadir ({presentPct}%)
                            </span>
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="pk-dot" style={{ backgroundColor: 'var(--pk-accent)' }} /> Cuti ({leavePct}%)
                            </span>
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="pk-dot" style={{ backgroundColor: 'var(--pk-warning)' }} /> Belum Presensi ({missingPct}%)
                            </span>
                        </div>
                    </div>
                </div>

                <div className="col-12 col-lg-6">
                    <div className="pk-card p-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="small fw-bold">Rasio Mode Kerja Periode (WFO vs WFA)</span>
                            <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                {stats.period_wfo} WFO · {stats.period_wfa} WFA
                            </span>
                        </div>
                        <div className="pk-stacked-bar mb-2">
                            <div style={{ width: `${wfoPct}%`, backgroundColor: 'var(--pk-accent)' }} title={`WFO ${wfoPct}%`} />
                            <div style={{ width: `${wfaPct}%`, backgroundColor: 'var(--pk-warning)' }} title={`WFA ${wfaPct}%`} />
                        </div>
                        <div className="d-flex flex-wrap gap-3" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="pk-dot" style={{ backgroundColor: 'var(--pk-accent)' }} /> Work From Office ({wfoPct}%)
                            </span>
                            <span className="d-inline-flex align-items-center gap-1">
                                <span className="pk-dot" style={{ backgroundColor: 'var(--pk-warning)' }} /> Work From Anywhere ({wfaPct}%)
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Peta Sebaran OpenStreetMap + Tabbed Status & Audit Feed */}
            <div className="row g-4 mb-4">
                <div className="col-12 col-xl-7">
                    <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column">
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                            <div className="d-flex align-items-start gap-2">
                                <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <MapPin size={17} />
                                </div>
                                <div>
                                    <h2 className="h6 fw-bold mb-0">Peta Sebaran Titik Presensi</h2>
                                    <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                        Visualisasi 25 titik kehadiran terbaru pada periode terpilih
                                    </div>
                                </div>
                            </div>
                            <div className="d-flex flex-wrap gap-2" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                <span className="d-inline-flex align-items-center gap-1">
                                    <span className="pk-dot" style={{ backgroundColor: '#16a34a' }} /> WFO
                                </span>
                                <span className="d-inline-flex align-items-center gap-1">
                                    <span className="pk-dot" style={{ backgroundColor: '#d97706' }} /> WFA
                                </span>
                                <span className="d-inline-flex align-items-center gap-1">
                                    <span className="pk-dot" style={{ backgroundColor: '#dc2626' }} /> Anomali
                                </span>
                            </div>
                        </div>
                        <div ref={mapRef} className="pk-map-box flex-grow-1" style={{ minHeight: 310 }} />
                    </div>
                </div>

                <div className="col-12 col-xl-5">
                    <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column">
                        <div className="d-flex flex-wrap gap-1 mb-3 pb-2" style={{ borderBottom: '1px solid var(--pk-border)' }}>
                            <button
                                type="button"
                                className={`pk-chip-btn ${rightTab === 'missing' ? 'active' : ''}`}
                                onClick={() => setRightTab('missing')}
                            >
                                <Users size={13} /> Belum Presensi ({missingStaff.length})
                            </button>
                            <button
                                type="button"
                                className={`pk-chip-btn ${rightTab === 'leave' ? 'active' : ''}`}
                                onClick={() => setRightTab('leave')}
                            >
                                <CalendarOff size={13} /> Cuti ({onLeaveStaff.length})
                            </button>
                            <button
                                type="button"
                                className={`pk-chip-btn ${rightTab === 'audit' ? 'active' : ''}`}
                                onClick={() => setRightTab('audit')}
                            >
                                <Activity size={13} /> Log Audit ({recentAuditLogs.length})
                            </button>
                        </div>

                        <div className="flex-grow-1 overflow-y-auto" style={{ maxHeight: 300 }}>
                            {rightTab === 'missing' && (
                                <div className="d-flex flex-column gap-2">
                                    {missingStaff.length === 0 ? (
                                        <div className="pk-empty-state py-4">
                                            <div className="pk-empty-icon">
                                                <CheckCircle2 size={22} />
                                            </div>
                                            <div className="small fw-semibold">Semua karyawan aktif sudah presensi atau cuti.</div>
                                        </div>
                                    ) : (
                                        missingStaff.map((s) => (
                                            <div
                                                key={s.id}
                                                className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3"
                                                style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                                            >
                                                <div className="d-flex align-items-center gap-2 min-w-0">
                                                    <div className="pk-avatar" style={{ width: 30, height: 30, fontSize: '0.72rem' }}>
                                                        {getInitials(s.name)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>{s.name}</div>
                                                        <div className="tabular-nums text-truncate" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                                            {s.employee_code}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="pk-badge-soft pk-badge-neutral">{s.role?.name}</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}

                            {rightTab === 'leave' && (
                                <div className="d-flex flex-column gap-2">
                                    {onLeaveStaff.length === 0 ? (
                                        <div className="pk-empty-state py-4">
                                            <div className="pk-empty-icon">
                                                <CalendarOff size={22} />
                                            </div>
                                            <div className="small fw-semibold">Tidak ada karyawan yang sedang cuti hari ini.</div>
                                        </div>
                                    ) : (
                                        onLeaveStaff.map((s) => (
                                            <div
                                                key={s.id}
                                                className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3"
                                                style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                                            >
                                                <div className="d-flex align-items-center gap-2">
                                                    <div className="pk-avatar" style={{ width: 30, height: 30, fontSize: '0.72rem' }}>
                                                        {getInitials(s.name)}
                                                    </div>
                                                    <div>
                                                        <div className="fw-semibold" style={{ fontSize: '0.82rem' }}>{s.name}</div>
                                                        <div className="tabular-nums" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                                            {s.employee_code}
                                                        </div>
                                                    </div>
                                                </div>
                                                <span className="pk-badge-soft pk-badge-accent">Sedang Cuti</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}

                            {rightTab === 'audit' && (
                                <div className="d-flex flex-column gap-2">
                                    {recentAuditLogs.length === 0 ? (
                                        <div className="pk-empty-state py-4">
                                            <div className="small">Belum ada log audit terbaru.</div>
                                        </div>
                                    ) : (
                                        recentAuditLogs.map((l) => (
                                            <div
                                                key={l.id}
                                                className="p-2 px-3 rounded-3"
                                                style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.79rem' }}
                                            >
                                                <div className="d-flex justify-content-between align-items-center mb-1">
                                                    <span className="pk-badge-soft pk-badge-accent" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                                                        {l.action}
                                                    </span>
                                                    <span style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>
                                                        {l.actor?.name || 'System'}
                                                    </span>
                                                </div>
                                                <div style={{ color: 'var(--pk-text-secondary)' }}>{l.description}</div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabel Catatan Presensi Periode */}
            <div className="pk-card p-3 p-md-4 mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <div>
                        <h2 className="h6 fw-bold mb-0">Log Kehadiran Periode</h2>
                        <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            {filters.start_date} s/d {filters.end_date} · {filteredLogs.length} catatan ditampilkan
                        </div>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <div className="input-group input-group-sm" style={{ width: 210 }}>
                            <span className="input-group-text">
                                <Search size={13} />
                            </span>
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Cari karyawan / status..."
                                value={logSearch}
                                onChange={(e) => setLogSearch(e.target.value)}
                            />
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                            {(['ALL', 'WFO', 'WFA', 'SUSPICIOUS'] as const).map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    className={`pk-chip-btn ${logFilter === f ? 'active' : ''}`}
                                    onClick={() => setLogFilter(f)}
                                >
                                    {f === 'ALL' ? 'Semua' : f === 'SUSPICIOUS' ? 'Anomali' : f}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table pk-table align-middle">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Karyawan</th>
                                <th>Masuk / Pulang</th>
                                <th>Mode &amp; Wajah</th>
                                <th>Status</th>
                                <th className="text-end">Aksi HRD</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLogs.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className="pk-empty-state">
                                            <div className="pk-empty-icon">
                                                <MapPin size={22} />
                                            </div>
                                            <div className="fw-semibold mb-1" style={{ color: 'var(--pk-text)' }}>
                                                Belum ada log kehadiran pada filter ini
                                            </div>
                                            <div style={{ fontSize: '0.8rem' }}>Ubah rentang tanggal atau reset filter untuk melihat data lain.</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredLogs.map((att) => (
                                    <tr key={att.id}>
                                        <td className="tabular-nums fw-semibold">{att.date}</td>
                                        <td>
                                            <div className="d-flex align-items-center gap-2">
                                                <div className="pk-avatar" style={{ width: 32, height: 32, fontSize: '0.74rem' }}>
                                                    {getInitials(att.user?.name)}
                                                </div>
                                                <div>
                                                    <div className="fw-semibold">{att.user?.name}</div>
                                                    <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>{att.user?.role?.name}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="tabular-nums">
                                            {att.clock_in_at ? new Date(att.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                            <span className="mx-1" style={{ color: 'var(--pk-muted)' }}>→</span>
                                            {att.clock_out_at ? new Date(att.clock_out_at).toLocaleTimeString('id-ID') : 'Aktif'}
                                        </td>
                                        <td>
                                            <div className="d-flex align-items-center gap-1 flex-wrap">
                                                <span className={`pk-badge-soft ${att.work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                    {att.work_type}
                                                </span>
                                                <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                                    Face {att.face_confidence ? `${att.face_confidence}%` : '-'}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap gap-1">
                                                <span className={`pk-badge-soft ${att.status === 'Hadir' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                    {att.status}
                                                </span>
                                                {att.is_location_suspicious && (
                                                    <span className="pk-badge-soft pk-badge-danger">Anomali GPS</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="text-end">
                                            <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                                                <button
                                                    type="button"
                                                    className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-1"
                                                    onClick={() => setSelectedDetail(att)}
                                                >
                                                    <Eye size={13} /> Detail
                                                </button>
                                                {att.is_location_suspicious && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1"
                                                        onClick={() => handleQuickStatus(att.id, 'Hadir', true)}
                                                    >
                                                        <ShieldCheck size={13} /> Verifikasi
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Ringkasan Jam Kerja per Karyawan */}
            <div className="pk-card p-3 p-md-4">
                <div className="mb-3">
                    <h2 className="h6 fw-bold mb-0">Rekap Total Jam Kerja per Karyawan</h2>
                    <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                        Akumulasi kehadiran, keterlambatan, dan status lokasi periode aktif
                    </div>
                </div>
                <div className="table-responsive">
                    <table className="table pk-table align-middle">
                        <thead>
                            <tr>
                                <th>Karyawan</th>
                                <th>Departemen</th>
                                <th>Hari Hadir</th>
                                <th>Total Jam</th>
                                <th>Terlambat</th>
                                <th>WFO / WFA</th>
                                <th>Keamanan GPS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staffSummary.length === 0 ? (
                                <tr>
                                    <td colSpan={7}>
                                        <div className="pk-empty-state py-4">
                                            <div className="small">Belum ada data rekap pada periode terpilih.</div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                staffSummary.map((row) => (
                                    <tr key={row.user_id}>
                                        <td>
                                            <div className="d-flex align-items-center gap-2">
                                                <div className="pk-avatar" style={{ width: 32, height: 32, fontSize: '0.74rem' }}>
                                                    {getInitials(row.name)}
                                                </div>
                                                <div>
                                                    <div className="fw-semibold">{row.name}</div>
                                                    <div className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                                        {row.employee_code} · {row.role}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{row.department}</td>
                                        <td className="tabular-nums fw-semibold">{row.total_days} hari</td>
                                        <td className="tabular-nums fw-bold">{row.total_hours_label}</td>
                                        <td className="tabular-nums">
                                            {row.late_count > 0 ? (
                                                <span className="pk-badge-soft pk-badge-warning">{row.late_count}x</span>
                                            ) : (
                                                <span className="pk-badge-soft pk-badge-neutral">0</span>
                                            )}
                                        </td>
                                        <td className="tabular-nums">
                                            <span className="fw-semibold">{row.wfo_count}</span>
                                            <span style={{ color: 'var(--pk-muted)' }}> / {row.wfa_count}</span>
                                        </td>
                                        <td>
                                            {row.suspicious_count > 0 ? (
                                                <span className="pk-badge-soft pk-badge-danger">{row.suspicious_count}x Anomali</span>
                                            ) : (
                                                <span className="pk-badge-soft pk-badge-success">Bersih</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <AttendanceDetailModal attendance={selectedDetail} onClose={() => setSelectedDetail(null)} />
        </AppLayout>
    );
}
