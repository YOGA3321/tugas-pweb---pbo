<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use App\Models\WorkAttendance;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PresensiKuWorkflowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        Http::fake([
            'nominatim.openstreetmap.org/*' => Http::response(['display_name' => 'Jl. Teknik Kimia, Keputih, Surabaya'], 200),
            'ip-api.com/*' => Http::response(['status' => 'fail'], 200),
        ]);
    }

    public function test_rbac_blocks_employee_from_hrd_and_admin_routes(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();

        $this->actingAs($staff)->get('/attendance')->assertStatus(200);
        $this->actingAs($staff)->get('/hrd/dashboard')->assertStatus(403);
        $this->actingAs($staff)->get('/admin/roles')->assertStatus(403);
        $this->actingAs($staff)->get('/admin/locations')->assertStatus(403);

        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();
        $this->actingAs($hrd)->get('/hrd/dashboard')->assertStatus(200);
        $this->actingAs($hrd)->get('/admin/roles')->assertStatus(403);
    }

    public function test_mandatory_gps_blocks_even_super_admin_without_coordinates(): void
    {
        $admin = User::where('email', 'admin@presensiku.test')->firstOrFail();

        $res = $this->actingAs($admin)->post('/attendance/clock-in', [
            'activity' => str_repeat('Menyiapkan evaluasi sistem kepegawaian perusahaan dan audit log akses role. ', 2),
        ]);

        $res->assertSessionHasErrors(['latitude']);
    }

    public function test_anti_fake_gps_rejects_impossible_travel_teleportation(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        // Set latest clock_in to 10 minutes ago in Surabaya so Jakarta jump > 600km in 10m triggers velocity guard
        WorkAttendance::where('user_id', $staff->id)->update([
            'clock_in_at' => now()->subMinutes(10),
            'clock_out_at' => null,
            'date' => Carbon::yesterday('Asia/Jakarta')->toDateString(),
        ]);

        $nonce = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $descriptor = $staff->faceData->getDescriptorVector();

        $res = $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Melakukan sinkronisasi modul keuangan perusahaan dan pengecekan laporan harian secara terperinci hari ini.',
            'latitude' => -6.2000000,
            'longitude' => 106.8166667,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce,
            'samples' => [
                ['latitude' => -6.2000000, 'longitude' => 106.8166667, 'accuracy' => 15.0, 'timestamp' => now()->timestamp * 1000],
                ['latitude' => -6.2000010, 'longitude' => 106.8166670, 'accuracy' => 15.0, 'timestamp' => now()->timestamp * 1000],
            ],
            'face_descriptor' => $descriptor,
        ]);

        $res->assertSessionHasErrors(['location']);
    }

    public function test_face_mismatch_is_rejected_and_valid_clock_in_out_succeeds(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $nonce1 = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');

        // 1. Wajah salah (vektor berbeda jauh)
        $wrongDescriptor = array_fill(0, 128, 0.75);
        $badFace = $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Mengerjakan integrasi endpoint laporan presensi harian serta pengujian unit aplikasi berbasis Laravel 13.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 18.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce1,
            'face_descriptor' => $wrongDescriptor,
        ]);
        $badFace->assertSessionHasErrors(['face']);

        // 2. Wajah cocok + GPS valid di kantor -> WFO Clock-In sukses
        $nonce2 = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $rightDescriptor = $staff->faceData->getDescriptorVector();
        $goodIn = $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Mengerjakan integrasi endpoint laporan presensi harian serta pengujian unit aplikasi berbasis Laravel 13.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 18.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce2,
            'samples' => [
                ['latitude' => -7.2801150, 'longitude' => 112.7973290, 'accuracy' => 19.0, 'timestamp' => now()->timestamp * 1000],
                ['latitude' => -7.2801154, 'longitude' => 112.7973300, 'accuracy' => 18.0, 'timestamp' => now()->timestamp * 1000],
            ],
            'face_descriptor' => $rightDescriptor,
        ]);
        $goodIn->assertSessionHasNoErrors();

        $todayAtt = WorkAttendance::where('user_id', $staff->id)
            ->whereDate('date', Carbon::now('Asia/Jakarta')->toDateString())
            ->firstOrFail();
        $this->assertEquals('WFO', $todayAtt->work_type);

        // 3. Clock-Out wajib GPS -> Sukses + Realisasi
        $nonce3 = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $goodOut = $this->actingAs($staff)->post('/attendance/clock-out', [
            'latitude' => -7.2801200,
            'longitude' => 112.7973350,
            'accuracy' => 20.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce3,
        ]);
        $goodOut->assertSessionHasNoErrors();
        $this->assertNotNull($todayAtt->fresh()->clock_out_at);

        $realisasiRes = $this->actingAs($staff)->post('/attendance/realisasi', [
            'work_attendance_id' => $todayAtt->id,
            'realisasi' => 'Seluruh endpoint dan validasi keamanan GPS OpenStreetMap telah selesai diuji dan terdokumentasi.',
        ]);
        $realisasiRes->assertSessionHasNoErrors();
    }

    public function test_dynamic_role_crud_and_hrd_csv_export(): void
    {
        $admin = User::where('email', 'admin@presensiku.test')->firstOrFail();

        $this->actingAs($admin)->post('/admin/roles', [
            'name' => 'Kepala Cabang',
            'description' => 'Memantau dashboard dan menyetujui cuti cabang.',
            'permissions' => ['attendance.own', 'hrd.dashboard', 'hrd.leaves'],
        ])->assertSessionHasNoErrors();

        $newRole = Role::where('slug', 'kepala-cabang')->first();
        $this->assertNotNull($newRole);
        $this->assertContains('hrd.dashboard', $newRole->permissions);

        $this->actingAs($admin)->get('/hrd/export-csv')->assertStatus(200);
    }

    public function test_only_admin_or_hrd_can_enroll_faces_while_staff_can_only_verify_match(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $supervisor = User::where('email', 'supervisor@presensiku.test')->firstOrFail();
        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();

        $sampleVector = array_map(fn ($i) => round(cos($i * 0.2) * 0.14, 5), range(1, 128));

        // 1. Karyawan biasa & Supervisor dilarang mendaftarkan wajah (sendiri maupun orang lain)
        $this->actingAs($staff)->post('/face/enroll', [
            'target_user_id' => $staff->id,
            'face_descriptor' => $sampleVector,
        ])->assertStatus(403);

        $this->actingAs($supervisor)->post('/face/enroll', [
            'target_user_id' => $supervisor->id,
            'face_descriptor' => $sampleVector,
        ])->assertStatus(403);

        // 2. HRD / Super Admin dapat mendaftarkan wajah milik orang lain (mis. Supervisor)
        $this->actingAs($hrd)->post('/face/enroll', [
            'target_user_id' => $supervisor->id,
            'face_descriptor' => $sampleVector,
            'quality_score' => 94.5,
        ])->assertSessionHasNoErrors();

        $this->assertEquals('scanned', $supervisor->fresh()->faceData?->status);

        // 3. Karyawan hanya bisa melakukan cek kecocokan wajah (/face/verify-test)
        $wrongVector = array_fill(0, 128, 0.8);
        $this->actingAs($staff)->post('/face/verify-test', [
            'face_descriptor' => $wrongVector,
        ])->assertSessionHasErrors(['face']);

        $rightVector = $staff->faceData->getDescriptorVector();
        $matchRes = $this->actingAs($staff)->post('/face/verify-test', [
            'face_descriptor' => $rightVector,
        ]);
        $matchRes->assertSessionHasNoErrors();
        $this->assertStringContainsString('Wajah terverifikasi cocok', (string) session('success'));
    }

    public function test_admin_can_edit_own_and_employee_profile_and_cannot_delete_self(): void
    {
        $admin = User::where('email', 'admin@presensiku.test')->firstOrFail();
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();

        // 1. Edit profil sendiri lewat /profile dan /admin/users/{id}
        $this->actingAs($admin)->post('/profile', [
            'name' => 'Ageng Prayogo Updated',
            'email' => $admin->email,
            'phone' => '081299998888',
            'position' => 'Lead Developer',
        ])->assertSessionHasNoErrors();

        $this->assertEquals('Ageng Prayogo Updated', $admin->fresh()->name);

        $this->actingAs($admin)->post("/admin/users/{$staff->id}", [
            'name' => 'Bima Pratama Edited',
            'email' => $staff->email,
            'employee_code' => $staff->employee_code,
            'role_id' => $staff->role_id,
            'department_id' => $staff->department_id,
            'status' => 'active',
            'position' => 'Senior Operasional',
        ])->assertSessionHasNoErrors();

        $this->assertEquals('Bima Pratama Edited', $staff->fresh()->name);

        // 2. Tidak bisa menghapus akun sendiri
        $selfDelete = $this->actingAs($admin)->delete("/admin/users/{$admin->id}");
        $selfDelete->assertSessionHas('error');
        $this->assertDatabaseHas('users', ['id' => $admin->id]);

        // 3. Bisa menghapus user lain
        $this->actingAs($admin)->delete("/admin/users/{$staff->id}")
            ->assertSessionHasNoErrors();
        $this->assertDatabaseMissing('users', ['id' => $staff->id]);
    }
}
