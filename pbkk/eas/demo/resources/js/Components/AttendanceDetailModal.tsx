import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { AlertTriangle, X } from 'lucide-react';
import type { WorkAttendance } from '@/types';

interface Props {
    attendance: WorkAttendance | null;
    onClose: () => void;
}

/**
 * Popover / Modal Catatan Kehadiran lengkap dengan Mini Map OpenStreetMap, Koordinat, IP & User Agent.
 * Terinspirasi langsung dari referensi desain myITS Academics.
 */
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

        setTimeout(() => map.invalidateSize(), 150);

        return () => {
            map.remove();
        };
    }, [attendance]);

    if (!attendance) return null;

    return (
        <div
            className="modal d-block"
            style={{ backgroundColor: 'rgba(9, 9, 11, 0.5)', zIndex: 1055 }}
            onClick={onClose}
        >
            <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
                <div className="modal-content pk-card border-0 p-3">
                    <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
                        <h3 className="h6 fw-bold mb-0">Catatan Kehadiran</h3>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
                            <X size={15} />
                        </button>
                    </div>

                    <div className="d-flex flex-column gap-2" style={{ fontSize: '0.84rem' }}>
                        <div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Pencatat</div>
                            <div className="fw-semibold">{attendance.user?.name || 'Sistem Face Recognition'}</div>
                        </div>

                        <div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Waktu Presensi</div>
                            <div className="fw-semibold tabular-nums">
                                {attendance.date} · Masuk {attendance.clock_in_at ? new Date(attendance.clock_in_at).toLocaleTimeString('id-ID') : '-'}
                                {attendance.clock_out_at && ` · Pulang ${new Date(attendance.clock_out_at).toLocaleTimeString('id-ID')}`}
                            </div>
                        </div>

                        <div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Melalui</div>
                            <div className="fw-semibold tabular-nums">
                                {attendance.work_type} ({attendance.location_label})
                                {attendance.latitude !== null && attendance.longitude !== null && (
                                    <div style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                                        {attendance.latitude.toFixed(7)}, {attendance.longitude.toFixed(7)} (±{attendance.accuracy_meters ?? 0}m)
                                    </div>
                                )}
                            </div>
                        </div>

                        {attendance.latitude !== null && attendance.longitude !== null && (
                            <div ref={miniMapRef} className="pk-map-box my-1" style={{ height: 175 }} />
                        )}

                        {attendance.location_address && (
                            <div>
                                <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Alamat Terdeteksi (OSM)</div>
                                <div>{attendance.location_address}</div>
                            </div>
                        )}

                        <div className="row g-2 pt-1">
                            <div className="col-6">
                                <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Alamat IP</div>
                                <div className="fw-semibold tabular-nums">{attendance.ip_address || '-'}</div>
                            </div>
                            <div className="col-6">
                                <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>Verifikasi Wajah</div>
                                <div className="fw-semibold tabular-nums">
                                    {attendance.face_confidence !== null ? `${attendance.face_confidence}% Cocok` : 'Manual/Seed'}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>User Agent</div>
                            <div className="text-break" style={{ fontSize: '0.78rem' }}>{attendance.user_agent || '-'}</div>
                        </div>

                        {attendance.is_location_suspicious && (
                            <div className="alert alert-danger py-2 px-3 mb-0 mt-1 d-flex align-items-start gap-2" style={{ fontSize: '0.78rem' }}>
                                <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
                                <div>
                                    <strong>Anomali Lokasi:</strong> {attendance.suspicion_reason}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
