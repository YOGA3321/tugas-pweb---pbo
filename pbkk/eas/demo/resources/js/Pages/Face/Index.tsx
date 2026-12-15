import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { CheckCircle2, ScanFace } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import FaceScannerWidget from '@/Components/FaceScannerWidget';
import type { CapturedFaceResult } from '@/lib/faceApi';
import type { SharedPageProps } from '@/types';

interface Props {
    faceData: {
        status: string;
        driver: string;
        quality_score: number | null;
        last_scanned_at: string | null;
        descriptor_length: number;
    } | null;
    activeDriver: string;
}

export default function FaceIndex({ faceData, activeDriver }: Props) {
    const { errors } = usePage<SharedPageProps>().props;
    const [capture, setCapture] = useState<CapturedFaceResult | null>(null);
    const [saving, setSaving] = useState(false);

    const handleEnroll = (e: React.FormEvent) => {
        e.preventDefault();
        if (!capture) return;
        setSaving(true);

        router.post(
            '/face/enroll',
            {
                face_descriptor: capture.descriptor,
                face_snapshot: capture.snapshotBase64,
                quality_score: capture.qualityScore,
            },
            {
                onFinish: () => setSaving(false),
            }
        );
    };

    return (
        <AppLayout title="Verifikasi & Registrasi Wajah" activePath="/face">
            <Head title="Verifikasi Wajah" />

            <div className="row g-4">
                <div className="col-12 col-lg-7">
                    <FaceScannerWidget
                        title="Pindai Wajah untuk Pendaftaran Biometrik"
                        onCaptured={setCapture}
                    />
                </div>

                <div className="col-12 col-lg-5">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <ScanFace size={20} style={{ color: 'var(--pk-accent)' }} />
                            <h2 className="h6 fw-bold mb-0">Status Profil Wajah</h2>
                        </div>

                        {errors.face && <div className="alert alert-danger py-2 px-3 small">{errors.face}</div>}

                        <div className="p-3 rounded-3 mb-3" style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.86rem' }}>
                            <div className="d-flex justify-content-between mb-2">
                                <span style={{ color: 'var(--pk-muted)' }}>Driver Aktif</span>
                                <strong className="text-uppercase">{activeDriver}</strong>
                            </div>
                            <div className="d-flex justify-content-between mb-2">
                                <span style={{ color: 'var(--pk-muted)' }}>Status</span>
                                {faceData?.status === 'scanned' ? (
                                    <span className="pk-badge-soft pk-badge-success">
                                        <CheckCircle2 size={13} /> Terdaftar ({faceData.descriptor_length}D)
                                    </span>
                                ) : (
                                    <span className="pk-badge-soft pk-badge-danger">Belum Terdaftar</span>
                                )}
                            </div>
                            <div className="d-flex justify-content-between">
                                <span style={{ color: 'var(--pk-muted)' }}>Terakhir Diperbarui</span>
                                <strong>{faceData?.last_scanned_at || '-'}</strong>
                            </div>
                        </div>

                        <form onSubmit={handleEnroll}>
                            <button
                                type="submit"
                                className="btn pk-btn-primary w-100 py-2"
                                disabled={!capture || saving}
                            >
                                {saving ? 'Menyimpan Data Wajah...' : 'Simpan / Perbarui Data Wajah Saya'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
