import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AlertTriangle, Clock, Globe, MapPin, Monitor, ScanFace, User, X } from 'lucide-react';
import type { WorkAttendance } from '@/types';

interface Props {
    attendance: WorkAttendance | null;
    onClose: () => void;
}

export default function AttendanceDetailModal({ attendance, onClose }: Props) {
    const miniMapRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!attendance || !miniMapRef.current) return;
        if (attendance.latitude === null || attendance.longitude === null) return;

        const map = L.map(miniMapRef.current, {
            zoomControl: true,
            attributionControl: true,
        }).setView([attendance.latitude, attendance.longitude], 16);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap',
        }).addTo(map);

        L.circleMarker([attendance.latitude, attendance.longitude], {
            radius: 8,
            color: '#ffffff',
            weight: 3,
            fillColor: attendance.is_location_suspicious ? '#dc2626' : '#0284c7',
            fillOpacity: 1,
        })
            .addTo(map)
            .bindPopup('Lokasi Clock-In');

        if (attendance.checkout_latitude && attendance.checkout_longitude) {
            L.circleMarker([attendance.checkout_latitude, attendance.checkout_longitude], {
                radius: 7,
                color: '#ffffff',
                weight: 2,
                fillColor: '#16a34a',
                fillOpacity: 1,
            })
                .addTo(map)
                .bindPopup('Lokasi Clock-Out');
        }

        const timer = setTimeout(() => map.invalidateSize(), 180);

        return () => {
            clearTimeout(timer);
            map.remove();
        };
    }, [attendance]);

    if (!attendance) return null;

    return (
        <div className="pk-modal-backdrop" onClick={onClose}>
            <div className="pk-modal-panel p-4" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
                <div className="d-flex justify-content-between align-items-start gap-2 pb-3 mb-3" style={{ borderBottom: '1px solid var(--pk-border)' }}>
                    <div>
                        <div className="d-flex align-items-center gap-2 mb-1">
                            <h3 className="h6 fw-bold mb-0">Detail Catatan Kehadiran</h3>
                            <span className={`pk-badge-soft ${attendance.work_type === 'WFO' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                {attendance.work_type}
                            </span>
                            <span className={`pk-badge-soft ${attendance.status === 'Hadir' ? 'pk-badge-success' : 'pk-badge-warning'}`}>
                                {attendance.status}
                            </span>
                        </div>
                        <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Tanggal {attendance.date} · Durasi {attendance.work_duration_label}
                        </div>
                    </div>
                    <button type="button" className="btn pk-btn-ghost btn-sm p-1" onClick={onClose} aria-label="Tutup modal">
                        <X size={16} />
                    </button>
                </div>

                {attendance.is_location_suspicious && (
                    <div className="pk-banner pk-banner-danger mb-3">
                        <div className="d-flex align-items-start gap-2" style={{ fontSize: '0.8rem' }}>
                            <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
                            <div>
                                <strong>Anomali Lokasi Terdeteksi:</strong> {attendance.suspicion_reason}
                            </div>
                        </div>
                    </div>
                )}

                <div className="row g-2 mb-3" style={{ fontSize: '0.82rem' }}>
                    <div className="col-6">
                        <div className="p-2 px-3 rounded-3 h-100" style={{ background: 'var(--pk-surface-subtle)' }}>
                            <div className="d-flex align-items-center gap-1 mb-1" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                <User size={12} /> Pencatat
                            </div>
                            <div className="fw-semibold text-truncate">{attendance.user?.name || 'Sistem Biometrik'}</div>
                        </div>
                    </div>
                    <div className="col-6">
                        <div className="p-2 px-3 rounded-3 h-100" style={{ background: 'var(--pk-surface-subtle)' }}>
                            <div className="d-flex align-items-center gap-1 mb-1" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                <Clock size={12} /> Masuk / Pulang
                            </div>
                            <div className="fw-semibold tabular-nums">
                                {attendance.clock_in_at ? new Date(attendance.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                {' · '}
                                {attendance.clock_out_at ? new Date(attendance.clock_out_at).toLocaleTimeString('id-ID') : 'Aktif'}
                            </div>
                        </div>
                    </div>
                    <div className="col-6">
                        <div className="p-2 px-3 rounded-3 h-100" style={{ background: 'var(--pk-surface-subtle)' }}>
                            <div className="d-flex align-items-center gap-1 mb-1" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                <Globe size={12} /> Alamat IP
                            </div>
                            <div className="fw-semibold tabular-nums">{attendance.ip_address || '-'}</div>
                        </div>
                    </div>
                    <div className="col-6">
                        <div className="p-2 px-3 rounded-3 h-100" style={{ background: 'var(--pk-surface-subtle)' }}>
                            <div className="d-flex align-items-center gap-1 mb-1" style={{ fontSize: '0.71rem', color: 'var(--pk-muted)' }}>
                                <ScanFace size={12} /> Verifikasi Wajah
                            </div>
                            <div className="fw-semibold tabular-nums">
                                {attendance.face_confidence !== null ? `${attendance.face_confidence}% Cocok` : 'Manual / Seed'}
                            </div>
                        </div>
                    </div>
                </div>

                {attendance.latitude !== null && attendance.longitude !== null && (
                    <div className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1" style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                            <span className="d-inline-flex align-items-center gap-1 fw-semibold">
                                <MapPin size={13} /> {attendance.location_label || 'Koordinat GPS'}
                            </span>
                            <span className="tabular-nums">
                                {attendance.latitude.toFixed(6)}, {attendance.longitude.toFixed(6)} (±{attendance.accuracy_meters ?? 0}m)
                            </span>
                        </div>
                        <div ref={miniMapRef} className="pk-map-box" style={{ height: 185 }} />
                        {attendance.location_address && (
                            <div className="mt-2" style={{ fontSize: '0.78rem', color: 'var(--pk-text-secondary)' }}>
                                {attendance.location_address}
                            </div>
                        )}
                    </div>
                )}

                {attendance.activity && (
                    <div className="p-3 rounded-3 mb-3" style={{ background: 'var(--pk-surface-subtle)', border: '1px solid var(--pk-border)', fontSize: '0.8rem' }}>
                        <div className="fw-semibold mb-1">Rencana Kerja</div>
                        <div className="mb-2" style={{ color: 'var(--pk-text-secondary)' }}>
                            {attendance.activity.plan_description}
                        </div>
                        {attendance.activity.realisasi_description && (
                            <>
                                <div className="fw-semibold mb-1 pt-2" style={{ borderTop: '1px solid var(--pk-border)' }}>
                                    Realisasi Pekerjaan
                                </div>
                                <div style={{ color: 'var(--pk-text-secondary)' }}>
                                    {attendance.activity.realisasi_description}
                                </div>
                            </>
                        )}
                    </div>
                )}

                <div className="d-flex align-items-start gap-2" style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>
                    <Monitor size={14} className="flex-shrink-0 mt-1" />
                    <div className="text-break">{attendance.user_agent || '-'}</div>
                </div>
            </div>
        </div>
    );
}
