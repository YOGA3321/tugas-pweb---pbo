import React, { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Building2, Calendar, CheckCircle2, Clock, Play, Send, ShieldCheck, Timer } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { OvertimeRequest, WorkAttendance } from '@/types';

const STATUS_LABELS: Record<string, string> = {
    pending: 'Menunggu ACC HRD',
    approved: 'Disetujui (WFO)',
    rejected: 'Ditolak',
    completed: 'Selesai',
    missed_checkout: 'Tidak Presensi Pulang',
};

const STATUS_BADGE: Record<string, string> = {
    pending: 'pk-badge-warning',
    approved: 'pk-badge-accent',
    rejected: 'pk-badge-danger',
    completed: 'pk-badge-success',
    missed_checkout: 'pk-badge-danger',
};

export default function OvertimeIndex({
    overtimes,
    todayOvertime,
    todayAttendance,
    todayDate,
}: {
    overtimes: OvertimeRequest[];
    todayOvertime: OvertimeRequest | null;
    todayAttendance: WorkAttendance | null;
    todayDate: string;
}) {
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'completed' | 'rejected'>('all');

    const { data, setData, post, processing, errors, reset } = useForm({
        overtime_date: todayDate,
        planned_start_time: '17:30',
        planned_end_time: '20:00',
        reason: '',
    });

    const summary = useMemo(() => {
        const totalMins = overtimes
            .filter((o) => o.status === 'completed')
            .reduce((acc, o) => acc + (o.overtime_minutes || 0), 0);
        return {
            pending: overtimes.filter((o) => o.status === 'pending').length,
            approved: overtimes.filter((o) => o.status === 'approved').length,
            completed: overtimes.filter((o) => o.status === 'completed').length,
            totalHoursLabel: `${Math.floor(totalMins / 60)}j ${totalMins % 60}m`,
        };
    }, [overtimes]);

    const filteredOvertimes = useMemo(() => {
        if (statusFilter === 'all') return overtimes;
        return overtimes.filter((o) => o.status === statusFilter);
    }, [overtimes, statusFilter]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/overtimes', {
            onSuccess: () => reset('reason'),
        });
    };

    return (
        <AppLayout
            title="Lembur Kerja (WFO)"
            subtitle="Ajukan atau pantau penugasan lembur dari HRD — wajib ACC dan wajib di area kantor (WFO)"
            activePath="/overtimes"
        >
            <Head title="Lembur WFO" />

            {/* Kebijakan Anti-Lembur Fiktif Banner */}
            <div className="pk-banner pk-banner-info mb-4">
                <div className="d-flex align-items-center gap-3">
                    <span className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                        <ShieldCheck size={17} />
                    </span>
                    <div>
                        <div className="fw-semibold">Aturan Lembur Aman (WFO Only &amp; ACC HRD)</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--pk-muted)' }}>
                            Tidak ada lembur dadakan. Lembur wajib disetujui atau ditugaskan oleh HRD/Admin, hanya boleh dimulai di radius kantor (WFO), dan cukup 1x scan wajah untuk otomatis menutup shift reguler Anda.
                        </div>
                    </div>
                </div>
            </div>

            {todayOvertime && (
                <div className="pk-card p-3 p-md-4 mb-4" style={{ borderLeft: '4px solid var(--pk-accent)' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <div>
                            <div className="d-flex align-items-center gap-2 mb-1">
                                <span className="pk-badge-soft pk-badge-accent">
                                    <Building2 size={12} /> Jadwal Lembur Hari Ini Disetujui (WFO)
                                </span>
                                <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                    {todayOvertime.planned_start_time.slice(0, 5)} – {todayOvertime.planned_end_time.slice(0, 5)}
                                </span>
                            </div>
                            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
                                {todayOvertime.reason}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                {todayOvertime.clock_in_at
                                    ? `Lembur sedang berjalan sejak ${new Date(todayOvertime.clock_in_at).toLocaleTimeString('id-ID')}`
                                    : todayAttendance && !todayAttendance.clock_out_at && !todayAttendance.missed_clock_out
                                    ? 'Anda masih aktif di shift reguler. 1x scan wajah di Presensi Kerja akan otomatis Clock-Out reguler & Clock-In lembur.'
                                    : 'Siap memulai lembur WFO via kamera wajah & GPS OpenStreetMap.'}
                            </div>
                        </div>
                        <Link href="/attendance" className="btn pk-btn-primary btn-sm px-3 py-2 d-inline-flex align-items-center gap-2">
                            <Play size={14} /> Buka Presensi Kerja &amp; Jalankan Lembur
                        </Link>
                    </div>
                </div>
            )}

            {/* KPI Summary */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Menunggu ACC</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning"><Clock size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{summary.pending}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Belum dapat dijalankan</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Disetujui / Aktif</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent"><Timer size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{summary.approved}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Siap presensi WFO</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Lembur Selesai</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success"><CheckCircle2 size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{summary.completed}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Terverifikasi Face + WFO</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Total Jam Lembur</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent"><Calendar size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{summary.totalHoursLabel}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>30 riwayat terbaru</div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* Form Ajukan Lembur */}
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <Send size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Ajukan Permohonan Lembur</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Harus disetujui HRD/Supervisor sebelum mulai
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submit} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Tanggal Lembur</label>
                                <input
                                    type="date"
                                    className={`form-control ${errors.overtime_date ? 'is-invalid' : ''}`}
                                    value={data.overtime_date}
                                    min={todayDate}
                                    onChange={(e) => setData('overtime_date', e.target.value)}
                                    required
                                />
                                {errors.overtime_date && <div className="invalid-feedback">{errors.overtime_date}</div>}
                            </div>

                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Jam Mulai</label>
                                    <input
                                        type="time"
                                        className={`form-control ${errors.planned_start_time ? 'is-invalid' : ''}`}
                                        value={data.planned_start_time}
                                        onChange={(e) => setData('planned_start_time', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Jam Selesai</label>
                                    <input
                                        type="time"
                                        className={`form-control ${errors.planned_end_time ? 'is-invalid' : ''}`}
                                        value={data.planned_end_time}
                                        onChange={(e) => setData('planned_end_time', e.target.value)}
                                        required
                                    />
                                </div>
                                {(errors.planned_start_time || errors.planned_end_time) && (
                                    <div className="invalid-feedback d-block">
                                        {errors.planned_start_time || errors.planned_end_time}
                                    </div>
                                )}
                            </div>

                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label small fw-semibold mb-0">Rencana &amp; Target Output Lembur</label>
                                    <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                        {data.reason.replace(/\s+/g, ' ').trim().length} / min 20 karakter
                                    </span>
                                </div>
                                <textarea
                                    rows={4}
                                    className={`form-control ${errors.reason ? 'is-invalid' : ''}`}
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    placeholder="Jelaskan tugas spesifik yang harus diselesaikan saat lembur di kantor (min 20 karakter)..."
                                    required
                                />
                                {errors.reason && <div className="invalid-feedback d-block">{errors.reason}</div>}
                            </div>

                            <button type="submit" className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={processing}>
                                <Send size={15} />
                                {processing ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan ke HRD'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Daftar Pengajuan & Penugasan Lembur */}
                <div className="col-12 col-xl-8">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                            <div>
                                <h2 className="h6 fw-bold mb-0">Riwayat &amp; Penugasan Lembur ({filteredOvertimes.length})</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Mencakup pengajuan pribadi &amp; penugasan langsung dari HRD
                                </div>
                            </div>
                            <div className="d-flex flex-wrap gap-1">
                                {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map((st) => (
                                    <button
                                        key={st}
                                        type="button"
                                        className={`pk-chip-btn ${statusFilter === st ? 'active' : ''}`}
                                        onClick={() => setStatusFilter(st)}
                                    >
                                        {st === 'all' ? 'Semua' : STATUS_LABELS[st]}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="table-responsive">
                            <table className="table pk-table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Tanggal &amp; Jam</th>
                                        <th>Sumber</th>
                                        <th>Rencana / Realisasi</th>
                                        <th>Durasi</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOvertimes.length === 0 ? (
                                        <tr>
                                            <td colSpan={5}>
                                                <div className="pk-empty-state py-4">
                                                    <div className="pk-empty-icon"><Timer size={22} /></div>
                                                    <div className="small fw-semibold">Belum ada data pengajuan atau penugasan lembur.</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredOvertimes.map((item) => (
                                            <tr key={item.id}>
                                                <td className="tabular-nums">
                                                    <div className="fw-semibold">{item.overtime_date}</div>
                                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                                        {item.planned_start_time.slice(0, 5)} – {item.planned_end_time.slice(0, 5)}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={`pk-badge-soft ${item.source === 'hrd_assigned' ? 'pk-badge-accent' : 'pk-badge-neutral'}`}>
                                                        {item.source === 'hrd_assigned' ? 'Ditugaskan HRD' : 'Pengajuan Sendiri'}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: 260 }}>
                                                    <div className="small">{item.reason}</div>
                                                    {item.realisasi_description && (
                                                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-success-ink)' }}>
                                                            Realisasi: {item.realisasi_description}
                                                        </div>
                                                    )}
                                                    {item.review_note && (
                                                        <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                            Catatan HRD: {item.review_note}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="tabular-nums fw-medium">{item.duration_label}</td>
                                                <td>
                                                    <span className={`pk-badge-soft ${STATUS_BADGE[item.status] || 'pk-badge-neutral'}`}>
                                                        {STATUS_LABELS[item.status] || item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
