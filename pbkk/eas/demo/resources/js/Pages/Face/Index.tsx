import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { CheckCircle2, Cpu, Eye, ScanFace, ShieldAlert, ShieldCheck, UserCheck, Users, X } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import FaceScannerWidget from '@/Components/FaceScannerWidget';
import SearchableSelect, { type SearchableOption } from '@/Components/SearchableSelect';
import type { CapturedFaceResult } from '@/lib/faceApi';
import type { SharedPageProps } from '@/types';

interface FaceSummary {
    status: string;
    driver: string;
    quality_score: number | null;
    last_scanned_at: string | null;
    descriptor_length: number;
    photo_url?: string | null;
}

interface ManageableUser {
    id: number;
    name: string;
    email: string;
    employee_code?: string | null;
    position?: string | null;
    role_name?: string | null;
    department_name?: string | null;
    face_data: FaceSummary | null;
}

interface Props {
    faceData: FaceSummary | null;
    activeDriver: string;
    canEnrollOthers: boolean;
    manageableUsers: ManageableUser[];
    initialTargetUserId: number;
}

export default function FaceIndex({
    faceData,
    activeDriver,
    canEnrollOthers,
    manageableUsers,
    initialTargetUserId,
}: Props) {
    const { auth, errors } = usePage<SharedPageProps>().props;
    const [capture, setCapture] = useState<CapturedFaceResult | null>(null);
    const [targetUserId, setTargetUserId] = useState<number>(initialTargetUserId || auth.user?.id || 0);
    const [scannerResetKey, setScannerResetKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [zoomedPhotoUrl, setZoomedPhotoUrl] = useState<string | null>(null);

    const handleSelectTargetUser = (nextId: number) => {
        if (nextId !== targetUserId) {
            setTargetUserId(nextId);
            setCapture(null);
            setScannerResetKey((k) => k + 1);
        }
    };

    const selectedTarget = useMemo(
        () => manageableUsers.find((u) => u.id === targetUserId) || null,
        [manageableUsers, targetUserId]
    );

    const userOptions: SearchableOption[] = useMemo(
        () =>
            manageableUsers.map((u) => ({
                value: u.id,
                label: u.name,
                sublabel: [u.employee_code || u.email, u.role_name, u.department_name]
                    .filter(Boolean)
                    .join(' · '),
                keywords: `${u.name} ${u.employee_code || ''} ${u.email} ${u.role_name || ''} ${u.department_name || ''} ${u.face_data?.status === 'scanned' ? 'terdaftar' : 'belum'}`,
                badge: u.face_data?.status === 'scanned' ? 'Terdaftar' : 'Belum',
                badgeTone: u.face_data?.status === 'scanned' ? 'success' : 'warning',
            })),
        [manageableUsers]
    );

    const enrolledCount = useMemo(
        () => manageableUsers.filter((u) => u.face_data?.status === 'scanned').length,
        [manageableUsers]
    );

    const displayedFaceData: FaceSummary | null = canEnrollOthers
        ? selectedTarget?.face_data || null
        : faceData;

    const handleEnroll = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canEnrollOthers || !capture || !targetUserId) return;
        setSaving(true);

        router.post(
            '/face/enroll',
            {
                target_user_id: targetUserId,
                face_descriptor: capture.descriptor,
                face_snapshot: capture.snapshotBase64,
                quality_score: capture.qualityScore,
            },
            {
                onSuccess: () => {
                    setCapture(null);
                    setScannerResetKey((k) => k + 1);
                },
                onFinish: () => setSaving(false),
            }
        );
    };

    const handleVerifyTest = () => {
        if (!capture) return;
        setSaving(true);

        router.post(
            '/face/verify-test',
            {
                face_descriptor: capture.descriptor,
                face_snapshot: capture.snapshotBase64,
            },
            {
                onFinish: () => setSaving(false),
            }
        );
    };

    const pageTitle = canEnrollOthers ? 'Manajemen & Verifikasi Wajah' : 'Cek Kecocokan Wajah';
    const scannerTitle = canEnrollOthers
        ? `Pindai Wajah: ${selectedTarget?.name || 'Pengguna'}`
        : 'Pindai Wajah untuk Uji Biometrik';

    return (
        <AppLayout
            title={pageTitle}
            subtitle={
                canEnrollOthers
                    ? 'Daftarkan, perbarui, dan uji data biometrik wajah karyawan'
                    : 'Uji kecocokan wajah Anda terhadap profil biometrik yang terdaftar'
            }
            activePath="/face"
        >
            <Head title={pageTitle} />

            {canEnrollOthers && (
                <div className="row g-3 mb-4">
                    <div className="col-6 col-md-4">
                        <div className="pk-kpi-card">
                            <div className="d-flex justify-content-between align-items-start mb-1">
                                <span className="pk-kpi-label">Karyawan Terdaftar</span>
                                <span className="pk-icon-box pk-icon-box-sm pk-icon-success">
                                    <ShieldCheck size={16} />
                                </span>
                            </div>
                            <div className="pk-kpi-value tabular-nums">
                                {enrolledCount}{' '}
                                <span className="fs-6 fw-normal" style={{ color: 'var(--pk-muted)' }}>/ {manageableUsers.length}</span>
                            </div>
                            <div className="pk-progress-track mt-2">
                                <div
                                    className="pk-progress-fill is-success"
                                    style={{
                                        width: `${manageableUsers.length > 0 ? Math.round((enrolledCount / manageableUsers.length) * 100) : 0}%`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-md-4">
                        <div className="pk-kpi-card">
                            <div className="d-flex justify-content-between align-items-start mb-1">
                                <span className="pk-kpi-label">Belum Registrasi</span>
                                <span className="pk-icon-box pk-icon-box-sm pk-icon-warning">
                                    <Users size={16} />
                                </span>
                            </div>
                            <div className="pk-kpi-value tabular-nums">{manageableUsers.length - enrolledCount}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>Perlu enrollment HRD/Admin</div>
                        </div>
                    </div>
                    <div className="col-12 col-md-4">
                        <div className="pk-kpi-card">
                            <div className="d-flex justify-content-between align-items-start mb-1">
                                <span className="pk-kpi-label">Engine Biometrik</span>
                                <span className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <Cpu size={16} />
                                </span>
                            </div>
                            <div className="pk-kpi-value text-uppercase">{activeDriver}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                {activeDriver === 'azure' ? 'Azure Cognitive Services 1-to-1' : 'FaceAPI 128D Vector Matching'}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="row g-4">
                <div className="col-12 col-lg-7">
                    <FaceScannerWidget key={scannerResetKey} title={scannerTitle} onCaptured={setCapture} />
                </div>

                <div className="col-12 col-lg-5 d-flex flex-column gap-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <ScanFace size={17} />
                                </div>
                                <h2 className="h6 fw-bold mb-0">
                                    {canEnrollOthers ? 'Pendaftaran Biometrik' : 'Profil Biometrik Anda'}
                                </h2>
                            </div>
                            <span className="pk-badge-soft pk-badge-accent text-uppercase">{activeDriver}</span>
                        </div>

                        {errors.face && <div className="pk-banner pk-banner-danger mb-3">{errors.face}</div>}

                        {canEnrollOthers ? (
                            <div className="mb-3">
                                <label className="form-label small fw-semibold d-flex align-items-center gap-1">
                                    <Users size={14} /> Pilih Karyawan / Pengguna Target
                                </label>
                                <SearchableSelect
                                    options={userOptions}
                                    value={targetUserId}
                                    onChange={(val) => handleSelectTargetUser(Number(val))}
                                    placeholder="Pilih karyawan target..."
                                    searchPlaceholder="Cari nama, NRP/NIP, departemen, atau status..."
                                    emptyText="Pengguna tidak ditemukan."
                                    ariaLabel="Pilih Karyawan Target"
                                />
                                {selectedTarget && (
                                    <div className="mt-2 d-flex flex-wrap gap-1">
                                        <span className="pk-badge-soft pk-badge-neutral">{selectedTarget.role_name}</span>
                                        <span className="pk-badge-soft pk-badge-neutral">{selectedTarget.department_name || 'Umum'}</span>
                                        <span className="pk-badge-soft pk-badge-neutral">{selectedTarget.email}</span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="pk-banner pk-banner-info mb-3" style={{ fontSize: '0.82rem' }}>
                                <div className="d-flex align-items-start gap-2">
                                    <ShieldAlert size={16} className="flex-shrink-0 mt-1" style={{ color: 'var(--pk-accent)' }} />
                                    <div>
                                        Anda dapat menguji kecocokan wajah Anda dengan biometrik tersimpan. Pendaftaran atau pembaruan wajah hanya dilakukan oleh <strong>HRD / Super Admin</strong>.
                                    </div>
                                </div>
                            </div>
                        )}

                        <div
                            className="p-3 rounded-3 mb-3 d-flex flex-column gap-2"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.84rem' }}
                        >
                            <div className="d-flex justify-content-between align-items-center">
                                <span style={{ color: 'var(--pk-muted)' }}>Pemilik Data</span>
                                <strong>{canEnrollOthers ? selectedTarget?.name : auth.user?.name}</strong>
                            </div>
                            <div className="d-flex justify-content-between align-items-center">
                                <span style={{ color: 'var(--pk-muted)' }}>Status Biometrik</span>
                                {displayedFaceData?.status === 'scanned' ? (
                                    <span className="pk-badge-soft pk-badge-success">
                                        <CheckCircle2 size={13} />{' '}
                                        {displayedFaceData.driver === 'azure'
                                            ? 'Terdaftar (Azure AI)'
                                            : `Terdaftar (${displayedFaceData.descriptor_length}D)`}
                                    </span>
                                ) : (
                                    <span className="pk-badge-soft pk-badge-danger">Belum Terdaftar</span>
                                )}
                            </div>
                            <div className="d-flex justify-content-between align-items-center">
                                <span style={{ color: 'var(--pk-muted)' }}>Skor Kualitas</span>
                                <strong className="tabular-nums">
                                    {displayedFaceData?.quality_score ? `${displayedFaceData.quality_score}%` : '-'}
                                </strong>
                            </div>
                            <div className="d-flex justify-content-between align-items-center">
                                <span style={{ color: 'var(--pk-muted)' }}>Terakhir Diperbarui</span>
                                <strong className="tabular-nums">{displayedFaceData?.last_scanned_at || '-'}</strong>
                            </div>
                        </div>

                        {/* Foto Wajah Terdaftar sebagai Pembanding */}
                        <div
                            className="p-3 rounded-3 mb-3"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                        >
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="small fw-semibold">Foto Wajah Pembanding</span>
                                {displayedFaceData?.photo_url && (
                                    <button
                                        type="button"
                                        className="btn btn-link btn-sm p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                                        style={{ fontSize: '0.75rem' }}
                                        onClick={() => setZoomedPhotoUrl(displayedFaceData.photo_url || null)}
                                    >
                                        <Eye size={13} /> Perbesar
                                    </button>
                                )}
                            </div>

                            <div className="row g-2">
                                <div className={capture?.snapshotBase64 ? 'col-6' : 'col-12'}>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }} className="mb-1">
                                        Foto Terdaftar (Server)
                                    </div>
                                    {displayedFaceData?.photo_url ? (
                                        <button
                                            type="button"
                                            className="p-0 border-0 bg-transparent w-100 rounded-3 overflow-hidden d-block"
                                            style={{
                                                aspectRatio: '4 / 3',
                                                background: '#0b1220',
                                                border: '1px solid var(--pk-border)',
                                                cursor: 'pointer',
                                            }}
                                            onClick={() => setZoomedPhotoUrl(displayedFaceData.photo_url || null)}
                                        >
                                            <img
                                                src={displayedFaceData.photo_url}
                                                alt="Foto Wajah Terdaftar"
                                                className="w-100 h-100"
                                                style={{ objectFit: 'cover' }}
                                            />
                                        </button>
                                    ) : (
                                        <div
                                            className="rounded-3 d-flex flex-column align-items-center justify-content-center text-center p-2"
                                            style={{
                                                aspectRatio: '4 / 3',
                                                border: '1px dashed var(--pk-border)',
                                                color: 'var(--pk-muted)',
                                                fontSize: '0.76rem',
                                            }}
                                        >
                                            <ScanFace size={22} className="mb-1 opacity-50" />
                                            {displayedFaceData?.status === 'scanned'
                                                ? 'File foto belum tersimpan di server'
                                                : 'Belum ada foto wajah tersimpan'}
                                        </div>
                                    )}
                                </div>

                                {capture?.snapshotBase64 && (
                                    <div className="col-6">
                                        <div style={{ fontSize: '0.72rem', color: 'var(--pk-muted)' }} className="mb-1">
                                            Hasil Scan Kamera
                                        </div>
                                        <div
                                            className="rounded-3 overflow-hidden"
                                            style={{
                                                aspectRatio: '4 / 3',
                                                background: '#0b1220',
                                                border: '1px solid var(--pk-accent)',
                                            }}
                                        >
                                            <img
                                                src={capture.snapshotBase64}
                                                alt="Hasil Scan Live"
                                                className="w-100 h-100"
                                                style={{ objectFit: 'cover' }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {canEnrollOthers ? (
                            <div className="d-flex flex-column gap-2">
                                <form onSubmit={handleEnroll}>
                                    <button
                                        type="submit"
                                        className="btn pk-btn-primary w-100 py-2"
                                        disabled={!capture || saving || !targetUserId}
                                    >
                                        {saving
                                            ? 'Menyimpan Biometrik...'
                                            : targetUserId === auth.user?.id
                                            ? 'Simpan / Perbarui Wajah Saya'
                                            : `Daftarkan Wajah ${selectedTarget?.name || 'Karyawan'}`}
                                    </button>
                                </form>

                                {faceData?.status === 'scanned' && (
                                    <button
                                        type="button"
                                        className="btn pk-btn-ghost w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                        disabled={!capture || saving}
                                        onClick={handleVerifyTest}
                                    >
                                        <UserCheck size={16} />
                                        Uji Kecocokan Wajah Saya
                                    </button>
                                )}
                            </div>
                        ) : faceData?.status === 'scanned' ? (
                            <button
                                type="button"
                                className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                                disabled={!capture || saving}
                                onClick={handleVerifyTest}
                            >
                                <UserCheck size={16} />
                                {saving ? 'Memverifikasi Wajah...' : 'Cek Kecocokan Wajah Saya'}
                            </button>
                        ) : (
                            <div className="pk-banner pk-banner-warning" style={{ fontSize: '0.82rem' }}>
                                Data wajah Anda belum terdaftar. Silakan temui <strong>HRD / Super Admin</strong> untuk pendaftaran wajah pertama kali.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {zoomedPhotoUrl && (
                <div
                    className="modal d-block"
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.7)', zIndex: 1060 }}
                    onClick={() => setZoomedPhotoUrl(null)}
                >
                    <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content pk-card border-0 p-3">
                            <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                                <span className="fw-bold small">
                                    Foto Wajah Pembanding: {canEnrollOthers ? selectedTarget?.name : auth.user?.name}
                                </span>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary"
                                    onClick={() => setZoomedPhotoUrl(null)}
                                >
                                    <X size={14} />
                                </button>
                            </div>
                            <div className="rounded-3 overflow-hidden" style={{ background: '#0b1220' }}>
                                <img src={zoomedPhotoUrl} alt="Foto Wajah Terdaftar" className="w-100" style={{ objectFit: 'contain', maxHeight: 420 }} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
