import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Building2,
    Calendar,
    CalendarCheck2,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    MapPin,
    Pencil,
    Play,
    RefreshCw,
    ScanFace,
    Search,
    Sparkles,
    Square,
    Timer,
    Wifi,
    X,
} from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import AttendanceDetailModal from '@/Components/AttendanceDetailModal';
import FaceScannerWidget from '@/Components/FaceScannerWidget';
import OsmLocationCard, { type OsmLocationCardHandle, type VerifiedGpsPayload } from '@/Components/OsmLocationCard';
import type { CapturedFaceResult } from '@/lib/faceApi';
import type { OfficeLocation, OvertimeRequest, SharedPageProps, WorkAttendance, WorkSchedule } from '@/types';

interface Props {
    todayAttendance: WorkAttendance | null;
    todayOvertime?: OvertimeRequest | null;
    schedule: WorkSchedule | null;
    officeLocations: OfficeLocation[];
    isWorkDay: boolean;
    holidayName: string | null;
    nonWorkDayReason?: string | null;
    gpsConfig?: {
        maxAccuracyMeters: number;
        maxSampleAgeSeconds: number;
    };
    activeLeave: { id: number; reason: string; leave_type?: { name: string } } | null;
    history: WorkAttendance[];
    clientIp: string;
    userAgent: string;
}

const QUICK_PLAN_TEMPLATES = [
    {
        label: 'Pengembangan & Testing',
        text: 'Melanjutkan pengembangan fitur aplikasi, melakukan code review bersama tim, serta menjalankan pengujian fungsional dan perbaikan bug pada modul prioritas hari ini.',
    },
    {
        label: 'Koordinasi & Laporan',
        text: 'Menghadiri rapat sinkronisasi progres harian departemen, menyusun rekapitulasi dokumentasi operasional, serta menindaklanjuti evaluasi target kerja mingguan.',
    },
    {
        label: 'Monitoring & Administrasi',
        text: 'Melakukan pemantauan operasional harian, verifikasi data administrasi berkas internal, dan memastikan seluruh layanan serta jadwal kerja berjalan sesuai standar.',
    },
];

function getGreeting(date: Date): string {
    const h = date.getHours();
    if (h < 11) return 'Selamat Pagi';
    if (h < 15) return 'Selamat Siang';
    if (h < 18) return 'Selamat Sore';
    return 'Selamat Malam';
}

function formatElapsed(clockInIso: string, now: Date): string {
    const diffSec = Math.max(0, Math.floor((now.getTime() - new Date(clockInIso).getTime()) / 1000));
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export default function WorkTime({
    todayAttendance,
    todayOvertime = null,
    schedule,
    officeLocations,
    isWorkDay,
    holidayName,
    nonWorkDayReason = null,
    gpsConfig,
    activeLeave,
    history,
    clientIp,
}: Props) {
    const { auth, errors } = usePage<SharedPageProps>().props;
    const user = auth.user;
    const canManageFace = Boolean(
        user?.role && (user.role.slug === 'super-admin' || user.role.permissions.includes('admin.users'))
    );

    const maxAccuracyMeters = gpsConfig?.maxAccuracyMeters ?? 5000;
    const maxSampleAgeSeconds = gpsConfig?.maxSampleAgeSeconds ?? 180;

    const osmRef = useRef<OsmLocationCardHandle | null>(null);
    const gpsConsumedRef = useRef(false);

    const [nowClock, setNowClock] = useState(new Date());
    const [gpsPayload, setGpsPayload] = useState<VerifiedGpsPayload | null>(null);
    const [refreshingGps, setRefreshingGps] = useState(false);
    const [modalGpsError, setModalGpsError] = useState<string | null>(null);
    const [faceCapture, setFaceCapture] = useState<CapturedFaceResult | null>(null);
    const [showFaceModal, setShowFaceModal] = useState(false);
    const [faceModalMode, setFaceModalMode] = useState<'regular' | 'overtime'>('regular');
    const [planText, setPlanText] = useState('');
    const [planClientError, setPlanClientError] = useState<string | null>(null);
    const hasSavedRealisasi = Boolean(todayAttendance?.activity?.realisasi_description?.trim());
    const [realisasiText, setRealisasiText] = useState(todayAttendance?.activity?.realisasi_description || '');
    const [editingRealisasi, setEditingRealisasi] = useState(!hasSavedRealisasi);
    const [realisasiClientError, setRealisasiClientError] = useState<string | null>(null);
    const [overtimeRealisasi, setOvertimeRealisasi] = useState(todayOvertime?.realisasi_description || '');
    const [overtimeRealisasiClientError, setOvertimeRealisasiClientError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [detailTarget, setDetailTarget] = useState<WorkAttendance | null>(null);

    const [historyFilter, setHistoryFilter] = useState<'ALL' | 'WFO' | 'WFA' | 'SUSPICIOUS'>('ALL');
    const [historySearch, setHistorySearch] = useState('');

    useEffect(() => {
        const timer = setInterval(() => setNowClock(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const saved = todayAttendance?.activity?.realisasi_description || '';
        setRealisasiText(saved);
        setEditingRealisasi(!saved.trim());
    }, [todayAttendance?.id, todayAttendance?.activity?.realisasi_description]);

    useEffect(() => {
        setOvertimeRealisasi(todayOvertime?.realisasi_description || '');
    }, [todayOvertime?.id, todayOvertime?.realisasi_description]);

    const handleLocationReady = useCallback((payload: VerifiedGpsPayload | null) => {
        setGpsPayload(payload);
        if (payload) {
            gpsConsumedRef.current = false;
            setModalGpsError(null);
        }
    }, []);

    const cleanLength = (txt: string) => txt.replace(/\s+/g, ' ').trim().length;
    const planLen = cleanLength(planText);
    const planPercent = Math.min(100, Math.round((planLen / 100) * 100));
    const realisasiLen = cleanLength(realisasiText);
    const realisasiPercent = Math.min(100, Math.round((realisasiLen / 50) * 100));
    const overtimeRealisasiLen = cleanLength(overtimeRealisasi);
    const overtimeRealisasiPercent = Math.min(100, Math.round((overtimeRealisasiLen / 20) * 100));

    // Ringkasan Kehadiran Pribadi Bulan Ini
    const monthlyStats = useMemo(() => {
        const currentMonthPrefix = `${nowClock.getFullYear()}-${String(nowClock.getMonth() + 1).padStart(2, '0')}`;
        const monthRows = history.filter((h) => h.date.startsWith(currentMonthPrefix));
        const source = monthRows.length > 0 ? monthRows : history;
        const totalDays = source.length;
        const onTimeCount = source.filter((r) => r.status === 'Hadir').length;
        const lateCount = source.filter((r) => r.status.includes('Terlambat')).length;
        const wfoCount = source.filter((r) => r.work_type === 'WFO').length;
        const wfaCount = source.filter((r) => r.work_type === 'WFA').length;
        const totalMins = source.reduce((acc, r) => acc + (r.work_duration_minutes || 0), 0);
        const onTimePct = totalDays > 0 ? Math.round((onTimeCount / totalDays) * 100) : 100;

        return {
            isCurrentMonth: monthRows.length > 0,
            totalDays,
            onTimeCount,
            lateCount,
            onTimePct,
            wfoCount,
            wfaCount,
            hoursLabel: `${Math.floor(totalMins / 60)}j ${totalMins % 60}m`,
        };
    }, [history, nowClock]);

    const filteredHistory = useMemo(() => {
        return history.filter((item) => {
            if (historyFilter === 'WFO' && item.work_type !== 'WFO') return false;
            if (historyFilter === 'WFA' && item.work_type !== 'WFA') return false;
            if (historyFilter === 'SUSPICIOUS' && !item.is_location_suspicious) return false;
            if (historySearch.trim() !== '') {
                const q = historySearch.toLowerCase();
                const haystack = `${item.date} ${item.status} ${item.work_type} ${item.location_label || ''} ${item.activity?.plan_description || ''}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [history, historyFilter, historySearch]);

    const ensureFreshGps = async (): Promise<VerifiedGpsPayload | null> => {
        const maxSafeAgeMs = Math.max(30_000, (maxSampleAgeSeconds - 25) * 1000);
        const isStale = !gpsPayload || gpsConsumedRef.current || Date.now() - gpsPayload.sampledAtMs > maxSafeAgeMs;
        const isPoorAccuracy = Boolean(gpsPayload && gpsPayload.accuracy > maxAccuracyMeters);

        if (!isStale && !isPoorAccuracy && gpsPayload) {
            return gpsPayload;
        }

        setRefreshingGps(true);
        setModalGpsError(null);
        try {
            const fresh = await osmRef.current?.refreshLocation();
            if (!fresh) {
                setModalGpsError('Gagal memperbarui lokasi GPS. Pastikan izin lokasi browser aktif lalu klik "Ambil Ulang Lokasi".');
                return null;
            }
            if (fresh.accuracy > maxAccuracyMeters) {
                setModalGpsError(
                    `Akurasi GPS saat ini ±${fresh.accuracy}m (maksimal ${maxAccuracyMeters}m). Coba klik "Ambil Ulang Lokasi" di dekat jendela atau area terbuka.`
                );
                return null;
            }
            gpsConsumedRef.current = false;
            return fresh;
        } finally {
            setRefreshingGps(false);
        }
    };

    const handleOpenFaceModal = (e: React.FormEvent) => {
        e.preventDefault();
        setPlanClientError(null);
        setModalGpsError(null);

        if (planLen < 100) {
            setPlanClientError(`Rencana aktivitas kerja minimal 100 karakter bersih (kurang ${100 - planLen} karakter lagi).`);
            return;
        }

        if (!gpsPayload || gpsPayload.accuracy > maxAccuracyMeters || !user?.has_face_data || !!activeLeave || !isWorkDay) {
            return;
        }

        setFaceModalMode('regular');
        setFaceCapture(null);
        setShowFaceModal(true);
    };

    const handleOpenOvertimeModal = () => {
        if (!gpsPayload || gpsPayload.accuracy > maxAccuracyMeters || gpsPayload.predicted_work_type !== 'WFO' || !user?.has_face_data || !todayOvertime) {
            return;
        }
        setModalGpsError(null);
        setFaceModalMode('overtime');
        setFaceCapture(null);
        setShowFaceModal(true);
    };

    const closeFaceModal = () => {
        if (submitting || refreshingGps) return;
        setShowFaceModal(false);
        setFaceCapture(null);
        setModalGpsError(null);
    };

    const handleManualRefreshInModal = async () => {
        setRefreshingGps(true);
        setModalGpsError(null);
        try {
            const fresh = await osmRef.current?.refreshLocation();
            if (!fresh) {
                setModalGpsError('Gagal mengambil lokasi GPS baru. Pastikan izin lokasi browser aktif.');
            } else if (fresh.accuracy > maxAccuracyMeters) {
                setModalGpsError(`Akurasi GPS masih terlalu lebar (±${fresh.accuracy}m > ${maxAccuracyMeters}m).`);
            }
        } finally {
            setRefreshingGps(false);
        }
    };

    const handleConfirmClockIn = async () => {
        if (!faceCapture || submitting || refreshingGps) return;

        const freshGps = await ensureFreshGps();
        if (!freshGps) return;

        if (faceModalMode === 'overtime' && freshGps.predicted_work_type !== 'WFO') {
            setModalGpsError(
                `Posisi GPS terbaru terdeteksi di luar radius kantor (WFA · jarak ${freshGps.distance_meters ?? '?'}m). Lembur wajib WFO.`
            );
            return;
        }

        setSubmitting(true);

        const locationBody = {
            latitude: freshGps.latitude,
            longitude: freshGps.longitude,
            accuracy: freshGps.accuracy,
            sampled_at: freshGps.sampled_at,
            location_nonce: freshGps.location_nonce,
            samples: freshGps.samples.map((s) => ({
                latitude: s.latitude,
                longitude: s.longitude,
                accuracy: s.accuracy,
                timestamp: s.timestamp,
            })),
        };

        if (faceModalMode === 'overtime' && todayOvertime) {
            router.post(
                `/overtimes/${todayOvertime.id}/clock-in`,
                {
                    ...locationBody,
                    face_descriptor: faceCapture.descriptor,
                    face_snapshot: faceCapture.snapshotBase64,
                },
                {
                    onSuccess: () => {
                        gpsConsumedRef.current = true;
                        setShowFaceModal(false);
                        setFaceCapture(null);
                        setModalGpsError(null);
                        void osmRef.current?.refreshLocation();
                    },
                    onFinish: () => setSubmitting(false),
                }
            );
            return;
        }

        router.post(
            '/attendance/clock-in',
            {
                activity: planText,
                ...locationBody,
                face_descriptor: faceCapture.descriptor,
                face_snapshot: faceCapture.snapshotBase64,
            },
            {
                onSuccess: () => {
                    gpsConsumedRef.current = true;
                    setShowFaceModal(false);
                    setFaceCapture(null);
                    setModalGpsError(null);
                    void osmRef.current?.refreshLocation();
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleClockOut = async () => {
        if (submitting || refreshingGps) return;

        const freshGps = await ensureFreshGps();
        if (!freshGps) return;

        setSubmitting(true);

        router.post(
            '/attendance/clock-out',
            {
                latitude: freshGps.latitude,
                longitude: freshGps.longitude,
                accuracy: freshGps.accuracy,
                sampled_at: freshGps.sampled_at,
                location_nonce: freshGps.location_nonce,
                samples: freshGps.samples.map((s) => ({
                    latitude: s.latitude,
                    longitude: s.longitude,
                    accuracy: s.accuracy,
                    timestamp: s.timestamp,
                })),
            },
            {
                onSuccess: () => {
                    gpsConsumedRef.current = true;
                    void osmRef.current?.refreshLocation();
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleSaveRealisasi = (e: React.FormEvent) => {
        e.preventDefault();
        if (!todayAttendance) return;
        setRealisasiClientError(null);

        if (realisasiLen < 50) {
            setRealisasiClientError(`Realisasi pekerjaan minimal 50 karakter bersih (kurang ${50 - realisasiLen} karakter lagi).`);
            return;
        }

        setSubmitting(true);

        router.post(
            '/attendance/realisasi',
            {
                work_attendance_id: todayAttendance.id,
                realisasi: realisasiText,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingRealisasi(false);
                    setRealisasiClientError(null);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleOvertimeClockOut = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!todayOvertime || submitting || refreshingGps) return;
        setOvertimeRealisasiClientError(null);

        if (overtimeRealisasiLen < 20) {
            setOvertimeRealisasiClientError(`Realisasi hasil lembur minimal 20 karakter bersih (kurang ${20 - overtimeRealisasiLen} karakter lagi).`);
            return;
        }

        const freshGps = await ensureFreshGps();
        if (!freshGps) return;

        if (freshGps.predicted_work_type !== 'WFO') {
            setModalGpsError('Clock-Out lembur wajib berada di area WFO kantor.');
            return;
        }

        setSubmitting(true);

        router.post(
            `/overtimes/${todayOvertime.id}/clock-out`,
            {
                realisasi: overtimeRealisasi,
                latitude: freshGps.latitude,
                longitude: freshGps.longitude,
                accuracy: freshGps.accuracy,
                sampled_at: freshGps.sampled_at,
                location_nonce: freshGps.location_nonce,
                samples: freshGps.samples.map((s) => ({
                    latitude: s.latitude,
                    longitude: s.longitude,
                    accuracy: s.accuracy,
                    timestamp: s.timestamp,
                })),
            },
            {
                onSuccess: () => {
                    gpsConsumedRef.current = true;
                    void osmRef.current?.refreshLocation();
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const firstName = user?.name?.split(' ')[0] || 'Rekan Kerja';
    const isPlanReady = planLen >= 100;
    const isFaceReady = Boolean(user?.has_face_data);
    const isGpsReady = Boolean(gpsPayload);
    const isGpsAccuracyOk = Boolean(gpsPayload && gpsPayload.accuracy <= maxAccuracyMeters);
    const canSubmitClockIn = !submitting && !refreshingGps && isGpsReady && isGpsAccuracyOk && isFaceReady && !activeLeave && isWorkDay;

    return (
        <AppLayout
            title="Presensi Kerja Harian"
            subtitle="Pantau kehadiran, verifikasi lokasi GPS, dan catat aktivitas harian Anda"
            activePath="/attendance"
        >
            <Head title="Presensi Kerja" />

            {/* Personal Greeting & Live Clock Hero Banner */}
            <div className="pk-hero-card p-4 mb-4">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-lg-7">
                        <div className="d-flex align-items-center gap-2 mb-2">
                            <span className="pk-badge-soft pk-badge-accent">
                                <Calendar size={12} />
                                {nowClock.toLocaleDateString('id-ID', {
                                    weekday: 'long',
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric',
                                })}
                            </span>
                            {todayAttendance && !todayAttendance.clock_out_at && !todayAttendance.missed_clock_out && (
                                <span className="pk-badge-soft pk-badge-success">
                                    <span className="pk-dot pk-dot-pulse" style={{ backgroundColor: 'var(--pk-success)' }} />
                                    Sedang Bekerja ({todayAttendance.work_type})
                                </span>
                            )}
                            {todayAttendance && !todayAttendance.clock_out_at && todayAttendance.missed_clock_out && (
                                <span className="pk-badge-soft pk-badge-danger">
                                    Tidak Presensi Pulang (Lewat 19:00 WIB)
                                </span>
                            )}
                            {todayAttendance && todayAttendance.clock_out_at && (
                                <span className="pk-badge-soft pk-badge-success">
                                    <CheckCircle2 size={12} /> Shift Selesai
                                </span>
                            )}
                        </div>
                        <h2 className="h4 fw-bold mb-1 pk-heading">
                            {getGreeting(nowClock)}, {firstName}
                        </h2>
                        <p className="mb-0" style={{ fontSize: '0.86rem', color: 'var(--pk-muted)' }}>
                            {user?.position || user?.role?.name || 'Karyawan'} · {user?.department?.name || 'Umum'}
                            {schedule && (
                                <>
                                    {' '}· Shift <strong>{schedule.name}</strong> ({schedule.start_time.slice(0, 5)}–{schedule.end_time.slice(0, 5)})
                                </>
                            )}
                        </p>
                    </div>

                    <div className="col-12 col-lg-5">
                        <div className="d-flex flex-column align-items-lg-end gap-2">
                            <div className="d-flex align-items-center gap-3">
                                <div className="pk-icon-box pk-icon-box-lg pk-icon-accent d-none d-sm-inline-flex">
                                    <Clock size={22} />
                                </div>
                                <div className="text-lg-end">
                                    <div className="pk-clock-display tabular-nums">
                                        {nowClock.toLocaleTimeString('id-ID', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            second: '2-digit',
                                        })}
                                    </div>
                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                        Zona Waktu {user?.timezone || 'Asia/Jakarta'}
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex flex-wrap justify-content-lg-end gap-2 mt-1">
                                <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                    <Wifi size={12} /> IP {clientIp}
                                </span>
                                <span className={`pk-badge-soft ${isFaceReady ? 'pk-badge-success' : 'pk-badge-danger'}`}>
                                    <ScanFace size={12} /> {isFaceReady ? 'Biometrik Aktif' : 'Belum Registrasi Wajah'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Ringkasan Kehadiran Pribadi Bulan Ini */}
            <div className="row g-3 mb-4">
                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">
                                {monthlyStats.isCurrentMonth ? 'Hadir Bulan Ini' : 'Total Riwayat'}
                            </span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                <CalendarCheck2 size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">
                            {monthlyStats.totalDays}{' '}
                            <span className="fs-6 fw-medium" style={{ color: 'var(--pk-muted)' }}>hari</span>
                        </div>
                        <div className="mt-1" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                            {monthlyStats.onTimeCount} tepat waktu · {monthlyStats.lateCount} terlambat
                        </div>
                    </div>
                </div>

                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Ketepatan Waktu</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-success">
                                <CheckCircle2 size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{monthlyStats.onTimePct}%</div>
                        <div className="pk-progress-track mt-2">
                            <div
                                className={`pk-progress-fill ${monthlyStats.onTimePct >= 80 ? 'is-success' : 'is-warning'}`}
                                style={{ width: `${monthlyStats.onTimePct}%` }}
                            />
                        </div>
                    </div>
                </div>

                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Komposisi WFO / WFA</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-warning">
                                <Building2 size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">
                            {monthlyStats.wfoCount}{' '}
                            <span className="fs-6 fw-normal" style={{ color: 'var(--pk-muted)' }}>/ {monthlyStats.wfaCount}</span>
                        </div>
                        <div className="mt-1" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                            {monthlyStats.wfoCount} di kantor · {monthlyStats.wfaCount} jarak jauh
                        </div>
                    </div>
                </div>

                <div className="col-6 col-xl-3">
                    <div className="pk-kpi-card">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className="pk-kpi-label">Akumulasi Jam Kerja</span>
                            <span className="pk-icon-box pk-icon-box-sm pk-icon-neutral">
                                <Timer size={16} />
                            </span>
                        </div>
                        <div className="pk-kpi-value tabular-nums">{monthlyStats.hoursLabel}</div>
                        <div className="mt-1" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                            Dari {monthlyStats.totalDays} catatan terakhir
                        </div>
                    </div>
                </div>
            </div>

            {/* Alert Banners */}
            {errors.general && (
                <div className="pk-banner pk-banner-danger mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <AlertTriangle size={17} /> <span>{errors.general}</span>
                    </div>
                </div>
            )}
            {(errors.location || (!showFaceModal && modalGpsError)) && (
                <div className="pk-banner pk-banner-danger mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <MapPin size={17} /> <span>{modalGpsError || errors.location}</span>
                    </div>
                </div>
            )}
            {errors.face && !showFaceModal && (
                <div className="pk-banner pk-banner-danger mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <ScanFace size={17} /> <span>{errors.face}</span>
                    </div>
                </div>
            )}

            {!isWorkDay && (
                <div className="pk-banner pk-banner-info mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <Calendar size={17} style={{ color: 'var(--pk-accent)' }} />
                        <span>
                            {holidayName ? (
                                <>
                                    Hari ini libur: <strong>{holidayName}</strong>. Presensi harian ditutup.
                                </>
                            ) : (
                                <>
                                    <strong>{nonWorkDayReason || 'Hari ini di luar jadwal hari kerja aktif.'}</strong> Presensi reguler ditutup (HRD dapat mengatur hari kerja aktif pada menu Jadwal &amp; Libur).
                                </>
                            )}
                        </span>
                    </div>
                </div>
            )}

            {activeLeave && (
                <div className="pk-banner pk-banner-warning mb-3">
                    <div className="d-flex align-items-center gap-2">
                        <AlertTriangle size={17} style={{ color: 'var(--pk-warning)' }} />
                        <span>
                            Anda sedang dalam masa cuti disetujui ({activeLeave.leave_type?.name}):{' '}
                            <strong>{activeLeave.reason}</strong>.
                        </span>
                    </div>
                </div>
            )}

            {!isFaceReady && (
                <div className="pk-banner pk-banner-warning mb-4">
                    <div className="d-flex align-items-center gap-3">
                        <span className="pk-icon-box pk-icon-box-sm pk-icon-warning">
                            <ScanFace size={17} />
                        </span>
                        <div>
                            <div className="fw-semibold">
                                {user?.face_driver_mismatch
                                    ? 'Perlu Daftar Ulang Biometrik Wajah'
                                    : 'Biometrik Wajah Belum Terdaftar'}
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--pk-muted)' }}>
                                {user?.face_driver_mismatch
                                    ? canManageFace
                                        ? 'Data wajah sebelumnya tidak kompatibel dengan mesin verifikasi aktif saat ini. Daftarkan ulang wajah Anda di menu Verifikasi Wajah.'
                                        : 'Data wajah Anda perlu didaftarkan ulang oleh HRD/Admin agar sesuai dengan mesin verifikasi aktif.'
                                    : canManageFace
                                    ? 'Daftarkan wajah Anda terlebih dahulu agar tombol Clock-In dapat digunakan.'
                                    : 'Hubungi HRD atau Super Admin untuk pendaftaran data biometrik wajah pertama kali.'}
                            </div>
                        </div>
                    </div>
                    {canManageFace && (
                        <Link href="/face" className="btn pk-btn-primary btn-sm px-3 py-2">
                            {user?.face_driver_mismatch ? 'Daftar Ulang Wajah' : 'Daftar Wajah Sekarang'}
                        </Link>
                    )}
                </div>
            )}

            {/* Main 2-Column Workspace: Smart Clock-In + OpenStreetMap */}
            <div className="row g-4 mb-4">
                <div className="col-12 col-xl-6 d-flex flex-column">
                    {!todayAttendance && (
                        <form onSubmit={handleOpenFaceModal} className="pk-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                            <div>
                                <div className="d-flex align-items-start gap-2 mb-3">
                                    <div className="pk-icon-box pk-icon-accent">
                                        <FileText size={18} />
                                    </div>
                                    <div>
                                        <h2 className="h6 fw-bold mb-0">Smart Clock-In &amp; Rencana Kerja</h2>
                                        <p className="mb-0" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                            Lengkapi 3 syarat kesiapan di bawah sebelum memindai wajah Clock-In.
                                        </p>
                                    </div>
                                </div>

                                {/* 3-Step Readiness Checklist */}
                                <div className="pk-readiness-grid mb-3">
                                    <div className={`pk-check-pill ${isGpsReady && isGpsAccuracyOk ? 'is-ready' : isGpsReady && !isGpsAccuracyOk ? 'is-error' : ''}`}>
                                        <MapPin
                                            size={16}
                                            className="flex-shrink-0"
                                            style={{ color: isGpsReady && isGpsAccuracyOk ? 'var(--pk-success)' : isGpsReady ? 'var(--pk-danger)' : 'var(--pk-muted)' }}
                                        />
                                        <div className="min-w-0">
                                            <div className="fw-semibold" style={{ fontSize: '0.74rem' }}>1. Lokasi GPS</div>
                                            <div className="text-truncate tabular-nums" style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>
                                                {gpsPayload
                                                    ? isGpsAccuracyOk
                                                        ? `${gpsPayload.predicted_work_type} · ±${gpsPayload.accuracy}m`
                                                        : `Akurasi rendah (±${gpsPayload.accuracy}m)`
                                                    : 'Memindai...'}
                                            </div>
                                        </div>
                                    </div>

                                    <div className={`pk-check-pill ${isFaceReady ? 'is-ready' : 'is-error'}`}>
                                        <ScanFace
                                            size={16}
                                            className="flex-shrink-0"
                                            style={{ color: isFaceReady ? 'var(--pk-success)' : 'var(--pk-danger)' }}
                                        />
                                        <div className="min-w-0">
                                            <div className="fw-semibold" style={{ fontSize: '0.74rem' }}>2. Data Wajah</div>
                                            <div className="text-truncate" style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>
                                                {isFaceReady ? 'Siap dipindai' : 'Belum terdaftar'}
                                            </div>
                                        </div>
                                    </div>

                                    <div className={`pk-check-pill ${isPlanReady ? 'is-ready' : ''}`}>
                                        <CheckCircle2
                                            size={16}
                                            className="flex-shrink-0"
                                            style={{ color: isPlanReady ? 'var(--pk-success)' : 'var(--pk-muted)' }}
                                        />
                                        <div className="min-w-0">
                                            <div className="fw-semibold" style={{ fontSize: '0.74rem' }}>3. Rencana</div>
                                            <div className="text-truncate tabular-nums" style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>
                                                {isPlanReady ? `${planLen} karakter` : `Kurang ${100 - planLen} kar`}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Quick Activity Starter Chips */}
                                <div className="mb-2">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <label className="form-label small fw-semibold mb-0">
                                            Rencana Aktivitas Hari Ini
                                        </label>
                                        <span className={`pk-badge-soft tabular-nums ${isPlanReady ? 'pk-badge-success' : 'pk-badge-neutral'}`}>
                                            {planLen} / 100 karakter
                                        </span>
                                    </div>

                                    <textarea
                                        rows={5}
                                        className={`form-control mb-2 ${errors.activity || planClientError ? 'is-invalid' : ''}`}
                                        value={planText}
                                        onChange={(e) => {
                                            setPlanText(e.target.value);
                                            if (planClientError) setPlanClientError(null);
                                        }}
                                        placeholder="Tuliskan target dan rincian tugas yang akan Anda kerjakan hari ini secara jelas (minimal 100 karakter bersih)..."
                                        required
                                    />

                                    {/* Live Progress Bar */}
                                    <div className="pk-progress-track mb-2">
                                        <div
                                            className={`pk-progress-fill ${isPlanReady ? 'is-success' : ''}`}
                                            style={{ width: `${planPercent}%` }}
                                        />
                                    </div>

                                    {(errors.activity || errors.cleaned_plan || planClientError) && (
                                        <div className="invalid-feedback d-block mb-2">
                                            {errors.activity || errors.cleaned_plan || planClientError}
                                        </div>
                                    )}

                                    <div className="d-flex flex-wrap align-items-center gap-2 mt-2 mb-3">
                                        <span className="d-inline-flex align-items-center gap-1" style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                            <Sparkles size={12} /> Template cepat:
                                        </span>
                                        {QUICK_PLAN_TEMPLATES.map((tpl) => (
                                            <button
                                                key={tpl.label}
                                                type="button"
                                                className="pk-chip-btn"
                                                onClick={() => {
                                                    setPlanText(tpl.text);
                                                    setPlanClientError(null);
                                                }}
                                            >
                                                + {tpl.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                disabled={!canSubmitClockIn}
                            >
                                <Play size={16} />
                                {!isWorkDay
                                    ? holidayName
                                        ? `Hari Libur (${holidayName})`
                                        : 'Hari Ini Di Luar Jadwal Hari Kerja'
                                    : activeLeave
                                    ? 'Sedang Dalam Masa Cuti'
                                    : !isGpsReady
                                    ? 'Menunggu Lokasi GPS Terkunci...'
                                    : !isGpsAccuracyOk
                                    ? 'Akurasi GPS Belum Memenuhi Syarat'
                                    : !isFaceReady
                                    ? user?.face_driver_mismatch
                                        ? 'Perlu Daftar Ulang Wajah'
                                        : 'Wajah Belum Terdaftar HRD/Admin'
                                    : submitting || refreshingGps
                                    ? 'Memproses Clock-In...'
                                    : 'Lanjut Pindai Wajah & Mulai Kerja'}
                            </button>
                        </form>
                    )}

                    {/* Active Shift State vs Missed Clock-Out (Cutoff 19:00 WIB) */}
                    {todayAttendance && !todayAttendance.clock_out_at && todayAttendance.missed_clock_out && (
                        <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                            <div>
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                    <span className="pk-badge-soft pk-badge-danger">
                                        Tidak Presensi Pulang
                                    </span>
                                    <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                        Masuk {todayAttendance.clock_in_at ? new Date(todayAttendance.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                    </span>
                                </div>

                                <div className="pk-banner pk-banner-danger mb-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <AlertTriangle size={18} />
                                        <div>
                                            <div className="fw-semibold">Batas Presensi Pulang (19:00 WIB) Terlewat</div>
                                            <div style={{ fontSize: '0.8rem' }}>
                                                Durasi kerja otomatis tidak dihitung (<strong>0m</strong>) dan tercatat sebagai <strong>Tidak Presensi Pulang</strong>.
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-3 rounded-3" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.85rem' }}>
                                    <div className="fw-semibold mb-1">Rencana Kerja Tercatat</div>
                                    <div style={{ color: 'var(--pk-text-secondary)' }}>
                                        {todayAttendance.activity?.plan_description}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {todayAttendance && !todayAttendance.clock_out_at && !todayAttendance.missed_clock_out && (
                        <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                            <div>
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                                    <span className="pk-badge-soft pk-badge-success">
                                        <span className="pk-dot pk-dot-pulse" style={{ backgroundColor: 'var(--pk-success)' }} />
                                        Sedang Bekerja · {todayAttendance.work_type}
                                    </span>
                                    <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                        Masuk {todayAttendance.clock_in_at ? new Date(todayAttendance.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                    </span>
                                </div>

                                <div
                                    className="p-4 rounded-4 text-center mb-4"
                                    style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                                >
                                    <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }} className="mb-1">
                                        Durasi Kerja Berjalan
                                    </div>
                                    <div className="pk-clock-display tabular-nums" style={{ color: 'var(--pk-accent)' }}>
                                        {todayAttendance.clock_in_at
                                            ? formatElapsed(todayAttendance.clock_in_at, nowClock)
                                            : todayAttendance.work_duration_label}
                                    </div>
                                </div>

                                <div className="p-3 rounded-3 mb-4" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.85rem' }}>
                                    <div className="fw-semibold mb-1 d-flex align-items-center gap-2">
                                        <FileText size={14} style={{ color: 'var(--pk-accent)' }} />
                                        Rencana Kerja Tercatat
                                    </div>
                                    <div style={{ color: 'var(--pk-text-secondary)' }}>
                                        {todayAttendance.activity?.plan_description}
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="btn btn-danger w-100 py-2 d-flex align-items-center justify-content-center gap-2 fw-semibold"
                                style={{ borderRadius: 10 }}
                                onClick={() => void handleClockOut()}
                                disabled={submitting || refreshingGps || !gpsPayload || !isGpsAccuracyOk}
                            >
                                <Square size={16} />
                                {!gpsPayload
                                    ? 'Aktifkan GPS untuk Clock-Out...'
                                    : !isGpsAccuracyOk
                                    ? 'Akurasi GPS Belum Memenuhi Syarat'
                                    : refreshingGps
                                    ? 'Memperbarui Lokasi GPS...'
                                    : submitting
                                    ? 'Mencatat Clock-Out...'
                                    : 'Clock-Out / Selesai Bekerja'}
                            </button>
                        </div>
                    )}

                    {/* Completed Shift + Realisasi Form / Saved Confirmation */}
                    {todayAttendance && todayAttendance.clock_out_at && (
                        <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
                            <div>
                                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                    <span className="pk-badge-soft pk-badge-success">
                                        <CheckCircle2 size={14} /> Presensi Hari Ini Selesai ({todayAttendance.status})
                                    </span>
                                    <span className="pk-badge-soft pk-badge-accent tabular-nums">
                                        Total {todayAttendance.work_duration_label}
                                    </span>
                                </div>

                                <div className="row g-2 mb-3" style={{ fontSize: '0.8rem' }}>
                                    <div className="col-6">
                                        <div className="p-2 px-3 rounded-3" style={{ background: 'var(--pk-surface-subtle)' }}>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>Clock-In</div>
                                            <div className="fw-bold tabular-nums">
                                                {todayAttendance.clock_in_at ? new Date(todayAttendance.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="col-6">
                                        <div className="p-2 px-3 rounded-3" style={{ background: 'var(--pk-surface-subtle)' }}>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--pk-muted)' }}>Clock-Out</div>
                                            <div className="fw-bold tabular-nums">
                                                {new Date(todayAttendance.clock_out_at).toLocaleTimeString('id-ID')}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {hasSavedRealisasi && !editingRealisasi ? (
                                    <div className="d-flex flex-column gap-3">
                                        <div className="pk-banner pk-banner-success mb-0">
                                            <div className="d-flex align-items-start gap-2">
                                                <CheckCircle2 size={17} className="flex-shrink-0 mt-1" style={{ color: 'var(--pk-success)' }} />
                                                <div style={{ fontSize: '0.83rem' }}>
                                                    <div className="fw-semibold">Realisasi Pekerjaan Tersimpan</div>
                                                    <div style={{ color: 'var(--pk-text-secondary)' }}>
                                                        Laporan hasil kerja hari ini sudah tercatat di sistem &amp; dapat dilihat pada Detail Riwayat maupun Dashboard HRD.
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            className="p-3 rounded-3"
                                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.84rem' }}
                                        >
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <span className="fw-semibold d-flex align-items-center gap-1">
                                                    <FileText size={14} style={{ color: 'var(--pk-accent)' }} />
                                                    Realisasi Tercatat
                                                </span>
                                                <span className="pk-badge-soft pk-badge-success" style={{ fontSize: '0.7rem' }}>
                                                    Tersimpan
                                                </span>
                                            </div>
                                            <div style={{ color: 'var(--pk-text-secondary)', whiteSpace: 'pre-wrap' }}>
                                                {todayAttendance.activity?.realisasi_description}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <form id="pk-realisasi-form" onSubmit={handleSaveRealisasi}>
                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <label className="form-label small fw-semibold mb-0">Realisasi Pekerjaan Hari Ini</label>
                                            <span className={`pk-badge-soft tabular-nums ${realisasiLen >= 50 ? 'pk-badge-success' : 'pk-badge-neutral'}`}>
                                                {realisasiLen} / 50 karakter
                                            </span>
                                        </div>

                                        <textarea
                                            rows={4}
                                            className={`form-control mb-2 ${errors.realisasi || errors.cleaned_realisasi || realisasiClientError ? 'is-invalid' : ''}`}
                                            value={realisasiText}
                                            onChange={(e) => {
                                                setRealisasiText(e.target.value);
                                                if (realisasiClientError) setRealisasiClientError(null);
                                            }}
                                            placeholder="Ringkas hasil pekerjaan yang telah Anda selesaikan hari ini..."
                                            required
                                        />
                                        <div className="pk-progress-track mb-2">
                                            <div
                                                className={`pk-progress-fill ${realisasiLen >= 50 ? 'is-success' : ''}`}
                                                style={{ width: `${realisasiPercent}%` }}
                                            />
                                        </div>
                                        {(errors.realisasi || errors.cleaned_realisasi || realisasiClientError) && (
                                            <div className="invalid-feedback d-block mb-2">
                                                {errors.realisasi || errors.cleaned_realisasi || realisasiClientError}
                                            </div>
                                        )}
                                    </form>
                                )}
                            </div>

                            {hasSavedRealisasi && !editingRealisasi ? (
                                <div className="d-flex gap-2 mt-3">
                                    <button
                                        type="button"
                                        className="btn pk-btn-ghost flex-grow-1 py-2 d-inline-flex align-items-center justify-content-center gap-2"
                                        onClick={() => setEditingRealisasi(true)}
                                    >
                                        <Pencil size={14} /> Edit Realisasi Kerja
                                    </button>
                                    <button
                                        type="button"
                                        className="btn pk-btn-primary py-2 px-3 d-inline-flex align-items-center justify-content-center gap-2"
                                        onClick={() => setDetailTarget(todayAttendance)}
                                    >
                                        <Eye size={14} /> Lihat Detail
                                    </button>
                                </div>
                            ) : (
                                <div className="d-flex gap-2 mt-2">
                                    {hasSavedRealisasi && (
                                        <button
                                            type="button"
                                            className="btn pk-btn-ghost py-2 px-3"
                                            onClick={() => {
                                                setRealisasiText(todayAttendance.activity?.realisasi_description || '');
                                                setRealisasiClientError(null);
                                                setEditingRealisasi(false);
                                            }}
                                            disabled={submitting}
                                        >
                                            Batal
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        form="pk-realisasi-form"
                                        className="btn pk-btn-primary flex-grow-1 py-2"
                                        disabled={submitting}
                                    >
                                        {submitting
                                            ? 'Menyimpan Realisasi...'
                                            : hasSavedRealisasi
                                            ? 'Perbarui Realisasi Kerja'
                                            : 'Simpan Realisasi Kerja'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Panel Kanan: Peta OpenStreetMap */}
                <div className="col-12 col-xl-6">
                    <OsmLocationCard
                        ref={osmRef}
                        offices={officeLocations}
                        onLocationReady={handleLocationReady}
                        maxAccuracyMeters={maxAccuracyMeters}
                    />
                </div>
            </div>

            {/* Panel Lembur Hari Ini (WFO Only & ACC HRD · 1x Scan Tutup Reguler + Masuk Lembur) */}
            {todayOvertime && (
                <div className="pk-card p-3 p-md-4 mb-4" style={{ borderLeft: '4px solid var(--pk-accent)' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                        <div className="d-flex align-items-start gap-2">
                            <div className="pk-icon-box pk-icon-accent">
                                <Timer size={18} />
                            </div>
                            <div>
                                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                    <h2 className="h6 fw-bold mb-0">Lembur WFO Hari Ini</h2>
                                    <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                        {todayOvertime.planned_start_time.slice(0, 5)} – {todayOvertime.planned_end_time.slice(0, 5)}
                                    </span>
                                    <span className={`pk-badge-soft ${
                                        todayOvertime.status === 'completed' ? 'pk-badge-success'
                                            : todayOvertime.status === 'pending' ? 'pk-badge-warning'
                                            : todayOvertime.status === 'missed_checkout' ? 'pk-badge-danger'
                                            : 'pk-badge-accent'
                                    }`}>
                                        {todayOvertime.duration_label}
                                    </span>
                                </div>
                                <div style={{ fontSize: '0.84rem', color: 'var(--pk-text-secondary)' }}>
                                    {todayOvertime.reason}
                                </div>
                            </div>
                        </div>
                        <Link href="/overtimes" className="btn pk-btn-ghost btn-sm">
                            Riwayat Lembur
                        </Link>
                    </div>

                    {todayOvertime.status === 'pending' && (
                        <div className="pk-banner pk-banner-warning mb-0">
                            Pengajuan lembur Anda masih menunggu persetujuan HRD/Admin. Tidak diperbolehkan memulai lembur sebelum disetujui.
                        </div>
                    )}

                    {todayOvertime.status === 'approved' && !todayOvertime.clock_in_at && (
                        <div className="d-flex flex-column gap-3">
                            <div className={`pk-banner ${gpsPayload?.predicted_work_type === 'WFO' ? 'pk-banner-info' : 'pk-banner-warning'} mb-0`}>
                                <div className="d-flex align-items-center gap-2">
                                    <Building2 size={16} />
                                    <span>
                                        {gpsPayload
                                            ? gpsPayload.predicted_work_type === 'WFO'
                                                ? `GPS terverifikasi di area kantor (WFO · jarak ${gpsPayload.distance_meters ?? 0}m). Siap presensi lembur.`
                                                : `Anda berada di luar radius kantor (WFA · jarak ${gpsPayload.distance_meters ?? '?'}m). Lembur hanya bisa dijalankan di area WFO kantor.`
                                            : 'Menunggu kunci lokasi GPS OpenStreetMap...'}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="btn pk-btn-primary py-2 d-flex align-items-center justify-content-center gap-2"
                                onClick={handleOpenOvertimeModal}
                                disabled={submitting || refreshingGps || !gpsPayload || !isGpsAccuracyOk || gpsPayload.predicted_work_type !== 'WFO' || !isFaceReady}
                            >
                                <ScanFace size={16} />
                                {!gpsPayload
                                    ? 'Menunggu Lokasi GPS...'
                                    : !isGpsAccuracyOk
                                    ? 'Akurasi GPS Belum Memenuhi Syarat'
                                    : gpsPayload.predicted_work_type !== 'WFO'
                                    ? 'Wajib Berada di Kantor (WFO) untuk Lembur'
                                    : !isFaceReady
                                    ? user?.face_driver_mismatch
                                        ? 'Perlu Daftar Ulang Wajah'
                                        : 'Wajah Belum Terdaftar HRD/Admin'
                                    : todayAttendance && !todayAttendance.clock_out_at && !todayAttendance.missed_clock_out
                                    ? 'Akhiri Reguler & Mulai Lembur WFO (1x Scan Wajah)'
                                    : 'Mulai Presensi Lembur WFO (1x Scan Wajah)'}
                            </button>
                        </div>
                    )}

                    {todayOvertime.status === 'approved' && todayOvertime.clock_in_at && !todayOvertime.clock_out_at && !todayOvertime.missed_clock_out && (
                        <form onSubmit={handleOvertimeClockOut} className="d-flex flex-column gap-3">
                            <div className="p-3 rounded-3 d-flex flex-wrap justify-content-between align-items-center gap-2" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}>
                                <div>
                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>Durasi Lembur Berjalan</div>
                                    <div className="fs-4 fw-bold tabular-nums" style={{ color: 'var(--pk-accent)' }}>
                                        {formatElapsed(todayOvertime.clock_in_at, nowClock)}
                                    </div>
                                </div>
                                <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                    Maks {Math.floor((todayOvertime.max_duration_minutes || 180) / 60)}j {(todayOvertime.max_duration_minutes || 180) % 60}m sesuai ACC
                                </span>
                            </div>

                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label small fw-semibold mb-0">
                                        Realisasi Hasil Lembur (min 20 karakter bersih)
                                    </label>
                                    <span className={`pk-badge-soft tabular-nums ${overtimeRealisasiLen >= 20 ? 'pk-badge-success' : 'pk-badge-neutral'}`}>
                                        {overtimeRealisasiLen} / 20 karakter
                                    </span>
                                </div>
                                <textarea
                                    rows={3}
                                    className={`form-control mb-2 ${errors.overtime_realisasi || overtimeRealisasiClientError ? 'is-invalid' : ''}`}
                                    value={overtimeRealisasi}
                                    onChange={(e) => {
                                        setOvertimeRealisasi(e.target.value);
                                        if (overtimeRealisasiClientError) setOvertimeRealisasiClientError(null);
                                    }}
                                    placeholder="Ringkas hasil pekerjaan yang telah diselesaikan selama lembur di kantor..."
                                    required
                                />
                                <div className="pk-progress-track mb-2">
                                    <div
                                        className={`pk-progress-fill ${overtimeRealisasiLen >= 20 ? 'is-success' : ''}`}
                                        style={{ width: `${overtimeRealisasiPercent}%` }}
                                    />
                                </div>
                                {(errors.overtime_realisasi || overtimeRealisasiClientError) && (
                                    <div className="invalid-feedback d-block">
                                        {errors.overtime_realisasi || overtimeRealisasiClientError}
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="btn btn-danger py-2 d-flex align-items-center justify-content-center gap-2 fw-semibold"
                                disabled={submitting || refreshingGps || !gpsPayload || !isGpsAccuracyOk || gpsPayload.predicted_work_type !== 'WFO'}
                            >
                                <Square size={16} />
                                {!gpsPayload
                                    ? 'Menunggu Lokasi GPS...'
                                    : !isGpsAccuracyOk
                                    ? 'Akurasi GPS Belum Memenuhi Syarat'
                                    : gpsPayload.predicted_work_type !== 'WFO'
                                    ? 'Clock-Out Lembur Wajib di Area WFO Kantor'
                                    : refreshingGps
                                    ? 'Memperbarui Lokasi GPS...'
                                    : submitting
                                    ? 'Menyimpan...'
                                    : 'Selesai Lembur (Clock-Out WFO)'}
                            </button>
                        </form>
                    )}

                    {todayOvertime.status === 'completed' && todayOvertime.realisasi_description && (
                        <div className="p-3 rounded-3" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.84rem' }}>
                            <div className="fw-semibold mb-1">Realisasi Lembur Selesai ({todayOvertime.duration_label})</div>
                            <div style={{ color: 'var(--pk-text-secondary)' }}>{todayOvertime.realisasi_description}</div>
                        </div>
                    )}
                </div>
            )}

            {/* Riwayat Presensi Pribadi */}
            <div className="pk-card p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                    <div>
                        <h2 className="h6 fw-bold mb-0">Riwayat Presensi Anda</h2>
                        <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Menampilkan {filteredHistory.length} dari {history.length} catatan terbaru
                        </div>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <div className="input-group input-group-sm" style={{ width: 210 }}>
                            <span className="input-group-text">
                                <Search size={13} />
                            </span>
                            <input
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Cari tanggal / aktivitas..."
                                value={historySearch}
                                onChange={(e) => setHistorySearch(e.target.value)}
                            />
                        </div>
                        <div className="d-flex gap-1">
                            {(['ALL', 'WFO', 'WFA', 'SUSPICIOUS'] as const).map((f) => (
                                <button
                                    key={f}
                                    type="button"
                                    className={`pk-chip-btn ${historyFilter === f ? 'active' : ''}`}
                                    onClick={() => setHistoryFilter(f)}
                                >
                                    {f === 'ALL' ? 'Semua' : f === 'SUSPICIOUS' ? 'Anomali' : f}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table pk-table align-middle">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Jam Masuk / Pulang</th>
                                <th>Durasi</th>
                                <th>Mode</th>
                                <th>Status</th>
                                <th className="text-end">Catatan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredHistory.length === 0 ? (
                                <tr>
                                    <td colSpan={6}>
                                        <div className="pk-empty-state">
                                            <div className="pk-empty-icon">
                                                <Calendar size={24} />
                                            </div>
                                            <div className="fw-semibold mb-1" style={{ color: 'var(--pk-text)' }}>
                                                {history.length === 0
                                                    ? 'Belum ada catatan presensi'
                                                    : 'Tidak ada data yang cocok dengan filter'}
                                            </div>
                                            <div style={{ fontSize: '0.8rem', maxWidth: 340 }}>
                                                {history.length === 0
                                                    ? 'Setelah Anda melakukan Clock-In pertama, riwayat lengkap beserta peta lokasi akan tampil di sini.'
                                                    : 'Coba ubah kata kunci pencarian atau pilih filter "Semua".'}
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredHistory.map((item) => (
                                    <tr key={item.id}>
                                        <td className="tabular-nums fw-semibold">{item.date}</td>
                                        <td className="tabular-nums">
                                            <span>{item.clock_in_at ? new Date(item.clock_in_at).toLocaleTimeString('id-ID') : '-'}</span>
                                            <span className="mx-1" style={{ color: 'var(--pk-muted)' }}>→</span>
                                            <span>{item.clock_out_at ? new Date(item.clock_out_at).toLocaleTimeString('id-ID') : 'Aktif'}</span>
                                        </td>
                                        <td className="tabular-nums fw-medium">{item.work_duration_label}</td>
                                        <td>
                                            <span className={`pk-badge-soft ${item.work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                {item.work_type}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-wrap align-items-center gap-1">
                                                <span className={`pk-badge-soft ${item.status === 'Hadir' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                                    {item.status}
                                                </span>
                                                {item.is_location_suspicious && (
                                                    <span className="pk-badge-soft pk-badge-danger">Anomali GPS</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="text-end">
                                            <button
                                                type="button"
                                                className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-1"
                                                onClick={() => setDetailTarget(item)}
                                            >
                                                <Eye size={14} /> Detail &amp; Peta
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Popup Modal Verifikasi Wajah Live */}
            {showFaceModal && gpsPayload && (
                <div className="pk-modal-backdrop" onClick={closeFaceModal}>
                    <div className="pk-modal-panel p-4" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
                        <div className="d-flex justify-content-between align-items-center pb-3 mb-3" style={{ borderBottom: '1px solid var(--pk-border)' }}>
                            <div className="d-flex align-items-center gap-2">
                                <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <ScanFace size={17} />
                                </div>
                                <div>
                                    <h3 className="h6 fw-bold mb-0">
                                        {faceModalMode === 'overtime'
                                            ? 'Verifikasi Wajah Masuk Lembur WFO (1x Scan)'
                                            : 'Verifikasi Wajah Live (Clock-In)'}
                                    </h3>
                                    <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                        {faceModalMode === 'overtime'
                                            ? todayAttendance && !todayAttendance.clock_out_at && !todayAttendance.missed_clock_out
                                                ? 'Sekaligus menutup presensi reguler & memulai sesi lembur WFO'
                                                : 'Konfirmasi wajah untuk memulai presensi lembur WFO'
                                            : 'Tahap 2 dari 2 · Konfirmasi identitas biometrik'}
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="btn pk-btn-ghost btn-sm p-1"
                                onClick={closeFaceModal}
                                disabled={submitting}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div
                            className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 mb-3"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.78rem' }}
                        >
                            <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                                <MapPin size={13} style={{ color: 'var(--pk-accent)' }} />
                                {gpsPayload.predicted_work_type}: {gpsPayload.latitude.toFixed(5)}, {gpsPayload.longitude.toFixed(5)}
                            </span>
                            <span className="d-inline-flex align-items-center gap-1 fw-semibold tabular-nums" style={{ color: 'var(--pk-success)' }}>
                                <CheckCircle2 size={13} />{' '}
                                {faceModalMode === 'overtime' ? 'Mode Lembur: Wajib WFO' : `Rencana: ${planLen} karakter`}
                            </span>
                        </div>

                        {errors.face && <div className="pk-banner pk-banner-danger mb-3">{errors.face}</div>}
                        {(modalGpsError || errors.location) && (
                            <div className="pk-banner pk-banner-danger mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <span style={{ fontSize: '0.82rem' }}>{modalGpsError || errors.location}</span>
                                <button
                                    type="button"
                                    className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-1"
                                    onClick={() => void handleManualRefreshInModal()}
                                    disabled={refreshingGps || submitting}
                                >
                                    <RefreshCw size={13} className={refreshingGps ? 'spin' : ''} />
                                    {refreshingGps ? 'Memindai...' : 'Ambil Ulang Lokasi'}
                                </button>
                            </div>
                        )}
                        {errors.general && (
                            <div className="pk-banner pk-banner-danger mb-3" style={{ fontSize: '0.82rem' }}>
                                {errors.general}
                            </div>
                        )}
                        {(errors.activity || errors.cleaned_plan) && (
                            <div className="pk-banner pk-banner-warning mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <span style={{ fontSize: '0.82rem' }}>{errors.activity || errors.cleaned_plan}</span>
                                <button
                                    type="button"
                                    className="btn pk-btn-ghost btn-sm"
                                    onClick={closeFaceModal}
                                    disabled={submitting}
                                >
                                    Perbaiki Rencana Kerja
                                </button>
                            </div>
                        )}

                        <FaceScannerWidget embedded title="" onCaptured={setFaceCapture} />

                        <div className="d-flex justify-content-end gap-2 mt-4 pt-3" style={{ borderTop: '1px solid var(--pk-border)' }}>
                            <button
                                type="button"
                                className="btn pk-btn-ghost px-3"
                                onClick={closeFaceModal}
                                disabled={submitting || refreshingGps}
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                className="btn pk-btn-primary d-inline-flex align-items-center gap-2 px-4"
                                onClick={() => void handleConfirmClockIn()}
                                disabled={!faceCapture || submitting || refreshingGps}
                            >
                                <Play size={15} />
                                {refreshingGps
                                    ? 'Memperbarui Lokasi GPS...'
                                    : submitting
                                    ? 'Memproses...'
                                    : !faceCapture
                                    ? 'Pindai Wajah Dulu'
                                    : faceModalMode === 'overtime'
                                    ? 'Konfirmasi & Mulai Lembur WFO'
                                    : 'Konfirmasi & Mulai Kerja'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <AttendanceDetailModal attendance={detailTarget} onClose={() => setDetailTarget(null)} />
        </AppLayout>
    );
}
