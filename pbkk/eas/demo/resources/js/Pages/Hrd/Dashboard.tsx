import React, { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import L from 'leaflet';
import { AlertTriangle, Download, Eye, MapPin, Users } from 'lucide-react';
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

export default function HrdDashboard({
    filters,
    stats,
    todayAttendances,
    missingStaff,
    onLeaveStaff,
    periodAttendances,
    staffSummary,
    recentAuditLogs,
}: Props) {
    const [startDate, setStartDate] = useState(filters.start_date);
    const [endDate, setEndDate] = useState(filters.end_date);
    const [selectedDetail, setSelectedDetail] = useState<WorkAttendance | null>(null);
    const mapRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!mapRef.current) return;
        const map = L.map(mapRef.current).setView([-7.2801154, 112.79733], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        const coords: [number, number][] = [];
        periodAttendances.slice(0, 20).forEach((att) => {
            if (att.latitude !== null && att.longitude !== null) {
                coords.push([att.latitude, att.longitude]);
                L.circleMarker([att.latitude, att.longitude], {
                    radius: 8,
                    color: '#ffffff',
                    weight: 2,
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
            map.fitBounds(coords, { padding: [30, 30], maxZoom: 15 });
        }

        return () => {
            map.remove();
        };
    }, [periodAttendances]);

    const applyFilters = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/hrd/dashboard', { start_date: startDate, end_date: endDate }, { preserveState: true });
    };

    const handleQuickStatus = (attId: number, status: string, clearSuspicious = false) => {
        router.post(`/hrd/attendances/${attId}/status`, {
            status,
            clear_suspicious: clearSuspicious,
        });
    };

    return (
        <AppLayout title="Dashboard Monitoring HRD" activePath="/hrd/dashboard">
            <Head title="Dashboard HRD" />

            {/* Filter Periode & Tombol Export */}
            <div className="pk-card p-3 mb-4">
                <form onSubmit={applyFilters} className="row g-2 align-items-end">
                    <div className="col-12 col-sm-4 col-md-3">
                        <label className="form-label small fw-semibold mb-1">Dari Tanggal</label>
                        <input type="date" className="form-control form-control-sm" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </div>
                    <div className="col-12 col-sm-4 col-md-3">
                        <label className="form-label small fw-semibold mb-1">Sampai Tanggal</label>
                        <input type="date" className="form-control form-control-sm" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                    </div>
                    <div className="col-auto">
                        <button type="submit" className="btn pk-btn-primary btn-sm px-3">Terapkan Filter</button>
                    </div>
                    <div className="col-auto ms-md-auto">
                        <a
                            href={`/hrd/export-csv?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`}
                            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                        >
                            <Download size={14} /> Export Rekap CSV
                        </a>
                    </div>
                </form>
            </div>

            {/* 4 KPI Cards */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-card p-3 h-100">
                        <div className="small fw-semibold" style={{ color: 'var(--pk-muted)' }}>Hadir Hari Ini</div>
                        <div className="fs-3 fw-bold tabular-nums mt-1">{stats.today_present}</div>
                        <div className="small" style={{ color: 'var(--pk-muted)' }}>{stats.today_late} terlambat · {stats.period_wfo} WFO</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-card p-3 h-100">
                        <div className="small fw-semibold" style={{ color: 'var(--pk-muted)' }}>Belum Presensi</div>
                        <div className="fs-3 fw-bold tabular-nums mt-1">{stats.today_missing}</div>
                        <div className="small" style={{ color: 'var(--pk-muted)' }}>Karyawan aktif belum clock-in</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-card p-3 h-100">
                        <div className="small fw-semibold" style={{ color: 'var(--pk-muted)' }}>Sedang Cuti</div>
                        <div className="fs-3 fw-bold tabular-nums mt-1">{stats.today_leave}</div>
                        <div className="small" style={{ color: 'var(--pk-muted)' }}>Izin / Cuti disetujui</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-card p-3 h-100">
                        <div className="small fw-semibold text-danger d-flex align-items-center gap-1">
                            <AlertTriangle size={14} /> Anomali GPS
                        </div>
                        <div className="fs-3 fw-bold tabular-nums mt-1 text-danger">{stats.period_suspicious}</div>
                        <div className="small" style={{ color: 'var(--pk-muted)' }}>Perlu verifikasi IP / Lokasi HRD</div>
                    </div>
                </div>
            </div>

            {/* Peta Sebaran OpenStreetMap + Belum Presensi / Cuti */}
            <div className="row g-4 mb-4">
                <div className="col-12 col-xl-7">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <h2 className="h6 fw-bold mb-1 d-flex align-items-center gap-2">
                            <MapPin size={17} style={{ color: 'var(--pk-accent)' }} /> Peta Sebaran Titik Presensi (OpenStreetMap)
                        </h2>
                        <p className="mb-3" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Hijau = WFO · Kuning = WFA · Merah = Anomali Lokasi/IP
                        </p>
                        <div ref={mapRef} className="pk-map-box" style={{ height: 300 }} />
                    </div>
                </div>

                <div className="col-12 col-xl-5 d-flex flex-column gap-3">
                    <div className="pk-card p-3">
                        <h3 className="h6 fw-bold mb-2 d-flex align-items-center gap-2">
                            <Users size={16} /> Belum Presensi Hari Ini ({missingStaff.length})
                        </h3>
                        <div className="d-flex flex-column gap-2" style={{ maxHeight: 140, overflowY: 'auto' }}>
                            {missingStaff.length === 0 ? (
                                <div className="small" style={{ color: 'var(--pk-muted)' }}>Semua karyawan aktif sudah presensi / cuti.</div>
                            ) : (
                                missingStaff.map((s) => (
                                    <div key={s.id} className="d-flex justify-content-between align-items-center p-2 rounded-2" style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.82rem' }}>
                                        <span><strong>{s.name}</strong> ({s.employee_code})</span>
                                        <span className="pk-badge-soft pk-badge-neutral">{s.role?.name}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="pk-card p-3 flex-grow-1">
                        <h3 className="h6 fw-bold mb-2">Log Audit Sistem Terbaru</h3>
                        <div className="d-flex flex-column gap-2" style={{ maxHeight: 140, overflowY: 'auto', fontSize: '0.78rem' }}>
                            {recentAuditLogs.map((l) => (
                                <div key={l.id} className="border-bottom pb-1">
                                    <strong>{l.action}</strong> — {l.description}
                                    <div style={{ color: 'var(--pk-muted)', fontSize: '0.7rem' }}>{l.actor?.name || 'System'}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabel Catatan Presensi Periode */}
            <div className="pk-card p-3 p-md-4 mb-4">
                <h2 className="h6 fw-bold mb-3">Log Kehadiran Periode ({filters.start_date} s/d {filters.end_date})</h2>
                <div className="table-responsive">
                    <table className="table align-middle mb-0" style={{ fontSize: '0.84rem' }}>
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Karyawan</th>
                                <th>Masuk / Pulang</th>
                                <th>Mode &amp; Face</th>
                                <th>Status</th>
                                <th>Aksi HRD</th>
                            </tr>
                        </thead>
                        <tbody>
                            {periodAttendances.map((att) => (
                                <tr key={att.id}>
                                    <td className="tabular-nums">{att.date}</td>
                                    <td>
                                        <div className="fw-semibold">{att.user?.name}</div>
                                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>{att.user?.role?.name}</div>
                                    </td>
                                    <td className="tabular-nums">
                                        {att.clock_in_at ? new Date(att.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                        {' / '}
                                        {att.clock_out_at ? new Date(att.clock_out_at).toLocaleTimeString('id-ID') : '-'}
                                    </td>
                                    <td>
                                        <span className={`pk-badge-soft ${att.work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                            {att.work_type}
                                        </span>
                                        <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                            Wajah: {att.face_confidence ? `${att.face_confidence}%` : '-'}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`pk-badge-soft ${att.status === 'Hadir' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                            {att.status}
                                        </span>
                                        {att.is_location_suspicious && (
                                            <div className="pk-badge-soft pk-badge-danger mt-1">Anomali GPS</div>
                                        )}
                                    </td>
                                    <td>
                                        <div className="d-flex flex-wrap gap-1">
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                                                onClick={() => setSelectedDetail(att)}
                                            >
                                                <Eye size={13} /> Peta
                                            </button>
                                            {att.is_location_suspicious && (
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-success btn-sm"
                                                    onClick={() => handleQuickStatus(att.id, 'Hadir', true)}
                                                >
                                                    Verifikasi Aman
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Ringkasan Jam Kerja per Karyawan */}
            <div className="pk-card p-3 p-md-4">
                <h2 className="h6 fw-bold mb-3">Rekap Total Jam Kerja per Karyawan</h2>
                <div className="table-responsive">
                    <table className="table align-middle mb-0" style={{ fontSize: '0.84rem' }}>
                        <thead>
                            <tr>
                                <th>Karyawan</th>
                                <th>Departemen</th>
                                <th>Hari Hadir</th>
                                <th>Total Jam</th>
                                <th>Terlambat</th>
                                <th>WFO / WFA</th>
                                <th>Anomali GPS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staffSummary.map((row) => (
                                <tr key={row.user_id}>
                                    <td><strong>{row.name}</strong> <small style={{ color: 'var(--pk-muted)' }}>({row.employee_code})</small></td>
                                    <td>{row.department}</td>
                                    <td className="tabular-nums">{row.total_days}</td>
                                    <td className="tabular-nums fw-bold">{row.total_hours_label}</td>
                                    <td className="tabular-nums">{row.late_count}</td>
                                    <td className="tabular-nums">{row.wfo_count} / {row.wfa_count}</td>
                                    <td>
                                        {row.suspicious_count > 0 ? (
                                            <span className="pk-badge-soft pk-badge-danger">{row.suspicious_count}x</span>
                                        ) : (
                                            <span className="pk-badge-soft pk-badge-success">Bersih</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <AttendanceDetailModal attendance={selectedDetail} onClose={() => setSelectedDetail(null)} />
        </AppLayout>
    );
}
