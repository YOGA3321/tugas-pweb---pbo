import { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Check, CheckCircle2, Clock, FileSpreadsheet, Search, X, XCircle } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';

interface LeaveItem {
    id: number;
    start_date: string;
    end_date: string;
    total_days: number;
    reason: string;
    status: string;
    review_note?: string | null;
    user: { name: string; employee_code?: string; department?: { name: string } };
    leave_type: { name: string };
}

const STATUS_LABELS: Record<string, string> = {
    pending: 'Menunggu',
    approved: 'Disetujui',
    rejected: 'Ditolak',
};

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
}

export default function LeaveManage({ requests }: { requests: LeaveItem[] }) {
    const [notes, setNotes] = useState<Record<number, string>>({});
    const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
    const [search, setSearch] = useState('');

    const counts = useMemo(() => {
        return {
            pending: requests.filter((r) => r.status === 'pending').length,
            approved: requests.filter((r) => r.status === 'approved').length,
            rejected: requests.filter((r) => r.status === 'rejected').length,
            total: requests.length,
        };
    }, [requests]);

    const filtered = useMemo(() => {
        return requests.filter((r) => {
            if (filterStatus !== 'all' && r.status !== filterStatus) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                const text = `${r.user.name} ${r.user.employee_code || ''} ${r.user.department?.name || ''} ${r.leave_type.name} ${r.reason}`.toLowerCase();
                if (!text.includes(q)) return false;
            }
            return true;
        });
    }, [requests, filterStatus, search]);

    const review = (id: number, decision: 'approved' | 'rejected') => {
        router.post(`/hrd/leaves/${id}/review`, {
            decision,
            review_note: notes[id] || '',
        });
    };

    return (
        <AppLayout
            title="Approval Pengajuan Cuti"
            subtitle="Tinjau, setujui, atau tolak permohonan cuti dan izin karyawan"
            activePath="/hrd/leaves"
        >
            <Head title="Approval Cuti" />

            {/* Summary KPIs */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Menunggu Review</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning">
                                <Clock size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{counts.pending}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Perlu tindakan HRD/SPV</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Disetujui</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success">
                                <CheckCircle2 size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{counts.approved}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Kuota otomatis terpotong</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Ditolak</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-danger">
                                <XCircle size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{counts.rejected}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Tidak memotong kuota</div>
                    </div>
                </div>
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="pk-kpi-label">Total Pengajuan</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                <FileSpreadsheet size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{counts.total}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Seluruh riwayat masuk</div>
                    </div>
                </div>
            </div>

            {/* Antrean Table Card */}
            <div className="pk-card p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <div>
                        <h2 className="h6 fw-bold mb-0">Antrean Pengajuan Cuti &amp; Izin</h2>
                        <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Menampilkan {filtered.length} dari {requests.length} pengajuan
                        </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <div className="input-group input-group-sm" style={{ width: 220 }}>
                            <span className="input-group-text">
                                <Search size={13} />
                            </span>
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Cari nama / divisi..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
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
                    <table className="table pk-table align-middle">
                        <thead>
                            <tr>
                                <th>Karyawan</th>
                                <th>Jenis &amp; Periode</th>
                                <th>Alasan</th>
                                <th>Status</th>
                                <th>Aksi Review</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5}>
                                        <div className="pk-empty-state">
                                            <div className="pk-empty-icon">
                                                <CheckCircle2 size={24} />
                                            </div>
                                            <div className="fw-semibold mb-1" style={{ color: 'var(--pk-text)' }}>
                                                Tidak ada pengajuan ditemukan
                                            </div>
                                            <div style={{ fontSize: '0.8rem' }}>
                                                Semua pengajuan cuti yang sesuai filter sudah ditinjau.
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((r) => (
                                    <tr key={r.id}>
                                        <td>
                                            <div className="d-flex align-items-center gap-2">
                                                <div className="pk-avatar">{getInitials(r.user.name)}</div>
                                                <div>
                                                    <div className="fw-semibold">{r.user.name}</div>
                                                    <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                        {r.user.employee_code} · {r.user.department?.name || '-'}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="fw-semibold">
                                                {r.leave_type.name}{' '}
                                                <span className="pk-badge-soft pk-badge-neutral tabular-nums ms-1">
                                                    {r.total_days} hari
                                                </span>
                                            </div>
                                            <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                                {r.start_date} s/d {r.end_date}
                                            </div>
                                        </td>
                                        <td style={{ maxWidth: 250, color: 'var(--pk-text-secondary)' }}>{r.reason}</td>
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
                                                {STATUS_LABELS[r.status] || r.status}
                                            </span>
                                        </td>
                                        <td>
                                            {r.status === 'pending' ? (
                                                <div className="d-flex flex-wrap gap-1 align-items-center">
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-sm"
                                                        style={{ width: 155 }}
                                                        placeholder="Catatan opsional..."
                                                        value={notes[r.id] || ''}
                                                        onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-success btn-sm d-inline-flex align-items-center gap-1"
                                                        onClick={() => review(r.id, 'approved')}
                                                    >
                                                        <Check size={13} /> Setujui
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                                        onClick={() => review(r.id, 'rejected')}
                                                    >
                                                        <X size={13} /> Tolak
                                                    </button>
                                                </div>
                                            ) : (
                                                <span style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                                    {r.review_note || 'Selesai ditinjau'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
