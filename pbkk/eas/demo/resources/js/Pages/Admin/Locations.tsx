import React, { useEffect, useRef } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import L from 'leaflet';
import AppLayout from '@/Components/AppLayout';
import type { OfficeLocation } from '@/types';

export default function AdminLocations({ locations }: { locations: OfficeLocation[] }) {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const pickerMarkerRef = useRef<L.CircleMarker | null>(null);

    const form = useForm({
        name: '',
        address: '',
        latitude: -7.2801154,
        longitude: 112.79733,
        radius_meters: 200,
        allowed_ip_prefix: '',
    });

    useEffect(() => {
        if (!mapContainerRef.current) return;
        const map = L.map(mapContainerRef.current).setView([form.data.latitude, form.data.longitude], 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);

        locations.forEach((loc) => {
            L.circle([loc.latitude, loc.longitude], {
                color: loc.is_active ? '#0284c7' : '#94a3b8',
                fillOpacity: 0.15,
                radius: loc.radius_meters,
            })
                .addTo(map)
                .bindPopup(`<strong>${loc.name}</strong><br/>Radius: ${loc.radius_meters}m`);
        });

        pickerMarkerRef.current = L.circleMarker([form.data.latitude, form.data.longitude], {
            radius: 9,
            color: '#fff',
            weight: 3,
            fillColor: '#dc2626',
            fillOpacity: 1,
        }).addTo(map);

        map.on('click', (e: L.LeafletMouseEvent) => {
            const lat = Number(e.latlng.lat.toFixed(7));
            const lng = Number(e.latlng.lng.toFixed(7));
            form.setData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
            pickerMarkerRef.current?.setLatLng([lat, lng]);
        });

        return () => {
            map.remove();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locations]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/locations', {
            onSuccess: () => form.reset('name', 'address', 'allowed_ip_prefix'),
        });
    };

    return (
        <AppLayout title="Lokasi Kantor & Radius WFO (OpenStreetMap)" activePath="/admin/locations">
            <Head title="Lokasi Kantor" />

            <div className="row g-4">
                <div className="col-12 col-xl-5">
                    <div className="pk-card p-3 p-md-4">
                        <h2 className="h6 fw-bold mb-1">Tambah Titik Lokasi Kantor</h2>
                        <p className="mb-3" style={{ fontSize: '0.78rem', color: 'var(--pk-muted)' }}>
                            Klik langsung di peta sebelah kanan untuk menentukan koordinat kantor secara cepat.
                        </p>

                        <form onSubmit={submit} className="d-flex flex-column gap-2">
                            <input type="text" className="form-control form-control-sm" placeholder="Nama Kantor / Cabang" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                            <input type="text" className="form-control form-control-sm" placeholder="Alamat Lengkap" value={form.data.address} onChange={(e) => form.setData('address', e.target.value)} required />
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Latitude</label>
                                    <input type="number" step="0.0000001" className="form-control form-control-sm tabular-nums" value={form.data.latitude} onChange={(e) => form.setData('latitude', Number(e.target.value))} required />
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Longitude</label>
                                    <input type="number" step="0.0000001" className="form-control form-control-sm tabular-nums" value={form.data.longitude} onChange={(e) => form.setData('longitude', Number(e.target.value))} required />
                                </div>
                            </div>
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Radius WFO (meter)</label>
                                    <input type="number" min={25} max={5000} className="form-control form-control-sm tabular-nums" value={form.data.radius_meters} onChange={(e) => form.setData('radius_meters', Number(e.target.value))} required />
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">IP Prefix Opsional</label>
                                    <input type="text" className="form-control form-control-sm" placeholder="Contoh: 10." value={form.data.allowed_ip_prefix} onChange={(e) => form.setData('allowed_ip_prefix', e.target.value)} />
                                </div>
                            </div>
                            <button type="submit" className="btn pk-btn-primary btn-sm py-2 mt-2" disabled={form.processing}>
                                Simpan Lokasi Kantor
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-xl-7 d-flex flex-column gap-4">
                    <div className="pk-card p-3">
                        <div ref={mapContainerRef} className="pk-map-box" style={{ height: 290 }} />
                    </div>

                    <div className="pk-card p-3">
                        <h3 className="h6 fw-bold mb-3">Daftar Lokasi Kantor</h3>
                        <div className="table-responsive">
                            <table className="table align-middle mb-0" style={{ fontSize: '0.84rem' }}>
                                <thead>
                                    <tr>
                                        <th>Lokasi</th>
                                        <th>Koordinat &amp; Radius</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {locations.map((loc) => (
                                        <tr key={loc.id}>
                                            <td>
                                                <div className="fw-semibold">{loc.name}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>{loc.address}</div>
                                            </td>
                                            <td className="tabular-nums">
                                                {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)} · <strong>{loc.radius_meters}m</strong>
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className={`btn btn-sm ${loc.is_active ? 'btn-success' : 'btn-outline-secondary'}`}
                                                    onClick={() => router.post(`/admin/locations/${loc.id}/toggle`)}
                                                >
                                                    {loc.is_active ? 'Aktif' : 'Nonaktif'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
