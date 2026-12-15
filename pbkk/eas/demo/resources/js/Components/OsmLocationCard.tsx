import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, CheckCircle2, MapPin, RefreshCw } from 'lucide-react';
import type { GpsSample, OfficeLocation } from '@/types';

export interface VerifiedGpsPayload {
    latitude: number;
    longitude: number;
    accuracy: number;
    sampled_at: string;
    location_nonce: string;
    samples: GpsSample[];
    distance_meters: number | null;
    predicted_work_type: 'WFO' | 'WFA';
}

interface Props {
    offices: OfficeLocation[];
    onLocationReady: (payload: VerifiedGpsPayload | null) => void;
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

export default function OsmLocationCard({ offices, onLocationReady }: Props) {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const userLayerRef = useRef<L.LayerGroup | null>(null);

    const [scanning, setScanning] = useState(false);
    const [gpsData, setGpsData] = useState<VerifiedGpsPayload | null>(null);
    const [gpsError, setGpsError] = useState<string | null>(null);

    const scanLocation = useCallback(async () => {
        setScanning(true);
        setGpsError(null);

        try {
            const nonceRes = await fetch('/attendance/location-challenge', {
                headers: { Accept: 'application/json' },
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
                location_nonce: nonce,
                samples,
                distance_meters: nearestDist !== null ? Math.round(nearestDist) : null,
                predicted_work_type: predictedType,
            };

            setGpsData(payload);
            onLocationReady(payload);
        } catch (err: unknown) {
            setGpsData(null);
            onLocationReady(null);

            if (err && typeof err === 'object' && 'code' in err) {
                const code = (err as GeolocationPositionError).code;
                if (code === 1) {
                    setGpsError('Izin akses lokasi ditolak! Aktifkan izin Location/GPS pada browser untuk melakukan presensi.');
                } else if (code === 2) {
                    setGpsError('Sinyal lokasi GPS/Wi-Fi tidak tersedia. Coba klik "Ambil Ulang Lokasi".');
                } else {
                    setGpsError('Waktu pencarian GPS habis (timeout). Klik "Ambil Ulang Lokasi".');
                }
            } else {
                setGpsError(err instanceof Error ? err.message : 'Gagal mengakses lokasi GPS.');
            }
        } finally {
            setScanning(false);
        }
    }, [offices, onLocationReady]);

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
                radius: office.radius_meters,
            })
                .addTo(map)
                .bindPopup(`<strong>${office.name}</strong><br/>Radius WFO: ${office.radius_meters}m`);

            L.circleMarker([office.latitude, office.longitude], {
                radius: 7,
                color: '#0369a1',
                fillColor: '#0284c7',
                fillOpacity: 1,
            })
                .addTo(map)
                .bindPopup(`<strong>${office.name}</strong><br/>Titik Kantor · Radius WFO: ${office.radius_meters}m`);
        });

        userLayerRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;

        return () => {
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
            const marker = L.circleMarker([gpsData.latitude, gpsData.longitude], {
                radius: 9,
                color: '#ffffff',
                weight: 3,
                fillColor: gpsData.predicted_work_type === 'WFO' ? '#16a34a' : '#d97706',
                fillOpacity: 1,
            })
                .bindPopup(
                    `<strong>Posisi Anda (${gpsData.predicted_work_type})</strong><br/>Akurasi: ±${gpsData.accuracy}m`
                )
                .addTo(layer);

            L.circle([gpsData.latitude, gpsData.longitude], {
                radius: Math.min(gpsData.accuracy, 400),
                color: '#16a34a',
                weight: 1,
                fillOpacity: 0.08,
            }).addTo(layer);

            marker.openPopup();
            map.setView([gpsData.latitude, gpsData.longitude], 16, { animate: true });
        }
    }, [gpsData]);

    // Auto-scan GPS saat halaman dibuka
    useEffect(() => {
        scanLocation();
    }, [scanLocation]);

    return (
        <div className="pk-card p-3 p-md-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h2 className="h6 fw-bold mb-1 d-flex align-items-center gap-2">
                        <MapPin size={17} style={{ color: 'var(--pk-accent)' }} />
                        Peta Lokasi OpenStreetMap (Wajib GPS)
                    </h2>
                    <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                        Semua pengguna (termasuk Admin/HRD) wajib mengizinkan lokasi untuk Clock-In &amp; Clock-Out.
                    </div>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                    onClick={scanLocation}
                    disabled={scanning}
                >
                    <RefreshCw size={14} className={scanning ? 'spin' : ''} />
                    {scanning ? 'Memindai 3 Sampel...' : 'Ambil Ulang Lokasi'}
                </button>
            </div>

            {gpsError && (
                <div className="alert alert-danger d-flex align-items-start gap-2 py-2 px-3 rounded-3 mb-3" style={{ fontSize: '0.82rem' }}>
                    <AlertTriangle size={18} className="flex-shrink-0 mt-1" />
                    <div>
                        <strong>Lokasi Terkunci:</strong> {gpsError}
                    </div>
                </div>
            )}

            {gpsData && (
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 px-3 rounded-3 mb-3" style={{ background: 'var(--pk-surface-subtle)', fontSize: '0.8rem' }}>
                    <div className="d-flex align-items-center gap-2">
                        <CheckCircle2 size={16} className="text-success" />
                        <span className="tabular-nums fw-semibold">
                            {gpsData.latitude.toFixed(6)}, {gpsData.longitude.toFixed(6)}
                        </span>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className={`pk-badge-soft ${gpsData.predicted_work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                            {gpsData.predicted_work_type}
                        </span>
                        <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                            Akurasi ±{gpsData.accuracy}m
                        </span>
                        {gpsData.distance_meters !== null && (
                            <span className="pk-badge-soft pk-badge-neutral tabular-nums">
                                Jarak {gpsData.distance_meters}m
                            </span>
                        )}
                    </div>
                </div>
            )}

            <div ref={mapContainerRef} className="pk-map-box" style={{ height: 260 }} />

            <div className="d-flex flex-wrap align-items-center gap-3 mt-2 pt-1" style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                <span className="d-inline-flex align-items-center gap-1">
                    <span
                        className="d-inline-block rounded-circle"
                        style={{
                            width: 11,
                            height: 11,
                            backgroundColor: '#38bdf8',
                            border: '2px solid #0284c7',
                        }}
                    />
                    Lingkaran &amp; Titik Biru = Kantor Pusat (Radius WFO)
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                    <span className="d-inline-block rounded-circle" style={{ width: 10, height: 10, backgroundColor: '#16a34a' }} />
                    Titik Hijau = Posisi Anda (WFO)
                </span>
                <span className="d-inline-flex align-items-center gap-1">
                    <span className="d-inline-block rounded-circle" style={{ width: 10, height: 10, backgroundColor: '#d97706' }} />
                    Titik Oranye = Posisi Anda (WFA)
                </span>
            </div>
        </div>
    );
}
