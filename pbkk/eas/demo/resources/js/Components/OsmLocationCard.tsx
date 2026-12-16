import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, CheckCircle2, Compass, MapPin, Navigation, RefreshCw } from 'lucide-react';
import type { GpsSample, OfficeLocation } from '@/types';

export interface VerifiedGpsPayload {
    latitude: number;
    longitude: number;
    accuracy: number;
    sampled_at: string;
    sampledAtMs: number;
    location_nonce: string;
    samples: GpsSample[];
    distance_meters: number | null;
    predicted_work_type: 'WFO' | 'WFA';
}

export interface OsmLocationCardHandle {
    refreshLocation: () => Promise<VerifiedGpsPayload | null>;
}

interface Props {
    offices: OfficeLocation[];
    onLocationReady: (payload: VerifiedGpsPayload | null) => void;
    maxAccuracyMeters?: number;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function readSinglePosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Browser Anda tidak mendukung Geolocation GPS.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 12000,
        });
    });
}

const OsmLocationCard = forwardRef<OsmLocationCardHandle, Props>(function OsmLocationCard(
    { offices, onLocationReady, maxAccuracyMeters = 5000 },
    ref
) {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const userLayerRef = useRef<L.LayerGroup | null>(null);
    const activeScanRef = useRef<Promise<VerifiedGpsPayload | null> | null>(null);

    const [scanning, setScanning] = useState(false);
    const [gpsData, setGpsData] = useState<VerifiedGpsPayload | null>(null);
    const [gpsError, setGpsError] = useState<string | null>(null);

    const scanLocation = useCallback(async (): Promise<VerifiedGpsPayload | null> => {
        if (activeScanRef.current) {
            return activeScanRef.current;
        }

        const promise = (async (): Promise<VerifiedGpsPayload | null> => {
            setScanning(true);
            setGpsError(null);

            try {
                const nonceRes = await fetch('/attendance/location-challenge', {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                if (!nonceRes.ok) {
                    throw new Error('Gagal mendapatkan challenge token lokasi dari server.');
                }
                const { nonce } = (await nonceRes.json()) as { nonce: string };

                // Ambil 3 sampel live untuk validasi konsistensi anti-spoofing
                const samples: GpsSample[] = [];
                for (let i = 0; i < 3; i++) {
                    const pos = await readSinglePosition();
                    samples.push({
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude,
                        accuracy: pos.coords.accuracy,
                        timestamp: pos.timestamp,
                    });
                    if (i < 2) {
                        await new Promise((r) => setTimeout(r, 450));
                    }
                }

                const last = samples[samples.length - 1];
                let nearestDist: number | null = null;
                let predictedType: 'WFO' | 'WFA' = 'WFA';

                for (const off of offices) {
                    const d = haversineMeters(last.latitude, last.longitude, off.latitude, off.longitude);
                    if (nearestDist === null || d < nearestDist) {
                        nearestDist = d;
                        predictedType = d <= off.radius_meters ? 'WFO' : 'WFA';
                    }
                }

                const payload: VerifiedGpsPayload = {
                    latitude: last.latitude,
                    longitude: last.longitude,
                    accuracy: Math.round(last.accuracy * 10) / 10,
                    sampled_at: new Date().toISOString(),
                    sampledAtMs: Date.now(),
                    location_nonce: nonce,
                    samples,
                    distance_meters: nearestDist !== null ? Math.round(nearestDist) : null,
                    predicted_work_type: predictedType,
                };

                setGpsData(payload);
                onLocationReady(payload);
                return payload;
            } catch (err: unknown) {
                setGpsData(null);
                onLocationReady(null);

                if (err && typeof err === 'object' && 'code' in err) {
                    const code = (err as GeolocationPositionError).code;
                    if (code === 1) {
                        setGpsError('Izin akses lokasi ditolak. Aktifkan izin Location/GPS pada browser untuk melakukan presensi.');
                    } else if (code === 2) {
                        setGpsError('Sinyal lokasi GPS/Wi-Fi tidak tersedia. Coba klik "Ambil Ulang Lokasi".');
                    } else {
                        setGpsError('Waktu pencarian GPS habis (timeout). Klik "Ambil Ulang Lokasi".');
                    }
                } else {
                    setGpsError(err instanceof Error ? err.message : 'Gagal mengakses lokasi GPS.');
                }
                return null;
            } finally {
                setScanning(false);
                activeScanRef.current = null;
            }
        })();

        activeScanRef.current = promise;
        return promise;
    }, [offices, onLocationReady]);

    useImperativeHandle(
        ref,
        () => ({
            refreshLocation: scanLocation,
        }),
        [scanLocation]
    );

    // Inisialisasi OpenStreetMap Leaflet sekali
    useEffect(() => {
        if (!mapContainerRef.current || mapInstanceRef.current) return;

        const defaultCenter: [number, number] = offices[0]
            ? [offices[0].latitude, offices[0].longitude]
            : [-7.2801154, 112.79733];

        const map = L.map(mapContainerRef.current).setView(defaultCenter, 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        offices.forEach((office) => {
            L.circle([office.latitude, office.longitude], {
                color: '#0284c7',
                fillColor: '#38bdf8',
                fillOpacity: 0.16,
                weight: 2,
                radius: office.radius_meters,
            })
                .addTo(map)
                .bindPopup(`<strong>${office.name}</strong><br/>Radius WFO: ${office.radius_meters}m`);

            L.circleMarker([office.latitude, office.longitude], {
                radius: 7,
                color: '#ffffff',
                weight: 2,
                fillColor: '#0284c7',
                fillOpacity: 1,
            })
                .addTo(map)
                .bindPopup(`<strong>${office.name}</strong><br/>Titik Kantor · Radius WFO: ${office.radius_meters}m`);
        });

        userLayerRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        const resizeTimer = setTimeout(() => map.invalidateSize(), 250);

        return () => {
            clearTimeout(resizeTimer);
            map.remove();
            mapInstanceRef.current = null;
        };
    }, [offices]);

    // Update marker posisi user saat GPS berubah
    useEffect(() => {
        const map = mapInstanceRef.current;
        const layer = userLayerRef.current;
        if (!map || !layer) return;

        layer.clearLayers();
        if (gpsData) {
            const fillColor = gpsData.predicted_work_type === 'WFO' ? '#16a34a' : '#d97706';

            L.circle([gpsData.latitude, gpsData.longitude], {
                radius: Math.min(gpsData.accuracy, 400),
                color: fillColor,
                weight: 1,
                fillOpacity: 0.1,
            }).addTo(layer);

            L.circleMarker([gpsData.latitude, gpsData.longitude], {
                radius: 9,
                color: '#ffffff',
                weight: 3,
                fillColor,
                fillOpacity: 1,
            })
                .bindPopup(
                    `<strong>Posisi Anda (${gpsData.predicted_work_type})</strong><br/>Akurasi: ±${gpsData.accuracy}m`
                )
                .addTo(layer);

            map.setView([gpsData.latitude, gpsData.longitude], 16, { animate: true });
            setTimeout(() => map.invalidateSize(), 150);
        }
    }, [gpsData]);

    // Auto-scan GPS saat halaman dibuka
    useEffect(() => {
        scanLocation();
    }, [scanLocation]);

    const formatDistance = (meters: number) => {
        if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
        return `${meters} m`;
    };

    const isAccuracyTooHigh = Boolean(gpsData && gpsData.accuracy > maxAccuracyMeters);

    return (
        <div className="pk-card p-3 p-md-4 h-100 d-flex flex-column">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div className="d-flex align-items-start gap-2">
                    <div className="pk-icon-box pk-icon-accent">
                        <MapPin size={18} />
                    </div>
                    <div>
                        <div className="d-flex align-items-center gap-2">
                            <h2 className="h6 fw-bold mb-0">Lokasi OpenStreetMap</h2>
                            {scanning ? (
                                <span className="pk-badge-soft pk-badge-warning">Memindai...</span>
                            ) : gpsData && !isAccuracyTooHigh ? (
                                <span className="pk-badge-soft pk-badge-success">
                                    <span className="pk-dot pk-dot-pulse" style={{ backgroundColor: 'var(--pk-success)' }} />
                                    Terkunci
                                </span>
                            ) : gpsData && isAccuracyTooHigh ? (
                                <span className="pk-badge-soft pk-badge-danger">Akurasi Rendah</span>
                            ) : (
                                <span className="pk-badge-soft pk-badge-danger">Belum Aktif</span>
                            )}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Validasi GPS 3 sampel &amp; geofencing kantor otomatis
                        </div>
                    </div>
                </div>
                <button
                    type="button"
                    className="btn pk-btn-ghost btn-sm d-inline-flex align-items-center gap-2 px-3"
                    onClick={() => void scanLocation()}
                    disabled={scanning}
                >
                    <RefreshCw size={14} className={scanning ? 'spin' : ''} />
                    {scanning ? 'Memindai...' : 'Ambil Ulang'}
                </button>
            </div>

            {gpsError && (
                <div className="pk-banner pk-banner-danger mb-3">
                    <div className="d-flex align-items-start gap-2">
                        <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
                        <div style={{ fontSize: '0.82rem' }}>
                            <strong>Gagal Mengakses Lokasi:</strong> {gpsError}
                        </div>
                    </div>
                </div>
            )}

            {isAccuracyTooHigh && gpsData && (
                <div className="pk-banner pk-banner-warning mb-3">
                    <div className="d-flex align-items-start gap-2">
                        <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
                        <div style={{ fontSize: '0.82rem' }}>
                            <strong>Akurasi GPS Rendah (±{gpsData.accuracy}m):</strong> Maksimal akurasi yang diizinkan adalah {maxAccuracyMeters}m. Coba klik <strong>Ambil Ulang</strong> di area terbuka atau aktifkan Location/GPS pada perangkat Anda.
                        </div>
                    </div>
                </div>
            )}

            {gpsData && (
                <div className="row g-2 mb-3">
                    <div className="col-12 col-sm-6">
                        <div
                            className="p-2 px-3 rounded-3 d-flex align-items-center gap-2 h-100"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                        >
                            <CheckCircle2 size={15} className="flex-shrink-0" style={{ color: 'var(--pk-success)' }} />
                            <div className="min-w-0">
                                <div style={{ fontSize: '0.68rem', color: 'var(--pk-muted)' }}>Koordinat GPS</div>
                                <div className="tabular-nums fw-semibold text-truncate" style={{ fontSize: '0.79rem' }}>
                                    {gpsData.latitude.toFixed(6)}, {gpsData.longitude.toFixed(6)}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-sm-3">
                        <div
                            className="p-2 px-3 rounded-3 h-100 d-flex flex-column justify-content-center"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                        >
                            <div style={{ fontSize: '0.68rem', color: 'var(--pk-muted)' }}>Mode &amp; Akurasi</div>
                            <div className="d-flex align-items-center gap-1 mt-1">
                                <span
                                    className={`pk-badge-soft ${gpsData.predicted_work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}
                                    style={{ padding: '2px 7px', fontSize: '0.7rem' }}
                                >
                                    {gpsData.predicted_work_type}
                                </span>
                                <span className="tabular-nums fw-semibold" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                                    ±{gpsData.accuracy}m
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="col-6 col-sm-3">
                        <div
                            className="p-2 px-3 rounded-3 h-100 d-flex flex-column justify-content-center"
                            style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)' }}
                        >
                            <div style={{ fontSize: '0.68rem', color: 'var(--pk-muted)' }}>Jarak Kantor</div>
                            <div className="tabular-nums fw-bold d-flex align-items-center gap-1 mt-1" style={{ fontSize: '0.82rem' }}>
                                <Navigation size={12} style={{ color: 'var(--pk-accent)' }} />
                                {gpsData.distance_meters !== null ? formatDistance(gpsData.distance_meters) : '-'}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div ref={mapContainerRef} className="pk-map-box flex-grow-1" style={{ minHeight: 270 }} />

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2" style={{ borderTop: '1px solid var(--pk-border)', fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                <div className="d-flex flex-wrap align-items-center gap-3">
                    <span className="d-inline-flex align-items-center gap-1">
                        <span
                            className="d-inline-block rounded-circle"
                            style={{ width: 10, height: 10, backgroundColor: '#38bdf8', border: '2px solid #0284c7' }}
                        />
                        Radius Kantor
                    </span>
                    <span className="d-inline-flex align-items-center gap-1">
                        <span className="d-inline-block rounded-circle" style={{ width: 9, height: 9, backgroundColor: '#16a34a' }} />
                        Posisi WFO
                    </span>
                    <span className="d-inline-flex align-items-center gap-1">
                        <span className="d-inline-block rounded-circle" style={{ width: 9, height: 9, backgroundColor: '#d97706' }} />
                        Posisi WFA
                    </span>
                </div>
                <span className="d-inline-flex align-items-center gap-1">
                    <Compass size={12} /> Klik titik untuk detail
                </span>
            </div>
        </div>
    );
});

export default OsmLocationCard;
