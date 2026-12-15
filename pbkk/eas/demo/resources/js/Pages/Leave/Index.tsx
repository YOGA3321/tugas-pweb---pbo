import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Components/AppLayout';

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

export default function LeaveIndex({
    quotas,
    leaveTypes,
    requests,
}: {
    quotas: QuotaRow[];
    leaveTypes: LeaveType[];
    requests: LeaveReq[];
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        leave_type_id: leaveTypes[0]?.id || '',
        start_date: '',
        end_date: '',
        reason: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/leaves', {
            onSuccess: () => reset('start_date', 'end_date', 'reason'),
        });
    };

    return (
        <AppLayout title="Cuti & Izin Kerja" activePath="/leaves">
            <Head title="Cuti & Izin" />

            <div className="row g-3 mb-4">
                {quotas.map((q) => (
                    <div key={q.id} className="col-12 col-sm-6 col-md-4">
                        <div className="pk-card p-3">
                            <div className="small fw-semibold mb-1" style={{ color: 'var(--pk-muted)' }}>
                                {q.leave_type.name}
                            </div>
                            <div className="fs-4 fw-bold tabular-nums">
                                {q.total_quota - q.used_days} <span className="fs-6 fw-normal" style={{ color: 'var(--pk-muted)' }}>/ {q.total_quota} hari tersisa</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row g-4">
                <div className="col-12 col-lg-5">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Ajukan Cuti / Izin Baru</h2>
                        <form onSubmit={submit}>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Jenis Cuti</label>
                                <select
                                    className="form-select"
                                    value={data.leave_type_id}
                                    onChange={(e) => setData('leave_type_id', e.target.value)}
                                >
                                    {leaveTypes.map((lt) => (
                                        <option key={lt.id} value={lt.id}>{lt.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="row g-2 mb-3">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold">Tanggal Mulai</label>
                                    <input
                                        type="date"
                                        className={`form-control ${errors.start_date ? 'is-invalid' : ''}`}
                                        value={data.start_date}
                                        onChange={(e) => setData('start_date', e.target.value)}
                                        required
                                    />
                                    {errors.start_date && <div className="invalid-feedback">{errors.start_date}</div>}
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold">Tanggal Selesai</label>
                                    <input
                                        type="date"
                                        className={`form-control ${errors.end_date ? 'is-invalid' : ''}`}
                                        value={data.end_date}
                                        onChange={(e) => setData('end_date', e.target.value)}
                                        required
                                    />
                                    {errors.end_date && <div className="invalid-feedback">{errors.end_date}</div>}
                                </div>
                            </div>
                            <div className="mb-3">
                                <label className="form-label small fw-semibold">Alasan Pengajuan</label>
                                <textarea
                                    rows={3}
                                    className={`form-control ${errors.reason ? 'is-invalid' : ''}`}
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    required
                                />
                                {errors.reason && <div className="invalid-feedback">{errors.reason}</div>}
                            </div>
                            <button type="submit" className="btn pk-btn-primary w-100 py-2" disabled={processing}>
                                {processing ? 'Mengirim...' : 'Kirim Pengajuan'}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-lg-7">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Riwayat Pengajuan Cuti Anda</h2>
                        <div className="table-responsive">
                            <table className="table align-middle mb-0" style={{ fontSize: '0.85rem' }}>
                                <thead>
                                    <tr>
                                        <th>Jenis</th>
                                        <th>Periode</th>
                                        <th>Durasi</th>
                                        <th>Status</th>
                                        <th>Catatan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {requests.map((r) => (
                                        <tr key={r.id}>
                                            <td className="fw-semibold">{r.leave_type?.name}</td>
                                            <td className="tabular-nums">{r.start_date} s/d {r.end_date}</td>
                                            <td className="tabular-nums">{r.total_days} hari</td>
                                            <td>
                                                <span className={`pk-badge-soft ${r.status === 'approved' ? 'pk-badge-success' : r.status === 'pending' ? 'pk-badge-warning' : 'pk-badge-danger'}`}>
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td style={{ color: 'var(--pk-muted)' }}>{r.review_note || r.reason}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
