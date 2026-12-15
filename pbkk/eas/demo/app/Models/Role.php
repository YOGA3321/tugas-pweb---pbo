<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    protected $fillable = ['name', 'slug', 'description', 'permissions', 'is_system'];

    public const AVAILABLE_PERMISSIONS = [
        'attendance.own' => 'Presensi Pribadi (Clock-In/Out & Face Scan)',
        'leaves.own' => 'Pengajuan Cuti & Izin Pribadi',
        'hrd.dashboard' => 'Dashboard Monitoring HRD & Peta Kehadiran',
        'hrd.schedules' => 'Kelola Jadwal Shift & Hari Libur',
        'hrd.leaves' => 'Persetujuan Pengajuan Cuti',
        'hrd.overtimes' => 'Kelola, ACC & Penugasan Lembur WFO',
        'hrd.reports' => 'Koreksi Presensi & Export Rekap CSV',
        'admin.users' => 'Manajemen Karyawan, Registrasi & Reset Wajah',
        'admin.roles' => 'Manajemen Role Dinamis & Hak Akses',
        'admin.locations' => 'Pengaturan Lokasi Kantor (OpenStreetMap)',
    ];

    protected function casts(): array
    {
        return [
            'permissions' => 'array',
            'is_system' => 'boolean',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
