import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Calendar, Clock, Eye, Play, Square, Wifi } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import AttendanceDetailModal from '@/Components/AttendanceDetailModal';
import FaceScannerWidget from '@/Components/FaceScannerWidget';
import OsmLocationCard, { type VerifiedGpsPayload } from '@/Components/OsmLocationCard';
import type { CapturedFaceResult } from '@/lib/faceApi';
import type { OfficeLocation, SharedPageProps, WorkAttendance, WorkSchedule } from '@/types';

interface Props {
    todayAttendance: WorkAttendance | null;
    schedule: WorkSchedule | null;
    officeLocations: OfficeLocation[];
    isWorkDay: boolean;
    holidayName: string | null;
    activeLeave: { id: number; reason: string; leave_type?: { name: string } } | null;
    history: WorkAttendance[];
    clientIp: string;
    userAgent: string;
}

export default function WorkTime({
    todayAttendance,
    schedule,
    officeLocations,
    isWorkDay,
    holidayName,
    activeLeave,
    history,
    clientIp,
}: Props) {
    const { auth, errors } = usePage<SharedPageProps>().props;
    const user = auth.user;

    const [nowClock, setNowClock] = useState(new Date());
    const [gpsPayload, setGpsPayload] = useState<VerifiedGpsPayload | null>(null);
    const [faceCapture, setFaceCapture] = useState<CapturedFaceResult | null>(null);
    const [planText, setPlanText] = useState('');
    const [realisasiText, setRealisasiText] = useState(todayAttendance?.activity?.realisasi_description || '');
    const [submitting, setSubmitting] = useState(false);
    const [detailTarget, setDetailTarget] = useState<WorkAttendance | null>(null);

    useEffect(() => {
        const timer = setInterval(() => setNowClock(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleClockIn = (e: React.FormEvent) => {
        e.preventDefault();
        if (!gpsPayload || !faceCapture) return;
        setSubmitting(true);

        router.post(
            '/attendance/clock-in',
            {
                activity: planText,
                latitude: gpsPayload.latitude,
                longitude: gpsPayload.longitude,
                accuracy: gpsPayload.accuracy,
                sampled_at: gpsPayload.sampled_at,
                location_nonce: gpsPayload.location_nonce,
                samples: gpsPayload.samples.map((s) => ({
                    latitude: s.latitude,
                    longitude: s.longitude,
                    accuracy: s.accuracy,
                    timestamp: s.timestamp,
                })),
                face_descriptor: faceCapture.descriptor,
                face_snapshot: faceCapture.snapshotBase64,
            },
            {
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleClockOut = () => {
        if (!gpsPayload) return;
        setSubmitting(true);

        router.post(
            '/attendance/clock-out',
            {
                latitude: gpsPayload.latitude,
                longitude: gpsPayload.longitude,
                accuracy: gpsPayload.accuracy,
                sampled_at: gpsPayload.sampled_at,
                location_nonce: gpsPayload.location_nonce,
                samples: gpsPayload.samples.map((s) => ({
                    latitude: s.latitude,
                    longitude: s.longitude,
                    accuracy: s.accuracy,
                    timestamp: s.timestamp,
                })),
            },
            {
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleSaveRealisasi = (e: React.FormEvent) => {
        e.preventDefault();
        if (!todayAttendance) return;
        setSubmitting(true);

        router.post(
            '/attendance/realisasi',
            {
                work_attendance_id: todayAttendance.id,
                realisasi: realisasiText,
            },
            {
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const cleanLength = (txt: string) => txt.replace(/\s+/g, ' ').trim().length;

    return (
        <AppLayout title="Presensi Kerja Harian" activePath="/attendance">
            <Head title="Presensi Kerja" />

            {/* Banner Ringkasan Shift & Jam Real-Time */}
            <div className="pk-card p-3 p-md-4 mb-4">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-md-5">
                        <div className="d-flex align-items-center gap-3">
                            <div
                                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                                style={{ width: 52, height: 52, background: 'var(--pk-accent-soft)', color: 'var(--pk-accent-ink)' }}
                            >
                                <Clock size={26} />
                            </div>
                            <div>
                                <div className="fs-3 fw-bold tabular-nums lh-1 mb-1">
                                    {nowClock.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </div>
                                <div className="d-flex align-items-center gap-1" style={{ fontSize: '0.82rem', color: 'var(--pk-muted)' }}>
                                    <Calendar size={14} />
                                    {nowClock.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="col-12 col-md-7">
                        <div className="d-flex flex-wrap justify-content-md-end gap-2">
                            <span className="pk-badge-soft pk-badge-accent">
                                Shift: {schedule ? `${schedule.name} (${schedule.start_time.slice(0, 5)}–${schedule.end_time.slice(0, 5)})` : 'Default'}
                            </span>
                            <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                <Wifi size={13} /> IP: {clientIp}
                            </span>
                            <span className={`pk-badge-soft ${user?.has_face_data ? 'pk-badge-success' : 'pk-badge-danger'}`}>
                                {user?.has_face_data ? 'Wajah Terdaftar' : 'Belum Registrasi Wajah'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {errors.general && <div className="alert alert-danger rounded-3">{errors.general}</div>}
            {errors.location && <div className="alert alert-danger rounded-3">{errors.location}</div>}
            {errors.face && <div className="alert alert-danger rounded-3">{errors.face}</div>}

            {!isWorkDay && holidayName && (
                <div className="alert alert-info rounded-3">
                    Hari ini libur: <strong>{holidayName}</strong>. Presensi harian ditutup.
                </div>
            )}

            {activeLeave && (
                <div className="alert alert-warning rounded-3">
                    Anda sedang dalam masa cuti disetujui ({activeLeave.leave_type?.name}): <strong>{activeLeave.reason}</strong>.
                </div>
            )}

            {!user?.has_face_data && (
                <div className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 rounded-3">
                    <span>Anda wajib mendaftarkan wajah di menu Verifikasi Wajah sebelum dapat melakukan Clock-In.</span>
                    <Link href="/face" className="btn btn-sm pk-btn-primary">Daftar Wajah Sekarang</Link>
                </div>
            )}

            <div className="row g-4 mb-4">
                {/* Panel Kiri: Form Aksi Clock-In / Clock-Out & Kamera Wajah */}
                <div className="col-12 col-xl-6 d-flex flex-column gap-4">
                    {!todayAttendance && (
                        <>
                            <FaceScannerWidget
                                title="1. Verifikasi Wajah Live (Wajib Clock-In)"
                                onCaptured={setFaceCapture}
                            />

                            <form onSubmit={handleClockIn} className="pk-card p-3 p-md-4">
                                <h2 className="h6 fw-bold mb-1">2. Rencana Aktivitas Kerja Hari Ini</h2>
                                <p className="mb-3" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    Minimal 100 karakter bersih (saat ini: <strong className="tabular-nums">{cleanLength(planText)}</strong> karakter).
                                </p>

                                <textarea
                                    rows={4}
                                    className={`form-control mb-2 ${errors.activity ? 'is-invalid' : ''}`}
                                    value={planText}
                                    onChange={(e) => setPlanText(e.target.value)}
                                    placeholder="Tuliskan target dan rincian tugas yang akan Anda kerjakan hari ini secara jelas..."
                                    required
                                />
                                {errors.activity && <div className="invalid-feedback d-block mb-2">{errors.activity}</div>}

                                <button
                                    type="submit"
                                    className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2 mt-2"
                                    disabled={submitting || !gpsPayload || !faceCapture || !user?.has_face_data || !!activeLeave || !isWorkDay}
                                >
                                    <Play size={16} />
                                    {!gpsPayload
                                        ? 'Menunggu Lokasi GPS Aktif...'
                                        : !faceCapture
                                        ? 'Pindai Wajah Terlebih Dahulu'
                                        : submitting
                                        ? 'Memproses Clock-In...'
                                        : 'Clock-In Sekarang'}
                                </button>
                            </form>
                        </>
                    )}

                    {todayAttendance && !todayAttendance.clock_out_at && (
                        <div className="pk-card p-3 p-md-4">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <span className="pk-badge-soft pk-badge-success">Sedang Bekerja ({todayAttendance.work_type})</span>
                                <span className="fw-bold tabular-nums">{todayAttendance.work_duration_label}</span>
                            </div>

                            <div className="p-3 rounded-3 mb-3" style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.86rem' }}>
                                <div className="fw-semibold mb-1">Rencana Kerja Tercatat:</div>
                                <div>{todayAttendance.activity?.plan_description}</div>
                            </div>

                            <button
                                type="button"
                                className="btn btn-danger w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                onClick={handleClockOut}
                                disabled={submitting || !gpsPayload}
                            >
                                <Square size={16} />
                                {!gpsPayload ? 'Aktifkan GPS untuk Clock-Out...' : submitting ? 'Mengakhiri...' : 'Clock-Out / Selesai Bekerja'}
                            </button>
                        </div>
                    )}

                    {todayAttendance && todayAttendance.clock_out_at && (
                        <form onSubmit={handleSaveRealisasi} className="pk-card p-3 p-md-4">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <span className="pk-badge-soft pk-badge-accent">Presensi Hari Ini Selesai ({todayAttendance.status})</span>
                                <span className="fw-bold tabular-nums">{todayAttendance.work_duration_label}</span>
                            </div>

                            <label className="form-label small fw-semibold">
                                Realisasi Pekerjaan (min 50 karakter bersih — terisi: {cleanLength(realisasiText)})
                            </label>
                            <textarea
                                rows={4}
                                className={`form-control mb-2 ${errors.realisasi ? 'is-invalid' : ''}`}
                                value={realisasiText}
                                onChange={(e) => setRealisasiText(e.target.value)}
                                placeholder="Ringkas hasil pekerjaan yang telah Anda selesaikan hari ini..."
                                required
                            />
                            {errors.realisasi && <div className="invalid-feedback d-block mb-2">{errors.realisasi}</div>}

                            <button type="submit" className="btn pk-btn-primary w-100 py-2" disabled={submitting}>
                                {submitting ? 'Menyimpan...' : 'Simpan Realisasi Kerja'}
                            </button>
                        </form>
                    )}
                </div>

                {/* Panel Kanan: Peta OpenStreetMap Wajib & Tombol Scan Ulang */}
                <div className="col-12 col-xl-6">
                    <OsmLocationCard offices={officeLocations} onLocationReady={setGpsPayload} />
                </div>
            </div>

            {/* Riwayat Presensi Pribadi */}
            <div className="pk-card p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h6 fw-bold mb-0">Riwayat Presensi Anda</h2>
                    <span style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>Klik Detail untuk melihat peta &amp; metadata</span>
                </div>

                <div className="table-responsive">
                    <table className="table align-middle mb-0" style={{ fontSize: '0.86rem' }}>
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Jam Masuk / Pulang</th>
                                <th>Durasi</th>
                                <th>Mode</th>
                                <th>Status</th>
                                <th>Catatan Kehadiran</th>
                            </tr>
                        </thead>
                        <tbody>
                            {history.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-4" style={{ color: 'var(--pk-muted)' }}>
                                        Belum ada catatan presensi.
                                    </td>
                                </tr>
                            ) : (
                                history.map((item) => (
                                    <tr key={item.id}>
                                        <td className="tabular-nums fw-semibold">{item.date}</td>
                                        <td className="tabular-nums">
                                            {item.clock_in_at ? new Date(item.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                            {' / '}
                                            {item.clock_out_at ? new Date(item.clock_out_at).toLocaleTimeString('id-ID') : '-'}
                                        </td>
                                        <td className="tabular-nums">{item.work_duration_label}</td>
                                        <td>
                                            <span className={`pk-badge-soft ${item.work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                {item.work_type}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`pk-badge-soft ${item.status === 'Hadir' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                {item.status}
                                            </span>
                                            {item.is_location_suspicious && (
                                                <span className="pk-badge-soft pk-badge-danger ms-1">Anomali GPS</span>
                                            )}
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                                                onClick={() => setDetailTarget(item)}
                                            >
                                                <Eye size={14} /> Detail / Peta
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <AttendanceDetailModal attendance={detailTarget} onClose={() => setDetailTarget(null)} />
        </AppLayout>
    );
}
