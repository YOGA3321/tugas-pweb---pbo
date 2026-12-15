import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Calendar, CheckCircle2, Clock, Eye, MapPin, Play, ScanFace, Square, Wifi, X } from 'lucide-react';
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
    const canManageFace = Boolean(
        user?.role && (user.role.slug === 'super-admin' || user.role.permissions.includes('admin.users'))
    );

    const [nowClock, setNowClock] = useState(new Date());
    const [gpsPayload, setGpsPayload] = useState<VerifiedGpsPayload | null>(null);
    const [faceCapture, setFaceCapture] = useState<CapturedFaceResult | null>(null);
    const [showFaceModal, setShowFaceModal] = useState(false);
    const [planText, setPlanText] = useState('');
    const [planClientError, setPlanClientError] = useState<string | null>(null);
    const [realisasiText, setRealisasiText] = useState(todayAttendance?.activity?.realisasi_description || '');
    const [submitting, setSubmitting] = useState(false);
    const [detailTarget, setDetailTarget] = useState<WorkAttendance | null>(null);

    useEffect(() => {
        const timer = setInterval(() => setNowClock(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const cleanLength = (txt: string) => txt.replace(/\s+/g, ' ').trim().length;

    const handleOpenFaceModal = (e: React.FormEvent) => {
        e.preventDefault();
        setPlanClientError(null);

        const len = cleanLength(planText);
        if (len < 100) {
            setPlanClientError(`Rencana aktivitas kerja minimal 100 karakter bersih (kurang ${100 - len} karakter lagi).`);
            return;
        }

        if (!gpsPayload || !user?.has_face_data || !!activeLeave || !isWorkDay) {
            return;
        }

        setFaceCapture(null);
        setShowFaceModal(true);
    };

    const closeFaceModal = () => {
        if (submitting) return;
        setShowFaceModal(false);
        setFaceCapture(null);
    };

    const handleConfirmClockIn = () => {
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
                onSuccess: () => {
                    setShowFaceModal(false);
                    setFaceCapture(null);
                },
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

    const planLen = cleanLength(planText);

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
            {errors.face && !showFaceModal && <div className="alert alert-danger rounded-3">{errors.face}</div>}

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
                    {canManageFace ? (
                        <>
                            <span>Data wajah Anda belum terdaftar. Daftarkan wajah terlebih dahulu sebelum melakukan Clock-In.</span>
                            <Link href="/face" className="btn btn-sm pk-btn-primary">Daftar Wajah Sekarang</Link>
                        </>
                    ) : (
                        <span>
                            Data wajah Anda belum didaftarkan. Silakan hubungi <strong>HRD / Super Admin</strong> untuk pendaftaran biometrik wajah sebelum Clock-In.
                        </span>
                    )}
                </div>
            )}

            <div className="row g-4 mb-4">
                {/* Panel Kiri: Rencana Aktivitas Kerja Hari Ini -> Klik Mulai Kerja Sekarang untuk Popup Wajah */}
                <div className="col-12 col-xl-6 d-flex flex-column gap-4">
                    {!todayAttendance && (
                        <form onSubmit={handleOpenFaceModal} className="pk-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                            <div>
                                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                    <div>
                                        <h2 className="h6 fw-bold mb-1">1. Rencana Aktivitas Kerja Hari Ini</h2>
                                        <p className="mb-0" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                            Isi target kerja hari ini, lalu klik <strong>Mulai Kerja Sekarang</strong> untuk membuka pemindai wajah Clock-In.
                                        </p>
                                    </div>
                                    <span className={`pk-badge-soft tabular-nums ${planLen >= 100 ? 'pk-badge-success' : 'pk-badge-neutral'}`}>
                                        {planLen}/100 karakter
                                    </span>
                                </div>

                                <textarea
                                    rows={6}
                                    className={`form-control mt-3 mb-2 ${errors.activity || planClientError ? 'is-invalid' : ''}`}
                                    value={planText}
                                    onChange={(e) => {
                                        setPlanText(e.target.value);
                                        if (planClientError) setPlanClientError(null);
                                    }}
                                    placeholder="Tuliskan target dan rincian tugas yang akan Anda kerjakan hari ini secara jelas (minimal 100 karakter bersih)..."
                                    required
                                />
                                {(errors.activity || planClientError) && (
                                    <div className="invalid-feedback d-block mb-2">{errors.activity || planClientError}</div>
                                )}

                                <div className="p-3 rounded-3 mb-3 mt-3" style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.8rem' }}>
                                    <div className="fw-semibold mb-1 d-flex align-items-center gap-2">
                                        <ScanFace size={15} style={{ color: 'var(--pk-accent)' }} />
                                        Alur Keamanan Clock-In 2 Tahap
                                    </div>
                                    <div style={{ color: 'var(--pk-muted)' }}>
                                        1) Tulis rencana aktivitas &amp; verifikasi koordinat GPS OpenStreetMap · 2) Klik tombol di bawah untuk memindai wajah 128D via popup.
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                disabled={submitting || !gpsPayload || !user?.has_face_data || !!activeLeave || !isWorkDay}
                            >
                                <Play size={16} />
                                {!gpsPayload
                                    ? 'Menunggu Lokasi GPS Aktif...'
                                    : !user?.has_face_data
                                    ? 'Wajah Belum Terdaftar HRD/Admin'
                                    : submitting
                                    ? 'Memproses Clock-In...'
                                    : 'Mulai Kerja Sekarang'}
                            </button>
                        </form>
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

            {/* Popup Modal Verifikasi Wajah setelah mengisi Rencana Kerja */}
            {showFaceModal && gpsPayload && (
                <div
                    className="modal d-block"
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.55)', zIndex: 1055 }}
                    onClick={closeFaceModal}
                >
                    <div
                        className="modal-dialog modal-dialog-centered"
                        style={{ maxWidth: 520 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content pk-card border-0 p-3 p-md-4">
                            <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
                                <div className="d-flex align-items-center gap-2">
                                    <ScanFace size={18} style={{ color: 'var(--pk-accent)' }} />
                                    <h3 className="h6 fw-bold mb-0">2. Verifikasi Wajah Live (Clock-In)</h3>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={closeFaceModal}
                                    disabled={submitting}
                                >
                                    <X size={15} />
                                </button>
                            </div>

                            <div
                                className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 mb-3"
                                style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.78rem' }}
                            >
                                <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                                    <MapPin size={13} style={{ color: 'var(--pk-accent)' }} />
                                    GPS {gpsPayload.predicted_work_type}: {gpsPayload.latitude.toFixed(5)}, {gpsPayload.longitude.toFixed(5)}
                                </span>
                                <span className="d-inline-flex align-items-center gap-1 text-success fw-semibold tabular-nums">
                                    <CheckCircle2 size={13} /> Rencana: {planLen} karakter
                                </span>
                            </div>

                            {errors.face && <div className="alert alert-danger py-2 px-3 small mb-3">{errors.face}</div>}

                            <FaceScannerWidget
                                embedded
                                title=""
                                onCaptured={setFaceCapture}
                            />

                            <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={closeFaceModal}
                                    disabled={submitting}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    className="btn pk-btn-primary d-inline-flex align-items-center gap-2"
                                    onClick={handleConfirmClockIn}
                                    disabled={!faceCapture || submitting}
                                >
                                    <Play size={15} />
                                    {submitting
                                        ? 'Memproses Clock-In...'
                                        : !faceCapture
                                        ? 'Pindai Wajah Dulu'
                                        : 'Konfirmasi Wajah & Mulai Kerja'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <AttendanceDetailModal attendance={detailTarget} onClose={() => setDetailTarget(null)} />
        </AppLayout>
    );
}
