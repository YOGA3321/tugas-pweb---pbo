import { useCallback, useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { Camera, CheckCircle2, RefreshCw, ScanFace, ShieldCheck, Sparkles, VideoOff } from 'lucide-react';
import { captureFaceFromVideo, ensureFaceModelsLoaded, type CapturedFaceResult } from '@/lib/faceApi';
import type { SharedPageProps } from '@/types';

interface Props {
    title?: string;
    onCaptured: (result: CapturedFaceResult | null) => void;
    embedded?: boolean;
    autoStart?: boolean;
}

export default function FaceScannerWidget({
    title = 'Verifikasi Wajah Live (Face Recognition)',
    onCaptured,
    embedded = false,
    autoStart = true,
}: Props) {
    const { faceDriver } = usePage<SharedPageProps>().props;
    const isAzureDriver = faceDriver === 'azure';
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const mountedRef = useRef(true);
    const startingRef = useRef(false);

    const [cameraActive, setCameraActive] = useState(false);
    const [loadingModel, setLoadingModel] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [captured, setCaptured] = useState<CapturedFaceResult | null>(null);

    const stopCamera = useCallback(() => {
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    }, []);

    const startCamera = useCallback(async () => {
        if (startingRef.current || streamRef.current) return;
        startingRef.current = true;
        setErrorMsg(null);
        setLoadingModel(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false,
            });
            if (!mountedRef.current) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }
            streamRef.current = stream;
            if (mountedRef.current) {
                setCameraActive(true);
            }

            if (!isAzureDriver) {
                void ensureFaceModelsLoaded().catch((modelErr: unknown) => {
                    if (mountedRef.current) {
                        setErrorMsg(
                            modelErr instanceof Error
                                ? `Model biometrik 128D gagal dimuat (${modelErr.message}).`
                                : 'Model biometrik 128D gagal dimuat.'
                        );
                    }
                });
            }
        } catch (err: unknown) {
            if (mountedRef.current) {
                setErrorMsg(
                    err instanceof Error
                        ? `Kamera tidak dapat diakses (${err.message}). Izinkan akses kamera di browser.`
                        : 'Kamera gagal diakses.'
                );
            }
        } finally {
            startingRef.current = false;
            if (mountedRef.current) {
                setLoadingModel(false);
            }
        }
    }, [isAzureDriver]);

    // Pasang stream kamera ke elemen <video> setelah DOM commit agar tidak pernah layar hitam saat Retake
    useEffect(() => {
        if (!cameraActive || captured || !streamRef.current || !videoRef.current) return;
        const videoEl = videoRef.current;
        if (videoEl.srcObject !== streamRef.current) {
            videoEl.srcObject = streamRef.current;
        }
        void videoEl.play().catch(() => {
            // Abaikan AbortError sementara jika elemen baru di-mount ulang
        });
    }, [cameraActive, captured]);

    useEffect(() => {
        mountedRef.current = true;
        if (autoStart) {
            void startCamera();
        }
        return () => {
            mountedRef.current = false;
            stopCamera();
        };
    }, [autoStart, startCamera, stopCamera]);

    const handleCapture = async () => {
        if (!videoRef.current) return;
        setProcessing(true);
        setErrorMsg(null);

        try {
            let result: CapturedFaceResult;
            if (isAzureDriver) {
                const canvas = document.createElement('canvas');
                canvas.width = videoRef.current.videoWidth || 640;
                canvas.height = videoRef.current.videoHeight || 480;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                }
                result = {
                    descriptor: [],
                    snapshotBase64: canvas.toDataURL('image/jpeg', 0.9),
                    qualityScore: 95,
                };
            } else {
                result = await captureFaceFromVideo(videoRef.current);
            }
            setCaptured(result);
            onCaptured(result);
            stopCamera();
        } catch (err: unknown) {
            setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses wajah.');
        } finally {
            setProcessing(false);
        }
    };

    const handleRetake = () => {
        setCaptured(null);
        onCaptured(null);
        startCamera();
    };

    return (
        <div className={embedded ? '' : 'pk-card p-3 p-md-4'}>
            {(title || captured) && (
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    {title ? (
                        <div className="d-flex align-items-start gap-2">
                            <div className="pk-icon-box pk-icon-accent">
                                <ScanFace size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">{title}</h2>
                                <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                    {isAzureDriver
                                        ? 'Verifikasi biometrik presisi via Azure Cognitive Services Face AI'
                                        : 'Ekstraksi vektor biometrik 128D secara lokal di perangkat Anda'}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Posisikan wajah di dalam bingkai oval dengan pencahayaan cukup.
                        </div>
                    )}
                    {captured && (
                        <span className="pk-badge-soft pk-badge-success">
                            <CheckCircle2 size={14} /> Wajah Terkunci ({captured.qualityScore}%)
                        </span>
                    )}
                </div>
            )}

            {errorMsg && (
                <div className="pk-banner pk-banner-warning mb-3" style={{ fontSize: '0.82rem' }}>
                    {errorMsg}
                </div>
            )}

            {captured ? (
                <div>
                    <div className="pk-scanner-stage mb-3">
                        <img
                            src={captured.snapshotBase64}
                            alt="Face Snapshot"
                            className="pk-video-frame"
                            style={{ transform: 'none' }}
                        />
                        <div
                            className="position-absolute bottom-0 start-0 end-0 p-2 px-3 d-flex justify-content-between align-items-center"
                            style={{ background: 'linear-gradient(transparent, rgba(9, 11, 16, 0.85))', color: '#fff', fontSize: '0.78rem' }}
                        >
                            <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                                <ShieldCheck size={15} style={{ color: '#4ade80' }} />{' '}
                                {isAzureDriver ? 'Foto Siap Diverifikasi Azure AI' : 'Vektor 128D Siap Diverifikasi'}
                            </span>
                            <span className="tabular-nums opacity-75">Skor {captured.qualityScore}%</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="btn pk-btn-ghost btn-sm w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                        onClick={handleRetake}
                    >
                        <RefreshCw size={14} /> Ambil Ulang Foto Wajah
                    </button>
                </div>
            ) : (
                <div>
                    <div className="pk-scanner-stage mb-3">
                        <video ref={videoRef} playsInline muted className="pk-video-frame" />

                        {cameraActive && (
                            <>
                                <div className="pk-scanner-overlay">
                                    <div className="pk-face-oval">
                                        <div className="pk-scan-beam" />
                                    </div>
                                </div>
                                <div
                                    className="position-absolute top-0 start-0 m-2 px-2 py-1 rounded-pill d-inline-flex align-items-center gap-1"
                                    style={{ background: 'rgba(9, 11, 16, 0.68)', color: '#fff', fontSize: '0.72rem' }}
                                >
                                    <span className="pk-dot pk-dot-pulse" style={{ backgroundColor: '#22c55e' }} />
                                    Kamera Aktif
                                </div>
                                <div
                                    className="position-absolute bottom-0 start-0 end-0 text-center py-2 px-3"
                                    style={{ background: 'linear-gradient(transparent, rgba(9, 11, 16, 0.78))', color: 'rgba(255,255,255,0.88)', fontSize: '0.76rem' }}
                                >
                                    Hadapkan wajah lurus ke kamera &amp; pastikan cahaya merata
                                </div>
                            </>
                        )}

                        {!cameraActive && (
                            <div
                                className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white p-4 text-center"
                                style={{
                                    background: 'radial-gradient(circle at 50% 35%, rgba(14, 165, 233, 0.18), rgba(9, 11, 16, 0.92))',
                                }}
                            >
                                <div
                                    className="rounded-circle d-flex align-items-center justify-content-center mb-3"
                                    style={{ width: 64, height: 64, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)' }}
                                >
                                    <VideoOff size={28} className="opacity-75" />
                                </div>
                                <div className="fw-semibold mb-1">
                                    {loadingModel ? 'Menyalakan Kamera Otomatis...' : 'Kamera Belum Aktif'}
                                </div>
                                <div className="small mb-3" style={{ color: 'rgba(226, 232, 240, 0.72)', maxWidth: 280 }}>
                                    {loadingModel
                                        ? isAzureDriver
                                            ? 'Menghubungkan stream kamera untuk verifikasi Azure Face AI...'
                                            : 'Menyiapkan stream kamera & model biometrik 128D...'
                                        : 'Izinkan akses kamera pada browser lalu klik tombol di bawah untuk mengaktifkan ulang.'}
                                </div>
                                <button
                                    type="button"
                                    className="btn pk-btn-primary btn-sm px-4 py-2 d-inline-flex align-items-center gap-2"
                                    onClick={startCamera}
                                    disabled={loadingModel}
                                >
                                    <Sparkles size={15} />
                                    {loadingModel ? 'Menyalakan Kamera...' : 'Aktifkan Ulang Kamera'}
                                </button>
                            </div>
                        )}
                    </div>

                    {cameraActive && (
                        <button
                            type="button"
                            className="btn pk-btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
                            onClick={handleCapture}
                            disabled={processing}
                        >
                            <Camera size={16} />
                            {processing
                                ? isAzureDriver
                                    ? 'Memproses Foto Wajah...'
                                    : 'Menganalisis Vektor Wajah 128D...'
                                : 'Pindai & Kunci Wajah'}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
