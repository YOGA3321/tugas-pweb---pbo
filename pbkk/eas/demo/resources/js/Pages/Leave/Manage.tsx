import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Components/AppLayout';

interface LeaveItem {
    id: number;
    start_date: string;
    end_date: string;
    total_days: number;
    reason: string;
    status: string;
    user: { name: string; employee_code?: string; department?: { name: string } };
    leave_type: { name: string };
}

export default function LeaveManage({ requests }: { requests: LeaveItem[] }) {
    const [notes, setNotes] = useState<Record<number, string>>({});

    const review = (id: number, decision: 'approved' | 'rejected') => {
        router.post(`/hrd/leaves/${id}/review`, {
            decision,
            review_note: notes[id] || '',
        });
    };

    return (
        <AppLayout title="Approval Pengajuan Cuti" activePath="/hrd/leaves">
            <Head title="Approval Cuti" />

            <div className="pk-card p-3 p-md-4">
                <h2 className="h6 fw-bold mb-3">Antrean Pengajuan Cuti &amp; Izin Karyawan</h2>
                <div className="table-responsive">
                    <table className="table align-middle mb-0" style={{ fontSize: '0.85rem' }}>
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
                            {requests.map((r) => (
                                <tr key={r.id}>
                                    <td>
                                        <div className="fw-semibold">{r.user.name}</div>
                                        <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                            {r.user.employee_code} · {r.user.department?.name || '-'}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="fw-semibold">{r.leave_type.name} ({r.total_days} hari)</div>
                                        <div className="tabular-nums small" style={{ color: 'var(--pk-muted)' }}>{r.start_date} s/d {r.end_date}</div>
                                    </td>
                                    <td>{r.reason}</td>
                                    <td>
                                        <span className={`pk-badge-soft ${r.status === 'approved' ? 'pk-badge-success' : r.status === 'pending' ? 'pk-badge-warning' : 'pk-badge-danger'}`}>
                                            {r.status}
                                        </span>
                                    </td>
                                    <td>
                                        {r.status === 'pending' ? (
                                            <div className="d-flex flex-wrap gap-1 align-items-center">
                                                <input
                                                    type="text"
                                                    className="form-control form-control-sm"
                                                    style={{ width: 150 }}
                                                    placeholder="Catatan..."
                                                    value={notes[r.id] || ''}
                                                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                                                />
                                                <button type="button" className="btn btn-success btn-sm" onClick={() => review(r.id, 'approved')}>Setujui</button>
                                                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => review(r.id, 'rejected')}>Tolak</button>
                                            </div>
                                        ) : (
                                            <span style={{ color: 'var(--pk-muted)' }}>Selesai</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
