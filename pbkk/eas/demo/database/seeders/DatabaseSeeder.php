<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\NationalHoliday;
use App\Models\OfficeLocation;
use App\Models\Role;
use App\Models\User;
use App\Models\UserFaceData;
use App\Models\UserLeaveQuota;
use App\Models\WorkActivity;
use App\Models\WorkAttendance;
use App\Models\WorkSchedule;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $allPermissions = array_keys(Role::AVAILABLE_PERMISSIONS);

        $superAdminRole = Role::create([
            'name' => 'Super Admin',
            'slug' => 'super-admin',
            'description' => 'Kendali penuh sistem, konfigurasi role dinamis, lokasi kantor, & face recognition.',
            'permissions' => $allPermissions,
            'is_system' => true,
        ]);

        $hrdRole = Role::create([
            'name' => 'HRD / Manager',
            'slug' => 'hrd',
            'description' => 'Mengelola jadwal shift kerja, monitoring kehadiran live, approval cuti, & rekap laporan.',
            'permissions' => [
                'attendance.own', 'leaves.own', 'hrd.dashboard',
                'hrd.schedules', 'hrd.leaves', 'hrd.overtimes', 'hrd.reports', 'admin.users', 'admin.locations',
            ],
            'is_system' => true,
        ]);

        $supervisorRole = Role::create([
            'name' => 'Supervisor Divisi',
            'slug' => 'supervisor',
            'description' => 'Memantau kehadiran anggota divisi dan memberikan persetujuan cuti divisi.',
            'permissions' => ['attendance.own', 'leaves.own', 'hrd.dashboard', 'hrd.leaves', 'hrd.overtimes'],
            'is_system' => false,
        ]);

        $employeeRole = Role::create([
            'name' => 'Karyawan / Staff',
            'slug' => 'employee',
            'description' => 'Presensi harian Clock-In/Out dengan Face Recognition, GPS OSM, aktivitas kerja & pengajuan cuti.',
            'permissions' => ['attendance.own', 'leaves.own'],
            'is_system' => true,
        ]);

        $deptIt = Department::create(['name' => 'Teknologi Informasi', 'code' => 'IT', 'description' => 'Engineering & Infrastruktur']);
        $deptHr = Department::create(['name' => 'Human Resources', 'code' => 'HR', 'description' => 'SDM, Rekrutmen & Kepatuhan']);
        $deptFin = Department::create(['name' => 'Keuangan & Operasional', 'code' => 'FIN', 'description' => 'Akuntansi & Operasional Kantor']);

        OfficeLocation::create([
            'name' => 'Kantor Pusat Teknik Informatika ITS',
            'address' => 'Jl. Teknik Kimia, Keputih, Sukolilo, Surabaya, Jawa Timur',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'radius_meters' => 250,
            'allowed_ip_prefix' => '10.',
            'is_active' => true,
        ]);

        WorkSchedule::create([
            'name' => 'Reguler Kantor',
            'start_time' => '08:00:00',
            'end_time' => '17:00:00',
            'work_days' => [1, 2, 3, 4, 5],
            'late_tolerance_minutes' => 20,
            'early_access_minutes' => 30,
            'is_active' => true,
        ]);

        WorkSchedule::create([
            'name' => 'Shift Ramadhan',
            'start_time' => '08:00:00',
            'end_time' => '15:30:00',
            'work_days' => [1, 2, 3, 4, 5],
            'late_tolerance_minutes' => 20,
            'early_access_minutes' => 30,
            'is_active' => false,
        ]);

        NationalHoliday::create([
            'date' => Carbon::now('Asia/Jakarta')->addDays(15)->toDateString(),
            'name' => 'Hari Libur Nasional Contoh',
            'type' => 'National Holiday',
            'is_holiday' => true,
        ]);

        $password = Hash::make('presensi123');

        $admin = User::create([
            'role_id' => $superAdminRole->id,
            'department_id' => $deptIt->id,
            'employee_code' => '5025241225',
            'name' => 'Ageng Prayogo',
            'email' => 'admin@presensiku.test',
            'password' => $password,
            'phone' => '081234500001',
            'position' => 'Super Admin & Lead Developer',
            'status' => 'active',
            'timezone' => 'Asia/Jakarta',
        ]);

        $hrd = User::create([
            'role_id' => $hrdRole->id,
            'department_id' => $deptHr->id,
            'employee_code' => '5025241219',
            'name' => 'Farrel Prastita Ramadhan',
            'email' => 'hrd@presensiku.test',
            'password' => $password,
            'phone' => '081234500002',
            'position' => 'HRD Manager',
            'status' => 'active',
            'timezone' => 'Asia/Jakarta',
        ]);

        $supervisor = User::create([
            'role_id' => $supervisorRole->id,
            'department_id' => $deptIt->id,
            'employee_code' => 'EMP-SPV-003',
            'name' => 'Nadia Kartika',
            'email' => 'supervisor@presensiku.test',
            'password' => $password,
            'phone' => '081234500003',
            'position' => 'Supervisor Engineering',
            'status' => 'active',
            'timezone' => 'Asia/Jakarta',
        ]);

        $staff = User::create([
            'role_id' => $employeeRole->id,
            'department_id' => $deptFin->id,
            'employee_code' => 'EMP-STF-004',
            'name' => 'Bima Pratama',
            'email' => 'staff@presensiku.test',
            'password' => $password,
            'phone' => '081234500004',
            'position' => 'Operasional Staff',
            'status' => 'active',
            'timezone' => 'Asia/Jakarta',
        ]);

        $annualLeave = LeaveType::create(['name' => 'Cuti Tahunan', 'default_quota' => 12, 'requires_attachment' => false, 'is_paid' => true]);
        $sickLeave = LeaveType::create(['name' => 'Izin / Sakit', 'default_quota' => 6, 'requires_attachment' => true, 'is_paid' => true]);

        $year = (int) date('Y');
        foreach ([$admin, $hrd, $supervisor, $staff] as $u) {
            UserLeaveQuota::create(['user_id' => $u->id, 'leave_type_id' => $annualLeave->id, 'year' => $year, 'total_quota' => 12, 'used_days' => 0]);
            UserLeaveQuota::create(['user_id' => $u->id, 'leave_type_id' => $sickLeave->id, 'year' => $year, 'total_quota' => 6, 'used_days' => 0]);
        }

        // Sampel data wajah baseline agar Bima siap demo atau testing langsung
        $sampleDescriptor = array_map(fn ($i) => round(sin($i * 0.25) * 0.12, 5), range(1, 128));
        UserFaceData::create([
            'user_id' => $staff->id,
            'driver' => 'browser',
            'face_descriptor' => json_encode($sampleDescriptor),
            'quality_score' => 92.5,
            'status' => 'scanned',
            'last_scanned_at' => now()->subDays(3),
        ]);

        // Sampel riwayat presensi kemarin untuk melihat mini-map OpenStreetMap "Catatan Kehadiran"
        $yesterday = Carbon::yesterday('Asia/Jakarta');
        $att1 = WorkAttendance::create([
            'user_id' => $staff->id,
            'office_location_id' => 1,
            'date' => $yesterday->toDateString(),
            'clock_in_at' => $yesterday->copy()->setTime(7, 54, 12),
            'clock_out_at' => $yesterday->copy()->setTime(17, 5, 40),
            'work_type' => 'WFO',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy_meters' => 18.4,
            'distance_meters' => 0.0,
            'location_address' => 'Jl. Teknik Kimia, Keputih, Sukolilo, Surabaya',
            'checkout_latitude' => -7.2801400,
            'checkout_longitude' => 112.7973100,
            'checkout_accuracy_meters' => 21.0,
            'checkout_distance_meters' => 3.5,
            'checkout_address' => 'Jl. Teknik Kimia, Keputih, Sukolilo, Surabaya',
            'ip_address' => '10.124.24.216',
            'user_agent' => 'Chrome 131 on Linux x86_64',
            'location_label' => 'Kantor Pusat Teknik Informatika ITS',
            'is_location_suspicious' => false,
            'sampled_at' => $yesterday->copy()->setTime(7, 54, 10),
            'status' => 'Hadir',
            'face_confidence' => 94.2,
            'timezone' => 'Asia/Jakarta',
        ]);

        WorkActivity::create([
            'work_attendance_id' => $att1->id,
            'plan_description' => 'Melakukan pengecekan rekapitulasi absensi operasional mingguan, validasi berkas cuti karyawan baru, serta sinkronisasi jadwal shift departemen.',
            'realisasi_description' => 'Seluruh rekap mingguan selesai diverifikasi dan laporan kehadiran divisi telah diarsipkan ke sistem HRD.',
        ]);

        $twoDaysAgo = Carbon::today('Asia/Jakarta')->subDays(2);
        $att2 = WorkAttendance::create([
            'user_id' => $hrd->id,
            'office_location_id' => 1,
            'date' => $twoDaysAgo->toDateString(),
            'clock_in_at' => $twoDaysAgo->copy()->setTime(8, 28, 10),
            'clock_out_at' => $twoDaysAgo->copy()->setTime(17, 12, 0),
            'work_type' => 'WFA',
            'latitude' => -7.2914000,
            'longitude' => 112.7351000,
            'accuracy_meters' => 34.0,
            'distance_meters' => 6980.0,
            'location_address' => 'Jl. Raya Darmo, Wonokromo, Surabaya',
            'checkout_latitude' => -7.2914200,
            'checkout_longitude' => 112.7351200,
            'checkout_accuracy_meters' => 28.0,
            'checkout_distance_meters' => 6982.0,
            'checkout_address' => 'Jl. Raya Darmo, Wonokromo, Surabaya',
            'ip_address' => '182.253.112.44',
            'user_agent' => 'Chrome 131 on Windows 11',
            'location_label' => 'Luar Radius Kantor (WFA)',
            'is_location_suspicious' => true,
            'suspicion_reason' => 'Terindikasi selisih kota antara IP publik (Jakarta ISP) dengan koordinat GPS Surabaya (> 600 km).',
            'sampled_at' => $twoDaysAgo->copy()->setTime(8, 28, 8),
            'status' => 'Terlambat',
            'face_confidence' => 91.8,
            'timezone' => 'Asia/Jakarta',
        ]);

        WorkActivity::create([
            'work_attendance_id' => $att2->id,
            'plan_description' => 'Menyusun agenda evaluasi kinerja kuartal, wawancara kandidat developer backend Laravel, serta meninjau kebijakan presensi jarak jauh WFA.',
            'realisasi_description' => 'Wawancara kandidat selesai dilaksanakan untuk 3 pelamar dan draf kebijakan WFA siap dibahas dengan Super Admin.',
        ]);

        LeaveRequest::create([
            'user_id' => $staff->id,
            'leave_type_id' => $annualLeave->id,
            'start_date' => Carbon::now('Asia/Jakarta')->addDays(5)->toDateString(),
            'end_date' => Carbon::now('Asia/Jakarta')->addDays(6)->toDateString(),
            'total_days' => 2,
            'reason' => 'Keperluan acara keluarga di luar kota.',
            'status' => 'pending',
        ]);
    }
}
