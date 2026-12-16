<?php

namespace Tests\Feature;

use App\Models\OvertimeRequest;
use App\Models\Role;
use App\Models\User;
use App\Models\WorkAttendance;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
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

    public function test_face_enroll_compresses_to_webp_and_deletes_old_photo_on_replace_or_reset(): void
    {
        if (! function_exists('imagecreatetruecolor') || ! function_exists('imagewebp')) {
            $this->markTestSkipped('GD WebP support unavailable');
        }

        Storage::fake('local');
        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();
        $supervisor = User::where('email', 'supervisor@presensiku.test')->firstOrFail();

        $im = imagecreatetruecolor(80, 60);
        ob_start();
        imagepng($im);
        $pngBytes = ob_get_clean();
        unset($im);
        $base64 = 'data:image/png;base64,' . base64_encode((string) $pngBytes);

        $vec1 = array_map(fn ($i) => round(sin($i * 0.1) * 0.1, 5), range(1, 128));
        $vec2 = array_map(fn ($i) => round(cos($i * 0.1) * 0.1, 5), range(1, 128));

        // 1. Registrasi pertama menghasilkan file .webp
        $this->actingAs($hrd)->post('/face/enroll', [
            'target_user_id' => $supervisor->id,
            'face_descriptor' => $vec1,
            'face_snapshot' => $base64,
        ])->assertSessionHasNoErrors();

        $firstPath = $supervisor->fresh()->faceData?->image_path;
        $this->assertNotNull($firstPath);
        $this->assertStringEndsWith('.webp', $firstPath);
        Storage::disk('local')->assertExists($firstPath);

        // 2. Registrasi ulang mengganti foto & menghapus file .webp lama
        $this->actingAs($hrd)->post('/face/enroll', [
            'target_user_id' => $supervisor->id,
            'face_descriptor' => $vec2,
            'face_snapshot' => $base64,
        ])->assertSessionHasNoErrors();

        $secondPath = $supervisor->fresh()->faceData?->image_path;
        $this->assertNotNull($secondPath);
        $this->assertNotEquals($firstPath, $secondPath);
        Storage::disk('local')->assertMissing($firstPath);
        Storage::disk('local')->assertExists($secondPath);

        // 3. Reset wajah menghapus file .webp dari disk
        $this->actingAs($hrd)->post("/admin/users/{$supervisor->id}/reset-face")
            ->assertSessionHasNoErrors();
        Storage::disk('local')->assertMissing($secondPath);
    }

    public function test_missed_clock_out_at_19_00_wib_returns_zero_minutes_and_tidak_presensi_pulang(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();

        $day = Carbon::create(2026, 12, 16, 8, 15, 0, 'Asia/Jakarta');
        $att = WorkAttendance::create([
            'user_id' => $staff->id,
            'date' => $day->toDateString(),
            'clock_in_at' => $day->copy()->utc(),
            'work_type' => 'WFO',
            'status' => 'Hadir',
            'timezone' => 'Asia/Jakarta',
        ]);

        try {
            Carbon::setTestNow(Carbon::create(2026, 12, 16, 19, 5, 0, 'Asia/Jakarta'));
            $fresh = $att->fresh();
            $this->assertTrue($fresh->hasMissedClockOut());
            $this->assertSame(0, $fresh->work_duration_minutes);
            $this->assertSame('Tidak Presensi Pulang', $fresh->work_duration_label);
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_overtime_workflow_blocks_unapproved_or_wfa_and_auto_closes_regular_on_single_scan(): void
    {
        Storage::fake('local');
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $descriptor = $staff->faceData->getDescriptorVector();

        // 1. Karyawan mengajukan lembur hari ini (masih pending)
        $this->actingAs($staff)->post('/overtimes', [
            'overtime_date' => $todayStr,
            'planned_start_time' => '17:30',
            'planned_end_time' => '20:30',
            'reason' => 'Menyelesaikan deployment server produksi dan audit log lembur hari ini.',
        ])->assertSessionHasNoErrors();

        $overtime = OvertimeRequest::where('user_id', $staff->id)->firstOrFail();
        $this->assertEquals('pending', $overtime->status);

        // Tidak boleh lembur dadakan sebelum di-ACC HRD
        $noncePending = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post("/overtimes/{$overtime->id}/clock-in", [
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'location_nonce' => $noncePending,
            'face_descriptor' => $descriptor,
        ])->assertSessionHasErrors(['general']);

        // 2. Karyawan melakukan Clock-In reguler WFO terlebih dahulu
        $nonceReg = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Melaksanakan pengembangan modul utama, pengujian endpoint presensi, serta pemeliharaan basis data harian secara lengkap.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonceReg,
            'face_descriptor' => $descriptor,
        ])->assertSessionHasNoErrors();

        // 3. HRD menyetujui lembur
        $this->actingAs($hrd)->post("/hrd/overtimes/{$overtime->id}/review", [
            'decision' => 'approved',
            'review_note' => 'Disetujui lembur WFO di kantor',
        ])->assertSessionHasNoErrors();

        // 4. Mencoba mulai lembur dari luar area kantor (WFA) harus ditolak
        $nonceWfa = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post("/overtimes/{$overtime->id}/clock-in", [
            'latitude' => -7.2650000,
            'longitude' => 112.7500000,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonceWfa,
            'face_descriptor' => $descriptor,
        ])->assertSessionHasErrors(['location']);

        // 5. Sekali scan wajah di area WFO kantor -> otomatis Clock-Out reguler & Clock-In lembur!
        $nonceOtIn = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post("/overtimes/{$overtime->id}/clock-in", [
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonceOtIn,
            'face_descriptor' => $descriptor,
        ])->assertSessionHasNoErrors();

        $regAtt = WorkAttendance::where('user_id', $staff->id)->whereDate('date', $todayStr)->firstOrFail();
        $this->assertNotNull($regAtt->clock_out_at);
        $this->assertNotNull($overtime->fresh()->clock_in_at);

        // 6. Selesai lembur WFO
        $nonceOtOut = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post("/overtimes/{$overtime->id}/clock-out", [
            'latitude' => -7.2801160,
            'longitude' => 112.7973310,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonceOtOut,
            'realisasi' => 'Deployment produksi dan verifikasi database lembur telah berhasil diselesaikan.',
        ])->assertSessionHasNoErrors();

        $this->assertEquals('completed', $overtime->fresh()->status);
    }

    public function test_azure_face_api_enroll_verify_secondary_key_and_occlusion_guard(): void
    {
        Storage::fake('local');

        config([
            'services.azure_face.driver' => 'azure',
            'services.azure_face.key' => 'primary-key-bad',
            'services.azure_face.secondary_key' => 'secondary-key-ok',
            'services.azure_face.endpoint' => 'https://myface.cognitiveservices.azure.com',
            'services.azure_face.min_confidence' => 0.60,
        ]);

        // Generate valid 32x32 PNG snapshot bytes via GD so saveBase64Image -> .webp and toAzureCompatibleBytes -> .jpg both run
        $img = imagecreatetruecolor(32, 32);
        ob_start();
        imagejpeg($img, null, 90);
        $rawJpeg = (string) ob_get_clean();
        unset($img);
        $faceSnapshot = 'data:image/jpeg;base64,' . base64_encode($rawJpeg);

        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();

        $azurePhase = 'enroll';
        Http::fake(function ($request) use (&$azurePhase) {
            $url = $request->url();
            if (str_contains($url, 'nominatim.openstreetmap.org')) {
                return Http::response(['display_name' => 'Jl. Teknik Kimia, Keputih, Surabaya'], 200);
            }
            if (str_contains($url, 'ip-api.com')) {
                return Http::response(['status' => 'fail'], 200);
            }

            if (str_contains($url, '/face/v1.0/detect')) {
                // Verify secondary key retry works on 401 primary key
                if (($request->header('Ocp-Apim-Subscription-Key')[0] ?? '') === 'primary-key-bad') {
                    return Http::response(['error' => ['message' => 'Unauthorized']], 401);
                }

                // Azure /detect binary must NOT be WebP (should be converted to JPEG/PNG)
                $bodyBytes = $request->body();
                $this->assertStringStartsNotWith('RIFF', $bodyBytes);

                if ($azurePhase === 'occluded') {
                    return Http::response([[
                        'faceId' => 'face-occluded-1',
                        'faceAttributes' => ['occlusion' => ['mouthOccluded' => true, 'eyeOccluded' => false]],
                    ]], 200);
                }

                return Http::response([[
                    'faceId' => $azurePhase === 'enroll' ? 'enrolled-uuid-1111' : 'live-uuid-2222',
                    'faceAttributes' => ['occlusion' => ['mouthOccluded' => false, 'eyeOccluded' => false]],
                ]], 200);
            }

            if (str_contains($url, '/face/v1.0/verify')) {
                if ($azurePhase === 'mismatch') {
                    return Http::response(['isIdentical' => false, 'confidence' => 0.31], 200);
                }

                return Http::response(['isIdentical' => true, 'confidence' => 0.88], 200);
            }

            return Http::response([], 404);
        });

        // 1. HRD mendaftarkan wajah karyawan di mode Azure (tanpa descriptor 128D)
        $this->actingAs($hrd)->post('/face/enroll', [
            'target_user_id' => $staff->id,
            'face_snapshot' => $faceSnapshot,
        ])->assertSessionHasNoErrors();

        $staff->refresh()->load('faceData');
        $this->assertEquals('azure', $staff->faceData->driver);
        $this->assertEquals('enrolled-uuid-1111', $staff->faceData->persisted_face_id);
        Storage::disk('local')->assertExists($staff->faceData->image_path);

        // 2. Occlusion (masker) ditolak Azure guard
        $azurePhase = 'occluded';
        $this->actingAs($staff)->post('/face/verify-test', [
            'face_snapshot' => $faceSnapshot,
        ])->assertSessionHasErrors(['face']);

        // 3. Verify mismatch (< AZURE_FACE_MIN_CONFIDENCE / isIdentical: false) ditolak
        $azurePhase = 'mismatch';
        $this->actingAs($staff)->post('/face/verify-test', [
            'face_snapshot' => $faceSnapshot,
        ])->assertSessionHasErrors(['face']);

        // 4. Verify match berhasil pada Clock-In dengan 1-to-1 /detect + /verify
        $azurePhase = 'match';
        $nonce = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Menguji presensi biometrik dengan Azure Cognitive Services Face API serta validasi lokasi WFO dan penyimpanan snapshot WebP terkompresi.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce,
            'face_snapshot' => $faceSnapshot,
        ])->assertSessionHasNoErrors();

        $att = WorkAttendance::where('user_id', $staff->id)->latest('id')->firstOrFail();
        $this->assertNotNull($att->face_snapshot_path);
        Storage::disk('local')->assertExists($att->face_snapshot_path);

        // 5. Endpoint aman /face/photo/{user}: pemilik & HRD boleh lihat, user lain tanpa izin ditolak 403
        $supervisor = User::where('email', 'supervisor@presensiku.test')->firstOrFail();
        $this->actingAs($staff)->get("/face/photo/{$staff->id}")
            ->assertStatus(200)
            ->assertHeader('Cache-Control', 'max-age=0, no-store, private');
        $this->actingAs($hrd)->get("/face/photo/{$staff->id}")
            ->assertStatus(200);
        $this->actingAs($supervisor)->get("/face/photo/{$staff->id}")
            ->assertStatus(403);
    }

    public function test_failed_face_verification_preserves_nonce_for_retry_and_consumes_once_succeeded(): void
    {
        config([
            'attendance.gps_max_accuracy_meters' => 5000,
            'attendance.gps_max_sample_age_seconds' => 180,
        ]);

        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $nonce = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');

        // 1. Scan wajah gagal -> nonce TIDAK hangus sehingga user bisa langsung coba ulang di popup
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Menyelesaikan rekonsiliasi 1000 data presensi, optimasi kueri 20000 baris, dan dokumentasi API... selesai tepat waktu.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 2500.0, // Akurasi Wi-Fi laptop <= 5000m diterima
            'sampled_at' => now()->subSeconds(90)->toIso8601String(), // 90 detik masih valid (<= 180s)
            'location_nonce' => $nonce,
            'face_descriptor' => array_fill(0, 128, 0.75),
        ])->assertSessionHasErrors(['face']);

        // 2. Retry dengan nonce yang SAMA dan wajah cocok -> SUKSES (sekaligus membuktikan angka 1000/20000 & "..." diterima!)
        $rightDescriptor = $staff->faceData->getDescriptorVector();
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Menyelesaikan rekonsiliasi 1000 data presensi, optimasi kueri 20000 baris, dan dokumentasi API... selesai tepat waktu.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 2500.0,
            'sampled_at' => now()->subSeconds(90)->toIso8601String(),
            'location_nonce' => $nonce,
            'face_descriptor' => $rightDescriptor,
        ])->assertSessionHasNoErrors();

        // 3. Replay nonce yang sama saat Clock-Out -> tetap DITOLAK (anti-replay aktif setelah sukses)
        $this->actingAs($staff)->post('/attendance/clock-out', [
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 20.0,
            'sampled_at' => now()->toIso8601String(),
            'location_nonce' => $nonce,
        ])->assertSessionHasErrors(['location']);
    }

    public function test_validation_error_keys_match_frontend_fields_for_attendance_and_overtime(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();

        // 1. Rencana kerja pendek -> error pada key 'activity' (bukan 'cleaned_plan')
        $nonce = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => 'Terlalu pendek',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'location_nonce' => $nonce,
        ])->assertSessionHasErrors(['activity']);

        // 2. Pengulangan huruf spam (aaaa) -> ditolak pada key 'activity'
        $this->actingAs($staff)->post('/attendance/clock-in', [
            'activity' => str_repeat('Menulis rencana kerja harian lengkap ', 3) . 'aaaa selesai.',
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'location_nonce' => $nonce,
        ])->assertSessionHasErrors(['activity']);

        // 3. Pengajuan lembur alasan pendek -> error pada key 'reason' (bukan 'cleaned_reason')
        $this->actingAs($staff)->post('/overtimes', [
            'overtime_date' => $todayStr,
            'planned_start_time' => '17:30',
            'planned_end_time' => '19:30',
            'reason' => 'Pendek',
        ])->assertSessionHasErrors(['reason']);

        // 4. Penugasan lembur HRD instruksi pendek -> error pada key 'reason'
        $this->actingAs($hrd)->post('/hrd/overtimes/assign', [
            'user_id' => $staff->id,
            'overtime_date' => $todayStr,
            'planned_start_time' => '17:30',
            'planned_end_time' => '19:30',
            'reason' => 'Singkat',
        ])->assertSessionHasErrors(['reason']);

        // 5. Clock-Out lembur realisasi pendek -> error pada key 'overtime_realisasi' (tidak bentrok dengan 'realisasi' reguler)
        $overtime = OvertimeRequest::create([
            'user_id' => $staff->id,
            'overtime_date' => $todayStr,
            'planned_start_time' => '17:30:00',
            'planned_end_time' => '20:30:00',
            'max_duration_minutes' => 180,
            'reason' => 'Menyelesaikan audit bug lembur WFO malam ini.',
            'source' => 'hrd_assigned',
            'status' => 'approved',
            'clock_in_at' => now()->subMinutes(45),
            'timezone' => 'Asia/Jakarta',
        ]);

        $this->actingAs($staff)->post("/overtimes/{$overtime->id}/clock-out", [
            'latitude' => -7.2801154,
            'longitude' => 112.7973300,
            'accuracy' => 15.0,
            'location_nonce' => $nonce,
            'realisasi' => 'Pendek',
        ])->assertSessionHasErrors(['overtime_realisasi']);
    }

    public function test_weekend_enforcement_hrd_invalid_dates_and_face_driver_mismatch_guard(): void
    {
        $staff = User::where('email', 'staff@presensiku.test')->firstOrFail();
        $hrd = User::where('email', 'hrd@presensiku.test')->firstOrFail();

        // 1. Dashboard HRD & CSV Export tetap 200 (tidak 500) jika query tanggal tidak valid
        $this->actingAs($hrd)->get('/hrd/dashboard?start_date=bukan-tanggal&end_date=9999-99-99')->assertStatus(200);
        $this->actingAs($hrd)->get('/hrd/export-csv?start_date=invalid&end_date=invalid')->assertStatus(200);

        // 2. Driver mismatch: data wajah browser (tanpa file foto) terdeteksi tidak siap saat mode azure aktif
        config(['services.azure_face.driver' => 'azure']);
        $faceService = app(\App\Services\FaceRecognitionService::class);
        $this->assertFalse($faceService->isReadyForActiveDriver($staff->faceData));
        $this->assertTrue($faceService->hasDriverMismatch($staff->faceData));
        config(['services.azure_face.driver' => 'browser']);

        // 3. Enforcement hari libur akhir pekan (Sabtu) saat ATTENDANCE_ENFORCE_WORK_DAYS=true
        config(['attendance.enforce_work_days' => true]);
        try {
            Carbon::setTestNow(Carbon::create(2026, 12, 19, 9, 0, 0, 'Asia/Jakarta')); // Sabtu
            $nonce = $this->actingAs($staff)->getJson('/attendance/location-challenge')->json('nonce');
            $this->actingAs($staff)->post('/attendance/clock-in', [
                'activity' => 'Menyiapkan laporan evaluasi akhir pekan dan pemeriksaan dokumentasi proyek secara lengkap di kantor hari ini.',
                'latitude' => -7.2801154,
                'longitude' => 112.7973300,
                'accuracy' => 15.0,
                'sampled_at' => now()->toIso8601String(),
                'location_nonce' => $nonce,
                'face_descriptor' => $staff->faceData->getDescriptorVector(),
            ])->assertSessionHasErrors(['general']);
        } finally {
            Carbon::setTestNow();
            config(['attendance.enforce_work_days' => false]);
        }
    }
}
