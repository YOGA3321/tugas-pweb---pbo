import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, VideoOff } from 'lucide-react';
import { captureFaceFromVideo, ensureFaceModelsLoaded, type CapturedFaceResult } from '@/lib/faceApi';

interface Props {
    title?: string;
    onCaptured: (result: CapturedFaceResult | null) => void;
    embedded?: boolean;
}

export default function FaceScannerWidget({
    title = 'Verifikasi Wajah Live (Face Recognition)',
    onCaptured,
    embedded = false,
}: Props) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [cameraActive, setCameraActive] = useState(false);
    const [loadingModel, setLoadingModel] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [captured, setCaptured] = useState<CapturedFaceResult | null>(null);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    }, []);

    const startCamera = useCallback(async () => {
        setErrorMsg(null);
        setLoadingModel(true);

        try {
            await ensureFaceModelsLoaded();
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false,
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }
            setCameraActive(true);
        } catch (err: unknown) {
            setErrorMsg(
                err instanceof Error
                    ? `Kamera tidak dapat diakses (${err.message}). Izinkan kamera di browser.`
                    : 'Kamera gagal diakses.'
            );
        } finally {
            setLoadingModel(false);
        }
    }, []);

    useEffect(() => {
        return () => stopCamera();
    }, [stopCamera]);

    const handleCapture = async () => {
        if (!videoRef.current) return;
        setProcessing(true);
        setErrorMsg(null);

        try {
            const result = await captureFaceFromVideo(videoRef.current);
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
            <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                <div>
                    {title && <h2 className="h6 fw-bold mb-1">{title}</h2>}
                    <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                        Ekstraksi vektor wajah 128D langsung di browser (aman di Shared Hosting).
                    </div>
                </div>
                {captured && (
                    <span className="pk-badge-soft pk-badge-success">
                        <CheckCircle2 size={14} /> Wajah Siap ({captured.qualityScore}%)
                    </span>
                )}
            </div>

            {errorMsg && (
                <div className="alert alert-warning py-2 px-3 rounded-3 mb-3" style={{ fontSize: '0.82rem' }}>
                    {errorMsg}
                </div>
            )}

            {captured ? (
                <div>
                    <img
                        src={captured.snapshotBase64}
                        alt="Face Snapshot"
                        className="pk-video-frame mb-3"
                        style={{ transform: 'none' }}
                    />
                    <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
                        onClick={handleRetake}
                    >
                        <RefreshCw size={14} /> Ambil Ulang Foto Wajah
                    </button>
                </div>
            ) : (
                <div>
                    <div className="position-relative mb-3">
                        <video ref={videoRef} playsInline muted className="pk-video-frame" />
                        {!cameraActive && (
                            <div
                                className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white rounded-3"
                                style={{ background: 'rgba(15, 23, 42, 0.78)' }}
                            >
                                <VideoOff size={32} className="mb-2 opacity-75" />
                                <div className="small mb-3">Kamera belum diaktifkan</div>
                                <button
                                    type="button"
                                    className="btn pk-btn-primary btn-sm px-3"
                                    onClick={startCamera}
                                    disabled={loadingModel}
                                >
                                    {loadingModel ? 'Memuat Model AI...' : 'Aktifkan Kamera Wajah'}
                                </button>
                            </div>
                        )}
                    </div>

                    {cameraActive && (
                        <button
                            type="button"
                            className="btn pk-btn-primary w-100 d-flex align-items-center justify-content-center gap-2"
                            onClick={handleCapture}
                            disabled={processing}
                        >
                            <Camera size={16} />
                            {processing ? 'Menganalisis Wajah 128D...' : 'Pindai & Kunci Wajah'}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
