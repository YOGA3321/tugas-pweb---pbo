import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Building2, Check, CheckCircle2, Clock, PlusCircle, Search, Timer, X } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import SearchableSelect, { type SearchableOption } from '@/Components/SearchableSelect';
import type { OvertimeRequest } from '@/types';

interface EmployeeOption {
    id: number;
    name: string;
    email: string;
    employee_code?: string | null;
    role?: { id: number; name: string } | null;
    department?: { id: number; name: string } | null;
}

const STATUS_LABELS: Record<string, string> = {
    pending: 'Menunggu ACC',
    approved: 'Disetujui / Aktif',
    completed: 'Selesai',
    rejected: 'Ditolak',
    missed_checkout: 'Tidak Presensi Pulang',
};

const STATUS_BADGE: Record<string, string> = {
    pending: 'pk-badge-warning',
    approved: 'pk-badge-accent',
    completed: 'pk-badge-success',
    rejected: 'pk-badge-danger',
    missed_checkout: 'pk-badge-danger',
};

export default function OvertimeManage({
    overtimes,
    employees,
    todayDate,
}: {
    overtimes: OvertimeRequest[];
    employees: EmployeeOption[];
    todayDate: string;
}) {
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'completed' | 'missed_checkout'>('all');
    const [search, setSearch] = useState('');

    const employeeOptions: SearchableOption[] = useMemo(
        () =>
            employees.map((emp) => ({
                value: emp.id,
                label: emp.name,
                sublabel: [emp.employee_code || emp.email, emp.role?.name, emp.department?.name]
                    .filter(Boolean)
                    .join(' · '),
                keywords: `${emp.name} ${emp.employee_code || ''} ${emp.email} ${emp.role?.name || ''} ${emp.department?.name || ''}`,
            })),
        [employees]
    );

    const assignForm = useForm({
        user_id: employees[0]?.id || '',
        overtime_date: todayDate,
        planned_start_time: '17:30',
        planned_end_time: '20:30',
        reason: '',
    });

    const stats = useMemo(() => {
        const totalCompletedMins = overtimes
            .filter((o) => o.status === 'completed')
            .reduce((acc, o) => acc + (o.overtime_minutes || 0), 0);

        return {
            pending: overtimes.filter((o) => o.status === 'pending').length,
            approved: overtimes.filter((o) => o.status === 'approved').length,
            completed: overtimes.filter((o) => o.status === 'completed').length,
            totalHoursLabel: `${Math.floor(totalCompletedMins / 60)}j ${totalCompletedMins % 60}m`,
        };
    }, [overtimes]);

    const filtered = useMemo(() => {
        return overtimes.filter((o) => {
            if (filterStatus !== 'all' && o.status !== filterStatus) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                const text = `${o.user?.name || ''} ${o.user?.employee_code || ''} ${o.reason} ${o.realisasi_description || ''}`.toLowerCase();
                if (!text.includes(q)) return false;
            }
            return true;
        });
    }, [overtimes, filterStatus, search]);

    const submitAssign = (e: React.FormEvent) => {
        e.preventDefault();
        assignForm.post('/hrd/overtimes/assign', {
            onSuccess: () => assignForm.reset('reason'),
        });
    };

    const review = (id: number, decision: 'approved' | 'rejected') => {
        router.post(`/hrd/overtimes/${id}/review`, {
            decision,
            review_note: notes[id] || '',
        });
    };

    return (
        <AppLayout
            title="Manajemen & ACC Lembur Karyawan"
            subtitle="Setujui permohonan lembur atau tugaskan lembur WFO langsung untuk karyawan"
            activePath="/hrd/overtimes"
        >
            <Head title="Kelola Lembur" />

            {/* Summary KPIs */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Menunggu ACC</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning"><Clock size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.pending}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Perlu review HRD/Admin</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Disetujui / Berjalan</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent"><Building2 size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.approved}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Wajib presensi di WFO</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Lembur Selesai</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success"><CheckCircle2 size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.completed}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Lengkap dengan realisasi</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Akumulasi Jam Sah</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent"><Timer size={16} /></span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{stats.totalHoursLabel}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Dibatasi sesuai kuota ACC</div>
                    </div>
                </div>
            </div>

            <div className="row g-4">
                {/* Form HRD Langsung Berikan Lembur */}
                <div className="col-12 col-xl-4">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <PlusCircle size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Berikan Jadwal Lembur Langsung</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Otomatis berstatus Disetujui (WFO Only) untuk karyawan terpilih
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submitAssign} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Pilih Karyawan</label>
                                <SearchableSelect
                                    options={employeeOptions}
                                    value={assignForm.data.user_id}
                                    onChange={(val) => assignForm.setData('user_id', Number(val))}
                                    size="sm"
                                    placeholder="Pilih karyawan..."
                                    searchPlaceholder="Cari nama, NRP/NIP, email, atau role..."
                                    emptyText="Karyawan tidak ditemukan."
                                    className={assignForm.errors.user_id ? 'border-danger' : ''}
                                    ariaLabel="Pilih Karyawan"
                                />
                                {assignForm.errors.user_id && <div className="invalid-feedback d-block">{assignForm.errors.user_id}</div>}
                            </div>

                            <div>
                                <label className="form-label small fw-semibold mb-1">Tanggal Lembur</label>
                                <input
                                    type="date"
                                    className={`form-control form-control-sm ${assignForm.errors.overtime_date ? 'is-invalid' : ''}`}
                                    value={assignForm.data.overtime_date}
                                    min={todayDate}
                                    onChange={(e) => assignForm.setData('overtime_date', e.target.value)}
                                    required
                                />
                                {assignForm.errors.overtime_date && <div className="invalid-feedback">{assignForm.errors.overtime_date}</div>}
                            </div>

                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Jam Mulai</label>
                                    <input
                                        type="time"
                                        className="form-control form-control-sm"
                                        value={assignForm.data.planned_start_time}
                                        onChange={(e) => assignForm.setData('planned_start_time', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Jam Selesai</label>
                                    <input
                                        type="time"
                                        className={`form-control form-control-sm ${assignForm.errors.planned_end_time ? 'is-invalid' : ''}`}
                                        value={assignForm.data.planned_end_time}
                                        onChange={(e) => assignForm.setData('planned_end_time', e.target.value)}
                                        required
                                    />
                                </div>
                                {assignForm.errors.planned_end_time && (
                                    <div className="invalid-feedback d-block">{assignForm.errors.planned_end_time}</div>
                                )}
                            </div>

                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label small fw-semibold mb-0">Instruksi Pekerjaan Lembur</label>
                                    <span className="tabular-nums" style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }}>
                                        {assignForm.data.reason.replace(/\s+/g, ' ').trim().length} / min 15 kar
                                    </span>
                                </div>
                                <textarea
                                    rows={3}
                                    className={`form-control form-control-sm ${assignForm.errors.reason ? 'is-invalid' : ''}`}
                                    value={assignForm.data.reason}
                                    onChange={(e) => assignForm.setData('reason', e.target.value)}
                                    placeholder="Tugas lembur yang harus diselesaikan di kantor..."
                                    required
                                />
                                {assignForm.errors.reason && (
                                    <div className="invalid-feedback d-block">{assignForm.errors.reason}</div>
                                )}
                            </div>

                            <button type="submit" className="btn pk-btn-primary btn-sm py-2" disabled={assignForm.processing}>
                                {assignForm.processing ? 'Menyimpan...' : 'Tugaskan & Aktifkan Lembur WFO'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Daftar Review & Monitoring Lembur */}
                <div className="col-12 col-xl-8">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                            <div>
                                <h2 className="h6 fw-bold mb-0">Daftar Pengajuan &amp; Monitoring Lembur ({filtered.length})</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Verifikasi pengajuan karyawan serta pantau status WFO &amp; realisasi
                                </div>
                            </div>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                                <div className="input-group input-group-sm" style={{ width: 200 }}>
                                    <span className="input-group-text"><Search size={13} /></span>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        placeholder="Cari karyawan / tugas..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </div>
                                <div className="d-flex flex-wrap gap-1">
                                    {(['all', 'pending', 'approved', 'completed', 'missed_checkout'] as const).map((st) => (
                                        <button
                                            key={st}
                                            type="button"
                                            className={`pk-chip-btn ${filterStatus === st ? 'active' : ''}`}
                                            onClick={() => setFilterStatus(st)}
                                        >
                                            {st === 'all' ? 'Semua' : STATUS_LABELS[st]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="table-responsive">
                            <table className="table pk-table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Karyawan</th>
                                        <th>Jadwal</th>
                                        <th>Rencana &amp; Realisasi</th>
                                        <th>Status &amp; Durasi</th>
                                        <th>Tindakan HRD</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.length === 0 ? (
                                        <tr>
                                            <td colSpan={5}>
                                                <div className="pk-empty-state py-4">
                                                    <div className="pk-empty-icon"><Timer size={22} /></div>
                                                    <div className="small fw-semibold">Tidak ada data lembur sesuai filter.</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map((item) => (
                                            <tr key={item.id}>
                                                <td>
                                                    <div className="fw-semibold">{item.user?.name}</div>
                                                    <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                        {item.user?.employee_code} · {item.user?.department?.name || '-'}
                                                    </div>
                                                    <span className="pk-badge-soft pk-badge-neutral mt-1" style={{ fontSize: '0.68rem' }}>
                                                        {item.source === 'hrd_assigned' ? 'Penugasan HRD' : 'Pengajuan Staff'}
                                                    </span>
                                                </td>
                                                <td className="tabular-nums">
                                                    <div className="fw-semibold">{item.overtime_date}</div>
                                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                                        {item.planned_start_time.slice(0, 5)} – {item.planned_end_time.slice(0, 5)}
                                                    </div>
                                                </td>
                                                <td style={{ maxWidth: 230 }}>
                                                    <div className="small">{item.reason}</div>
                                                    {item.realisasi_description && (
                                                        <div className="mt-1" style={{ fontSize: '0.74rem', color: 'var(--pk-success-ink)' }}>
                                                            Hasil: {item.realisasi_description}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className={`pk-badge-soft ${STATUS_BADGE[item.status] || 'pk-badge-neutral'}`}>
                                                        {STATUS_LABELS[item.status] || item.status}
                                                    </span>
                                                    <div className="tabular-nums mt-1" style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                                        {item.duration_label}
                                                    </div>
                                                </td>
                                                <td style={{ minWidth: 165 }}>
                                                    {item.status === 'pending' ? (
                                                        <div className="d-flex flex-column gap-1">
                                                            <input
                                                                type="text"
                                                                className="form-control form-control-sm"
                                                                placeholder="Catatan ACC/tolak..."
                                                                value={notes[item.id] || ''}
                                                                onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                                            />
                                                            <div className="d-flex gap-1">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-success btn-sm flex-grow-1 py-1 d-inline-flex align-items-center justify-content-center gap-1"
                                                                    onClick={() => review(item.id, 'approved')}
                                                                >
                                                                    <Check size={13} /> ACC
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-danger btn-sm flex-grow-1 py-1 d-inline-flex align-items-center justify-content-center gap-1"
                                                                    onClick={() => review(item.id, 'rejected')}
                                                                >
                                                                    <X size={13} /> Tolak
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                                            {item.reviewer?.name ? `Oleh: ${item.reviewer.name}` : '-'}
                                                            {item.face_confidence ? ` · Face ${item.face_confidence}%` : ''}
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
