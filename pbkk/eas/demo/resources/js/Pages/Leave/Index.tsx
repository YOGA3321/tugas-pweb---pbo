import React, { useMemo, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { CalendarDays, CalendarPlus, CheckCircle2, Clock, FileText, Send } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import SearchableSelect from '@/Components/SearchableSelect';

interface LeaveType {
    id: number;
    name: string;
    default_quota: number;
}

interface QuotaRow {
    id: number;
    total_quota: number;
    used_days: number;
    remaining_days: number;
    leave_type: LeaveType;
}

interface LeaveReq {
    id: number;
    start_date: string;
    end_date: string;
    total_days: number;
    reason: string;
    status: string;
    review_note?: string | null;
    leave_type?: LeaveType;
    reviewer?: { name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
    approved: 'Disetujui',
    pending: 'Menunggu',
    rejected: 'Ditolak',
};

export default function LeaveIndex({
    quotas,
    leaveTypes,
    requests,
    todayDate,
}: {
    quotas: QuotaRow[];
    leaveTypes: LeaveType[];
    requests: LeaveReq[];
    todayDate?: string;
}) {
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

    const { data, setData, post, processing, errors, reset } = useForm({
        leave_type_id: leaveTypes[0]?.id || '',
        start_date: '',
        end_date: '',
        reason: '',
    });

    const estimatedCalendarDays = useMemo(() => {
        if (!data.start_date || !data.end_date) return null;
        const start = new Date(data.start_date);
        const end = new Date(data.end_date);
        const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        return diff > 0 ? diff : null;
    }, [data.start_date, data.end_date]);

    const filteredRequests = useMemo(() => {
        if (statusFilter === 'all') return requests;
        return requests.filter((r) => r.status === statusFilter);
    }, [requests, statusFilter]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/leaves', {
            onSuccess: () => reset('start_date', 'end_date', 'reason'),
        });
    };

    return (
        <AppLayout
            title="Cuti & Izin Kerja"
            subtitle="Pantau sisa kuota tahunan dan ajukan permohonan cuti atau izin secara online"
            activePath="/leaves"
        >
            <Head title="Cuti & Izin" />

            {/* Quota Summary Cards */}
            <div className="row g-3 mb-4">
                {quotas.map((q) => {
                    const remaining = Math.max(0, q.total_quota - q.used_days);
                    const pct = q.total_quota > 0 ? Math.round((remaining / q.total_quota) * 100) : 0;
                    return (
                        <div key={q.id} className="col-12 col-sm-6 col-xl-4">
                            <div className="pk-kpi-card">
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                    <div>
                                        <div className="pk-kpi-label">{q.leave_type.name}</div>
                                        <div className="pk-kpi-value tabular-nums mt-1">
                                            {remaining}{' '}
                                            <span className="fs-6 fw-normal" style={{ color: 'var(--pk-muted)' }}>
                                                / {q.total_quota} hari tersisa
                                            </span>
                                        </div>
                                    </div>
                                    <span className="pk-icon-box pk-icon-accent">
                                        <CalendarDays size={18} />
                                    </span>
                                </div>
                                <div className="pk-progress-track mt-3 mb-2">
                                    <div
                                        className={`pk-progress-fill ${pct > 40 ? 'is-success' : pct > 15 ? 'is-warning' : 'is-danger'}`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                                <div className="d-flex justify-content-between" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                    <span>Terpakai: {q.used_days} hari</span>
                                    <span className="tabular-nums fw-semibold">{pct}% tersedia</span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="row g-4">
                {/* Form Pengajuan Cuti */}
                <div className="col-12 col-lg-5">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <CalendarPlus size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Ajukan Cuti / Izin Baru</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Akhir pekan &amp; hari libur nasional otomatis dikecualikan
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submit} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Jenis Cuti / Izin</label>
                                <SearchableSelect
                                    options={leaveTypes.map((lt) => ({
                                        value: lt.id,
                                        label: lt.name,
                                        sublabel: `Kuota standar ${lt.default_quota} hari`,
                                        keywords: `${lt.name} ${lt.default_quota}`,
                                    }))}
                                    value={data.leave_type_id}
                                    onChange={(val) => setData('leave_type_id', String(val))}
                                    placeholder="Pilih jenis cuti / izin..."
                                    searchPlaceholder="Cari jenis cuti..."
                                    ariaLabel="Jenis Cuti atau Izin"
                                />
                                {errors.leave_type_id && <div className="invalid-feedback d-block">{errors.leave_type_id}</div>}
                            </div>

                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Tanggal Mulai</label>
                                    <input
                                        type="date"
                                        className={`form-control ${errors.start_date ? 'is-invalid' : ''}`}
                                        value={data.start_date}
                                        min={todayDate}
                                        onChange={(e) => setData('start_date', e.target.value)}
                                        required
                                    />
                                    {errors.start_date && <div className="invalid-feedback">{errors.start_date}</div>}
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Tanggal Selesai</label>
                                    <input
                                        type="date"
                                        className={`form-control ${errors.end_date ? 'is-invalid' : ''}`}
                                        value={data.end_date}
                                        min={data.start_date || todayDate}
                                        onChange={(e) => setData('end_date', e.target.value)}
                                        required
                                    />
                                    {errors.end_date && <div className="invalid-feedback">{errors.end_date}</div>}
                                </div>
                            </div>

                            {estimatedCalendarDays !== null && (
                                <div
                                    className="px-3 py-2 rounded-3 d-flex align-items-center justify-content-between"
                                    style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.8rem' }}
                                >
                                    <span className="d-inline-flex align-items-center gap-1" style={{ color: 'var(--pk-muted)' }}>
                                        <Clock size={14} /> Rentang dipilih
                                    </span>
                                    <strong className="tabular-nums">{estimatedCalendarDays} hari kalender</strong>
                                </div>
                            )}

                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label small fw-semibold mb-0">Alasan Pengajuan</label>
                                    <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                        {data.reason.trim().length} / min 10 karakter
                                    </span>
                                </div>
                                <textarea
                                    rows={4}
                                    className={`form-control ${errors.reason ? 'is-invalid' : ''}`}
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    placeholder="Jelaskan keperluan cuti atau izin Anda secara singkat dan jelas..."
                                    required
                                />
                                {errors.reason && <div className="invalid-feedback">{errors.reason}</div>}
                            </div>

                            <button
                                type="submit"
                                className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                disabled={processing}
                            >
                                <Send size={15} />
                                {processing ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Cuti'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Riwayat Pengajuan */}
                <div className="col-12 col-lg-7">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                            <div>
                                <h2 className="h6 fw-bold mb-0">Riwayat Pengajuan Cuti Anda</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Total {requests.length} pengajuan tercatat
                                </div>
                            </div>
                            <div className="d-flex flex-wrap gap-1">
                                {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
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
                            <table className="table pk-table align-middle">
                                <thead>
                                    <tr>
                                        <th>Jenis</th>
                                        <th>Periode</th>
                                        <th>Durasi</th>
                                        <th>Status</th>
                                        <th>Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRequests.length === 0 ? (
                                        <tr>
                                            <td colSpan={5}>
                                                <div className="pk-empty-state">
                                                    <div className="pk-empty-icon">
                                                        <FileText size={22} />
                                                    </div>
                                                    <div className="fw-semibold mb-1" style={{ color: 'var(--pk-text)' }}>
                                                        Belum ada pengajuan cuti
                                                    </div>
                                                    <div style={{ fontSize: '0.8rem' }}>
                                                        Gunakan formulir di samping untuk mengajukan cuti atau izin kerja.
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredRequests.map((r) => (
                                            <tr key={r.id}>
                                                <td className="fw-semibold">{r.leave_type?.name}</td>
                                                <td className="tabular-nums">
                                                    <div>{r.start_date}</div>
                                                    <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>s/d {r.end_date}</div>
                                                </td>
                                                <td className="tabular-nums fw-semibold">{r.total_days} hari</td>
                                                <td>
                                                    <span
                                                        className={`pk-badge-soft ${
                                                            r.status === 'approved'
                                                                ? 'pk-badge-success'
                                                                : r.status === 'pending'
                                                                ? 'pk-badge-warning'
                                                                : 'pk-badge-danger'
                                                        }`}
                                                    >
                                                        {r.status === 'approved' && <CheckCircle2 size={12} />}
                                                        {STATUS_LABELS[r.status] || r.status}
                                                    </span>
                                                </td>
                                                <td style={{ maxWidth: 220 }}>
                                                    <div style={{ fontSize: '0.82rem', color: 'var(--pk-text-secondary)' }}>
                                                        {r.review_note || r.reason}
                                                    </div>
                                                    {r.reviewer?.name && (
                                                        <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                                            Ditinjau oleh {r.reviewer.name}
                                                        </div>
                                                    )}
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
