import React, { useEffect, useRef } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import L from 'leaflet';
import { Building2, Crosshair, MapPin, Plus, Radio } from 'lucide-react';
import AppLayout from '@/Components/AppLayout';
import type { OfficeLocation } from '@/types';

export default function AdminLocations({ locations }: { locations: OfficeLocation[] }) {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const pickerMarkerRef = useRef<L.CircleMarker | null>(null);
    const pickerCircleRef = useRef<L.Circle | null>(null);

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
                fillColor: loc.is_active ? '#38bdf8' : '#cbd5e1',
                fillOpacity: 0.16,
                weight: 2,
                radius: loc.radius_meters,
            })
                .addTo(map)
                .bindPopup(`<strong>${loc.name}</strong><br/>Radius WFO: ${loc.radius_meters}m`);
        });

        pickerCircleRef.current = L.circle([form.data.latitude, form.data.longitude], {
            color: '#dc2626',
            fillColor: '#f87171',
            fillOpacity: 0.12,
            weight: 1.5,
            dashArray: '5 5',
            radius: form.data.radius_meters,
        }).addTo(map);

        pickerMarkerRef.current = L.circleMarker([form.data.latitude, form.data.longitude], {
            radius: 9,
            color: '#ffffff',
            weight: 3,
            fillColor: '#dc2626',
            fillOpacity: 1,
        }).addTo(map);

        map.on('click', (e: L.LeafletMouseEvent) => {
            const lat = Number(e.latlng.lat.toFixed(7));
            const lng = Number(e.latlng.lng.toFixed(7));
            form.setData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
            pickerMarkerRef.current?.setLatLng([lat, lng]);
            pickerCircleRef.current?.setLatLng([lat, lng]);
        });

        const timer = setTimeout(() => map.invalidateSize(), 200);

        return () => {
            clearTimeout(timer);
            map.remove();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locations]);

    // Sinkronkan posisi marker & preview radius saat form berubah manual
    useEffect(() => {
        if (pickerMarkerRef.current && pickerCircleRef.current) {
            pickerMarkerRef.current.setLatLng([form.data.latitude, form.data.longitude]);
            pickerCircleRef.current.setLatLng([form.data.latitude, form.data.longitude]);
            pickerCircleRef.current.setRadius(form.data.radius_meters);
        }
    }, [form.data.latitude, form.data.longitude, form.data.radius_meters]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/locations', {
            onSuccess: () => form.reset('name', 'address', 'allowed_ip_prefix'),
        });
    };

    const activeCount = locations.filter((l) => l.is_active).length;

    return (
        <AppLayout
            title="Lokasi Kantor & Radius WFO"
            subtitle="Kelola titik koordinat geofence OpenStreetMap dan radius validasi presensi kantor"
            activePath="/admin/locations"
        >
            <Head title="Lokasi Kantor" />

            <div className="row g-4">
                <div className="col-12 col-xl-5">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex align-items-start gap-2 mb-3">
                            <div className="pk-icon-box pk-icon-accent">
                                <Plus size={18} />
                            </div>
                            <div>
                                <h2 className="h6 fw-bold mb-0">Tambah Titik Lokasi Kantor</h2>
                                <div style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }}>
                                    Klik langsung di peta sebelah kanan untuk memindahkan pin merah
                                </div>
                            </div>
                        </div>

                        <form onSubmit={submit} className="d-flex flex-column gap-3">
                            <div>
                                <label className="form-label small fw-semibold mb-1">Nama Kantor / Cabang</label>
                                <input
                                    type="text"
                                    className={`form-control form-control-sm ${form.errors.name ? 'is-invalid' : ''}`}
                                    placeholder="Contoh: Kantor Cabang Surabaya Barat"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    required
                                />
                                {form.errors.name && <div className="invalid-feedback">{form.errors.name}</div>}
                            </div>
                            <div>
                                <label className="form-label small fw-semibold mb-1">Alamat Lengkap</label>
                                <input
                                    type="text"
                                    className={`form-control form-control-sm ${form.errors.address ? 'is-invalid' : ''}`}
                                    placeholder="Jl. Raya Darmo No. 12, Surabaya"
                                    value={form.data.address}
                                    onChange={(e) => form.setData('address', e.target.value)}
                                    required
                                />
                                {form.errors.address && <div className="invalid-feedback">{form.errors.address}</div>}
                            </div>
                            <div className="row g-2">
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Latitude</label>
                                    <input
                                        type="number"
                                        step="0.0000001"
                                        className={`form-control form-control-sm tabular-nums ${form.errors.latitude ? 'is-invalid' : ''}`}
                                        value={form.data.latitude}
                                        onChange={(e) => form.setData('latitude', Number(e.target.value))}
                                        required
                                    />
                                    {form.errors.latitude && <div className="invalid-feedback">{form.errors.latitude}</div>}
                                </div>
                                <div className="col-6">
                                    <label className="form-label small fw-semibold mb-1">Longitude</label>
                                    <input
                                        type="number"
                                        step="0.0000001"
                                        className={`form-control form-control-sm tabular-nums ${form.errors.longitude ? 'is-invalid' : ''}`}
                                        value={form.data.longitude}
                                        onChange={(e) => form.setData('longitude', Number(e.target.value))}
                                        required
                                    />
                                    {form.errors.longitude && <div className="invalid-feedback">{form.errors.longitude}</div>}
                                </div>
                            </div>

                            <div>
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label small fw-semibold mb-0">Radius Geofence WFO</label>
                                    <span className="pk-badge-soft pk-badge-accent tabular-nums">{form.data.radius_meters} meter</span>
                                </div>
                                <input
                                    type="range"
                                    className="form-range"
                                    min={25}
                                    max={2000}
                                    step={25}
                                    value={Math.min(2000, form.data.radius_meters)}
                                    onChange={(e) => form.setData('radius_meters', Number(e.target.value))}
                                />
                                <div className="row g-2 mt-1">
                                    <div className="col-6">
                                        <input
                                            type="number"
                                            min={25}
                                            max={5000}
                                            className={`form-control form-control-sm tabular-nums ${form.errors.radius_meters ? 'is-invalid' : ''}`}
                                            value={form.data.radius_meters}
                                            onChange={(e) => form.setData('radius_meters', Number(e.target.value))}
                                            required
                                        />
                                        {form.errors.radius_meters && <div className="invalid-feedback">{form.errors.radius_meters}</div>}
                                    </div>
                                    <div className="col-6">
                                        <input
                                            type="text"
                                            className={`form-control form-control-sm ${form.errors.allowed_ip_prefix ? 'is-invalid' : ''}`}
                                            placeholder="IP Prefix (opsional, mis. 10.)"
                                            value={form.data.allowed_ip_prefix}
                                            onChange={(e) => form.setData('allowed_ip_prefix', e.target.value)}
                                        />
                                        {form.errors.allowed_ip_prefix && <div className="invalid-feedback">{form.errors.allowed_ip_prefix}</div>}
                                    </div>
                                </div>
                            </div>

                            <button type="submit" className="btn pk-btn-primary btn-sm py-2 mt-1" disabled={form.processing}>
                                {form.processing ? 'Menyimpan...' : 'Simpan Lokasi Kantor'}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-xl-7 d-flex flex-column gap-4">
                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <div className="pk-icon-box pk-icon-box-sm pk-icon-accent">
                                    <Crosshair size={16} />
                                </div>
                                <div>
                                    <h2 className="h6 fw-bold mb-0">Peta Interaktif Pemilih Koordinat</h2>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--pk-muted)' }}>
                                        Klik area mana pun pada peta untuk memilih titik lokasi baru (pin merah)
                                    </div>
                                </div>
                            </div>
                            <span className="pk-badge-soft pk-badge-success tabular-nums">
                                <Radio size={12} /> {activeCount} Aktif
                            </span>
                        </div>
                        <div ref={mapContainerRef} className="pk-map-box" style={{ height: 300 }} />
                    </div>

                    <div className="pk-card p-3 p-md-4">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h3 className="h6 fw-bold mb-0 d-flex align-items-center gap-2">
                                <Building2 size={16} style={{ color: 'var(--pk-accent)' }} />
                                Daftar Lokasi Kantor ({locations.length})
                            </h3>
                        </div>
                        <div className="table-responsive">
                            <table className="table pk-table align-middle">
                                <thead>
                                    <tr>
                                        <th>Lokasi</th>
                                        <th>Koordinat &amp; Radius</th>
                                        <th className="text-end">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {locations.map((loc) => (
                                        <tr key={loc.id}>
                                            <td>
                                                <div className="fw-semibold d-flex align-items-center gap-1">
                                                    <MapPin size={13} style={{ color: loc.is_active ? 'var(--pk-accent)' : 'var(--pk-muted)' }} />
                                                    {loc.name}
                                                </div>
                                                <div style={{ fontSize: '0.74rem', color: 'var(--pk-muted)' }}>{loc.address}</div>
                                            </td>
                                            <td className="tabular-nums">
                                                <div style={{ fontSize: '0.8rem' }}>
                                                    {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                                                </div>
                                                <div className="d-flex flex-wrap gap-1 mt-1">
                                                    <span className="pk-badge-soft pk-badge-accent">Radius {loc.radius_meters}m</span>
                                                    {loc.allowed_ip_prefix && (
                                                        <span className="pk-badge-soft pk-badge-neutral">IP {loc.allowed_ip_prefix}*</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="text-end">
                                                <button
                                                    type="button"
                                                    className={`btn btn-sm ${loc.is_active ? 'btn-success' : 'pk-btn-ghost'}`}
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
