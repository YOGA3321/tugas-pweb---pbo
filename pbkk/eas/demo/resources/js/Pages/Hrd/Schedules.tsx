import React from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Calendar, CalendarClock, CheckCircle2, Clock, Plus, Trash2 } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { WorkSchedule } from '@/types';

interface Holiday {
    id: number;
    date: string;
    name: string;
    type: string;
}

const DAY_LABELS: { num: number; short: string }[] = [
    { num: 1, short: 'Sen' },
    { num: 2, short: 'Sel' },
    { num: 3, short: 'Rab' },
    { num: 4, short: 'Kam' },
    { num: 5, short: 'Jum' },
    { num: 6, short: 'Sab' },
    { num: 7, short: 'Min' },
];

function formatHolidayBadge(dateStr: string): { day: string; month: string } {
    const d = new Date(dateStr.slice(0, 10) + 'T00:00:00');
    return {
        day: String(d.getDate()).padStart(2, '0'),
        month: d.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase(),
    };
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

    const toggleWorkDay = (dayNum: number) => {
        const current = schedForm.data.work_days;
        const next = current.includes(dayNum)
            ? current.filter((d) => d !== dayNum)
            : [...current, dayNum].sort((a, b) => a - b);
        if (next.length > 0) {
            schedForm.setData('work_days', next);
        }
    };

    const submitSchedule = (e: React.FormEvent) => {
        e.preventDefault();
        schedForm.post('/hrd/schedules', { onSuccess: () => schedForm.reset('name') });
    };

    const submitHoliday = (e: React.FormEvent) => {
        e.preventDefault();
        holForm.post('/hrd/holidays', { onSuccess: () => holForm.reset('date', 'name') });
    };

    return (
        <AppLayout
            title="Jadwal Kerja & Hari Libur"
            subtitle="Atur shift kerja aktif, toleransi keterlambatan, dan kalender hari libur nasional"
            activePath="/hrd/schedules"
        >
            <Head title="Jadwal & Libur" />

            <div className="row g-4">
                {/* Daftar Shift & Tambah Shift */}
                <div className="col-12 col-lg-7 d-flex flex-column gap-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <CalendarClock size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Daftar Shift Kerja</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Hanya satu shift kerja yang aktif digunakan untuk kalkulasi status kehadiran
                                </div>
                            </div>
                        </div>

                        <div className="d-flex flex-column gap-3 mb-4">
                            {schedules.map((s) => (
                                <div
                                    key={s.id}
                                    className="p-3 rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-3"
                                    style={{
                                        background: s.is_active ? 'var(--pk-accent-soft)' : 'var(--pk-surface-subtle)',
                                        border: s.is_active
                                            ? '1.5px solid var(--pk-accent)'
                                            : '1px solid var(--pk-border)',
                                    }}
                                >
                                    <div>
                                        <div className="d-flex align-items-center gap-2 mb-1">
                                            <span className="fw-bold">{s.name}</span>
                                            {s.is_active && (
                                                <span className="pk-badge-soft pk-badge-success">
                                                    <CheckCircle2 size={12} /> Aktif
                                                </span>
                                            )}
                                        </div>
                                        <div className="small tabular-nums mb-2 d-flex flex-wrap align-items-center gap-2" style={{ color: 'var(--pk-muted)' }}>
                                            <span className="d-inline-flex align-items-center gap-1 fw-semibold" style={{ color: 'var(--pk-text)' }}>
                                                <Clock size={13} /> {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}
                                            </span>
                                            <span>· Toleransi telat {s.late_tolerance_minutes}m</span>
                                            <span>· Akses awal {s.early_access_minutes}m</span>
                                        </div>
                                        <div className="d-flex flex-wrap gap-1">
                                            {DAY_LABELS.map((day) => {
                                                const on = (s.work_days || []).includes(day.num);
                                                return (
                                                    <span
                                                        key={day.num}
                                                        className={`pk-badge-soft ${on ? 'pk-badge-accent' : 'pk-badge-neutral'}`}
                                                        style={{ fontSize: '0.68rem', padding: '2px 7px', opacity: on ? 1 : 0.45 }}
                                                    >
                                                        {day.short}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {!s.is_active && (
                                        <button
                                            type="button"
                                            className="btn pk-btn-ghost btn-sm px-3"
                                            onClick={() => router.post(`/hrd/schedules/${s.id}/activate`)}
                                        >
                                            Aktifkan Shift
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="pt-3" style={{ borderTop: '1px solid var(--pk-border)' }}>
                            <h3 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
                                <Plus size={16} style={{ color: 'var(--pk-accent)' }} /> Tambah Shift Kerja Baru
                            </h3>
                            <form onSubmit={submitSchedule} className="row g-3">
                                <div className="col-12 col-md-6">
                                    <label className="form-label small fw-semibold mb-1">Nama Shift</label>
                                    <input
                                        type="text"
                                        className={`form-control form-control-sm ${schedForm.errors.name ? 'is-invalid' : ''}`}
                                        placeholder="Contoh: Shift Pagi Operasional"
                                        value={schedForm.data.name}
                                        onChange={(e) => schedForm.setData('name', e.target.value)}
                                        required
                                    />
                                    {schedForm.errors.name && <div className="invalid-feedback">{schedForm.errors.name}</div>}
                                </div>
                                <div className="col-6 col-md-3">
                                    <label className="form-label small fw-semibold mb-1">Jam Masuk</label>
                                    <input
                                        type="time"
                                        className={`form-control form-control-sm ${schedForm.errors.start_time ? 'is-invalid' : ''}`}
                                        value={schedForm.data.start_time}
                                        onChange={(e) => schedForm.setData('start_time', e.target.value)}
                                        required
                                    />
                                    {schedForm.errors.start_time && <div className="invalid-feedback">{schedForm.errors.start_time}</div>}
                                </div>
                                <div className="col-6 col-md-3">
                                    <label className="form-label small fw-semibold mb-1">Jam Pulang</label>
                                    <input
                                        type="time"
                                        className={`form-control form-control-sm ${schedForm.errors.end_time ? 'is-invalid' : ''}`}
                                        value={schedForm.data.end_time}
                                        onChange={(e) => schedForm.setData('end_time', e.target.value)}
                                        required
                                    />
                                    {schedForm.errors.end_time && <div className="invalid-feedback">{schedForm.errors.end_time}</div>}
                                </div>
                                <div className="col-6 col-md-4">
                                    <label className="form-label small fw-semibold mb-1">Toleransi Telat (menit)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={180}
                                        className="form-control form-control-sm tabular-nums"
                                        value={schedForm.data.late_tolerance_minutes}
                                        onChange={(e) => schedForm.setData('late_tolerance_minutes', Number(e.target.value))}
                                        required
                                    />
                                </div>
                                <div className="col-6 col-md-4">
                                    <label className="form-label small fw-semibold mb-1">Akses Awal (menit)</label>
                                    <input
                                        type="number"
                                        min={0}
                                        max={180}
                                        className="form-control form-control-sm tabular-nums"
                                        value={schedForm.data.early_access_minutes}
                                        onChange={(e) => schedForm.setData('early_access_minutes', Number(e.target.value))}
                                        required
                                    />
                                </div>
                                <div className="col-12 col-md-4 d-flex align-items-end">
                                    <button type="submit" className="btn pk-btn-primary btn-sm w-100 py-2" disabled={schedForm.processing}>
                                        {schedForm.processing ? 'Menyimpan...' : 'Simpan Shift'}
                                    </button>
                                </div>
                                <div className="col-12">
                                    <label className="form-label small fw-semibold mb-1">Hari Kerja Aktif</label>
                                    <div className="d-flex flex-wrap gap-1">
                                        {DAY_LABELS.map((day) => {
                                            const active = schedForm.data.work_days.includes(day.num);
                                            return (
                                                <button
                                                    key={day.num}
                                                    type="button"
                                                    className={`pk-chip-btn ${active ? 'active' : ''}`}
                                                    onClick={() => toggleWorkDay(day.num)}
                                                >
                                                    {day.short}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Kalender Hari Libur Nasional */}
                <div className="col-12 col-lg-5">
                    <div className="pk-card p-3 p-md-4 h-100">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-warning">
                                <Calendar size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Kalender Hari Libur</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Presensi harian otomatis ditutup pada tanggal libur terdaftar
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submitHoliday} className="row g-2 mb-4 pb-3" style={{ borderBottom: '1px solid var(--pk-border)' }}>
                            <div className="col-5">
                                <label className="form-label small fw-semibold mb-1">Tanggal</label>
                                <input
                                    type="date"
                                    className={`form-control form-control-sm ${holForm.errors.date ? 'is-invalid' : ''}`}
                                    value={holForm.data.date}
                                    onChange={(e) => holForm.setData('date', e.target.value)}
                                    required
                                />
                                {holForm.errors.date && <div className="invalid-feedback">{holForm.errors.date}</div>}
                            </div>
                                <div className="col-7">
                                    <label className="form-label small fw-semibold mb-1">Nama Hari Libur</label>
                                    <input
                                        type="text"
                                        className={`form-control form-control-sm ${holForm.errors.name ? 'is-invalid' : ''}`}
                                        placeholder="Contoh: Hari Kemerdekaan"
                                        value={holForm.data.name}
                                        onChange={(e) => holForm.setData('name', e.target.value)}
                                        required
                                    />
                                    {holForm.errors.name && <div className="invalid-feedback">{holForm.errors.name}</div>}
                                </div>
                            <div className="col-12 mt-2">
                                <button type="submit" className="btn pk-btn-primary btn-sm w-100 py-2" disabled={holForm.processing}>
                                    {holForm.processing ? 'Menambahkan...' : '+ Tambah Hari Libur'}
                                </button>
                            </div>
                        </form>

                        <div className="d-flex flex-column gap-2">
                            {holidays.length === 0 ? (
                                <div className="pk-empty-state py-4">
                                    <div className="pk-empty-icon">
                                        <Calendar size={22} />
                                    </div>
                                    <div className="small fw-semibold">Belum ada hari libur terdaftar.</div>
                                </div>
                            ) : (
                                holidays.map((h) => {
                                    const badge = formatHolidayBadge(h.date);
                                    return (
                                        <div
                                            key={h.id}
                                            className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3"
                                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                                        >
                                            <div className="d-flex align-items-center gap-3">
                                                <div
                                                    className="text-center rounded-2 px-2 py-1 flex-shrink-0"
                                                    style={{ background: 'var(--pk-surface)', border: '1px solid var(--pk-border)', minWidth: 46 }}
                                                >
                                                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--pk-accent)' }}>{badge.month}</div>
                                                    <div className="fw-bold tabular-nums lh-1" style={{ fontSize: '1rem' }}>{badge.day}</div>
                                                </div>
                                                <div>
                                                    <div className="fw-semibold" style={{ fontSize: '0.84rem' }}>{h.name}</div>
                                                    <div className="tabular-nums" style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                        {h.date.slice(0, 10)} · {h.type}
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className="btn btn-outline-danger btn-sm p-2"
                                                title="Hapus hari libur"
                                                onClick={() => router.delete(`/hrd/holidays/${h.id}`)}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
