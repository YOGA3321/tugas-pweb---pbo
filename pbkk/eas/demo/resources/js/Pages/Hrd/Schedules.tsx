import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { WorkSchedule } from '@/types';

interface Holiday {
    id: number;
    date: string;
    name: string;
    type: string;
}

export default function Schedules({ schedules, holidays }: { schedules: WorkSchedule[]; holidays: Holiday[] }) {
    const schedForm = useForm({
        name: '',
        start_time: '08:00',
        end_time: '17:00',
        late_tolerance_minutes: 20,
        early_access_minutes: 30,
        work_days: [1, 2, 3, 4, 5],
    });

    const holForm = useForm({
        date: '',
        name: '',
        type: 'National Holiday',
    });

    const submitSchedule = (e: React.FormEvent) => {
        e.preventDefault();
        schedForm.post('/hrd/schedules', { onSuccess: () => schedForm.reset('name') });
    };

    const submitHoliday = (e: React.FormEvent) => {
        e.preventDefault();
        holForm.post('/hrd/holidays', { onSuccess: () => holForm.reset('date', 'name') });
    };

    return (
        <AppLayout title="Jadwal Kerja & Hari Libur" activePath="/hrd/schedules">
            <Head title="Jadwal & Libur" />

            <div className="row g-4">
                <div className="col-12 col-lg-7 d-flex flex-column gap-4">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Daftar Shift Kerja</h2>
                        <div className="d-flex flex-column gap-2 mb-4">
                            {schedules.map((s) => (
                                <div key={s.id} className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 rounded-3 border">
                                    <div>
                                        <div className="fw-bold">{s.name}</div>
                                        <div className="small tabular-nums" style={{ color: 'var(--pk-muted)' }}>
                                            Jam {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)} · Toleransi {s.late_tolerance_minutes} menit
                                        </div>
                                    </div>
                                    {s.is_active ? (
                                        <span className="pk-badge-soft pk-badge-success">Shift Aktif</span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="btn btn-outline-secondary btn-sm"
                                            onClick={() => router.post(`/hrd/schedules/${s.id}/activate`)}
                                        >
                                            Aktifkan Shift
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <h3 className="h6 fw-bold mb-2">Tambah Shift Baru</h3>
                        <form onSubmit={submitSchedule} className="row g-2">
                            <div className="col-12 col-md-4">
                                <input type="text" className="form-control form-control-sm" placeholder="Nama Shift" value={schedForm.data.name} onChange={(e) => schedForm.setData('name', e.target.value)} required />
                            </div>
                            <div className="col-6 col-md-2">
                                <input type="time" className="form-control form-control-sm" value={schedForm.data.start_time} onChange={(e) => schedForm.setData('start_time', e.target.value)} required />
                            </div>
                            <div className="col-6 col-md-2">
                                <input type="time" className="form-control form-control-sm" value={schedForm.data.end_time} onChange={(e) => schedForm.setData('end_time', e.target.value)} required />
                            </div>
                            <div className="col-6 col-md-2">
                                <input type="number" className="form-control form-control-sm" title="Toleransi Telat (menit)" value={schedForm.data.late_tolerance_minutes} onChange={(e) => schedForm.setData('late_tolerance_minutes', Number(e.target.value))} required />
                            </div>
                            <div className="col-6 col-md-2">
                                <button type="submit" className="btn pk-btn-primary btn-sm w-100" disabled={schedForm.processing}>Tambah</button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-lg-5">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-3">Kalender Hari Libur Nasional</h2>
                        <form onSubmit={submitHoliday} className="row g-2 mb-3">
                            <div className="col-5">
                                <input type="date" className="form-control form-control-sm" value={holForm.data.date} onChange={(e) => holForm.setData('date', e.target.value)} required />
                            </div>
                            <div className="col-7">
                                <input type="text" className="form-control form-control-sm" placeholder="Nama Hari Libur" value={holForm.data.name} onChange={(e) => holForm.setData('name', e.target.value)} required />
                            </div>
                            <div className="col-12">
                                <button type="submit" className="btn pk-btn-primary btn-sm w-100" disabled={holForm.processing}>Tambah Libur</button>
                            </div>
                        </form>

                        <div className="d-flex flex-column gap-2">
                            {holidays.map((h) => (
                                <div key={h.id} className="d-flex justify-content-between align-items-center p-2 rounded-2 border" style={{ fontSize: '0.84rem' }}>
                                    <div>
                                        <div className="fw-semibold">{h.name}</div>
                                        <small className="tabular-nums" style={{ color: 'var(--pk-muted)' }}>{h.date.slice(0, 10)}</small>
                                    </div>
                                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => router.delete(`/hrd/holidays/${h.id}`)}>
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
