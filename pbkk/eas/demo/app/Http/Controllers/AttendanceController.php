<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\NationalHoliday;
use App\Models\OfficeLocation;
use App\Models\OvertimeRequest;
use App\Models\WorkActivity;
use App\Models\WorkAttendance;
use App\Models\WorkSchedule;
use App\Services\FaceRecognitionService;
use App\Services\LocationSecurityService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user()->load(['role', 'department', 'faceData']);
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $today = Carbon::now($tz)->startOfDay();

        $todayAttendance = WorkAttendance::with(['activity', 'officeLocation'])
            ->where('user_id', $user->id)
            ->whereDate('date', $today->toDateString())
            ->first();

        if ($todayAttendance && $todayAttendance->hasMissedClockOut() && $todayAttendance->status !== 'Tidak Presensi Pulang') {
            $todayAttendance->update(['status' => 'Tidak Presensi Pulang']);
            $todayAttendance->refresh();
        }

        $activeOngoingOvertime = OvertimeRequest::with(['reviewer:id,name', 'officeLocation:id,name'])
            ->where('user_id', $user->id)
            ->where('status', 'approved')
            ->whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->orderByDesc('id')
            ->first();

        if ($activeOngoingOvertime && $activeOngoingOvertime->hasMissedClockOut()) {
            $activeOngoingOvertime->update([
                'status' => 'missed_checkout',
                'overtime_minutes' => 0,
            ]);
            $activeOngoingOvertime = null;
        }

        $todayOvertime = $activeOngoingOvertime ?: OvertimeRequest::with(['reviewer:id,name', 'officeLocation:id,name'])
            ->where('user_id', $user->id)
            ->whereDate('overtime_date', $today->toDateString())
            ->whereIn('status', ['pending', 'approved', 'completed', 'missed_checkout'])
            ->orderByDesc('id')
            ->first();

        if ($todayOvertime && $todayOvertime->hasMissedClockOut() && $todayOvertime->status === 'approved') {
            $todayOvertime->update([
                'status' => 'missed_checkout',
                'overtime_minutes' => 0,
            ]);
            $todayOvertime->refresh();
        }

        $schedule = WorkSchedule::where('is_active', true)->first() ?? WorkSchedule::first();
        $enforceWorkDays = (bool) config('attendance.enforce_work_days', true);
        $scheduleIsWorkDay = $schedule ? $schedule->isWorkDay($today, $tz) : true;
        $isWorkDay = $enforceWorkDays ? $scheduleIsWorkDay : true;

        $holiday = NationalHoliday::whereDate('date', $today->toDateString())
            ->where('is_holiday', true)
            ->first();

        $nonWorkDayReason = null;
        if ($holiday) {
            $nonWorkDayReason = $holiday->name;
        } elseif (! $isWorkDay) {
            $dayName = $today->copy()->locale('id')->translatedFormat('l');
            $shiftLabel = $schedule?->name ?? 'Reguler';
            $nonWorkDayReason = "Hari {$dayName} di luar jadwal hari kerja aktif ({$shiftLabel}).";
        }

        $activeLeave = $user->leaveRequests()
            ->with('leaveType')
            ->where('status', 'approved')
            ->whereDate('start_date', '<=', $today->toDateString())
            ->whereDate('end_date', '>=', $today->toDateString())
            ->first();

        $history = WorkAttendance::with(['activity', 'officeLocation', 'user'])
            ->where('user_id', $user->id)
            ->orderByDesc('date')
            ->limit(25)
            ->get();

        return Inertia::render('Attendance/WorkTime', [
            'todayAttendance' => $todayAttendance,
            'todayOvertime' => $todayOvertime,
            'schedule' => $schedule,
            'officeLocations' => OfficeLocation::where('is_active', true)->get(),
            'isWorkDay' => $isWorkDay && ! $holiday,
            'holidayName' => $holiday?->name,
            'nonWorkDayReason' => $nonWorkDayReason,
            'gpsConfig' => [
                'maxAccuracyMeters' => (float) config('attendance.gps_max_accuracy_meters', 5000),
                'maxSampleAgeSeconds' => (int) config('attendance.gps_max_sample_age_seconds', 180),
            ],
            'activeLeave' => $activeLeave,
            'history' => $history,
            'clientIp' => $request->ip(),
            'userAgent' => $request->userAgent(),
        ]);
    }

    public function locationChallenge(Request $request, LocationSecurityService $locService): JsonResponse
    {
        return response()->json($locService->issueChallenge($request->user()->id));
    }

    public function clockIn(
        Request $request,
        LocationSecurityService $locService,
        FaceRecognitionService $faceService
    ) {
        $user = $request->user()->load('faceData');
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $todayStr = $nowLocal->toDateString();

        $cleanPlan = $this->cleanText((string) $request->input('activity'));

        $request->validate([
            'activity' => ['required', 'string'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'accuracy' => ['required', 'numeric'],
            'location_nonce' => ['required', 'string'],
        ], [
            'activity.required' => 'Rencana aktivitas kerja wajib diisi.',
            'latitude.required' => 'Izin akses lokasi GPS wajib aktif untuk melakukan Clock-In.',
        ]);

        if (mb_strlen($cleanPlan) < 100) {
            return back()->withErrors([
                'activity' => 'Rencana aktivitas kerja minimal 100 karakter bersih agar pekerjaan terdata jelas.',
            ]);
        }

        if (preg_match('/([\p{L}])\1{3,}/u', $cleanPlan)) {
            return back()->withErrors(['activity' => 'Jangan mengulang huruf yang sama 4 kali berturut-turut pada rencana kerja.']);
        }

        if (WorkAttendance::where('user_id', $user->id)->whereDate('date', $todayStr)->exists()) {
            return back()->withErrors(['general' => 'Anda sudah melakukan presensi masuk hari ini.']);
        }

        if (NationalHoliday::whereDate('date', $todayStr)->where('is_holiday', true)->exists()) {
            return back()->withErrors(['general' => 'Hari ini terdaftar sebagai hari libur. Presensi dinonaktifkan.']);
        }

        $onLeave = $user->leaveRequests()
            ->where('status', 'approved')
            ->whereDate('start_date', '<=', $todayStr)
            ->whereDate('end_date', '>=', $todayStr)
            ->exists();
        if ($onLeave) {
            return back()->withErrors(['general' => 'Anda sedang berada pada periode cuti yang disetujui.']);
        }

        $schedule = WorkSchedule::where('is_active', true)->first();
        if ($schedule && (bool) config('attendance.enforce_work_days', true) && ! $schedule->isWorkDay($nowLocal, $tz)) {
            $dayName = $nowLocal->copy()->locale('id')->translatedFormat('l');

            return back()->withErrors([
                'general' => "Hari {$dayName} di luar jadwal hari kerja aktif ({$schedule->name}). Presensi reguler ditutup.",
            ]);
        }

        if ($schedule && (bool) config('attendance.enforce_time_window', false)) {
            $startBoundary = Carbon::parse($schedule->start_time, $tz)->setDate($nowLocal->year, $nowLocal->month, $nowLocal->day);
            $early = $startBoundary->copy()->subMinutes($schedule->early_access_minutes);
            $endBoundary = Carbon::parse($schedule->end_time, $tz)->setDate($nowLocal->year, $nowLocal->month, $nowLocal->day);

            if ($nowLocal->lessThan($early)) {
                return back()->withErrors(['general' => 'Presensi belum dibuka. Bisa diakses mulai pukul ' . $early->format('H:i') . '.']);
            }
            if ($nowLocal->greaterThan($endBoundary)) {
                return back()->withErrors(['general' => 'Waktu shift kerja hari ini telah berakhir.']);
            }
        }

        // 1. Validasi Lokasi OpenStreetMap & Anti-Fake GPS (jangan hanguskan nonce sebelum verifikasi wajah lulus)
        $locationData = $locService->validateAndAnalyze($user, $request->all(), false);

        // 2. Verifikasi Biometrik Wajah
        $faceData = $faceService->verifyForUser(
            $user,
            $request->input('face_descriptor'),
            $request->input('face_snapshot')
        );

        // Hanguskan nonce setelah lokasi & wajah sama-sama valid
        $locService->consumeChallenge($user->id, (string) $request->input('location_nonce'));

        // 3. Hitung Status Hadir vs Terlambat
        $status = 'Hadir';
        if ($schedule) {
            $startAt = Carbon::parse($schedule->start_time, $tz)->setDate($nowLocal->year, $nowLocal->month, $nowLocal->day);
            $tolerance = $schedule->late_tolerance_minutes ?? 20;
            if ($nowLocal->greaterThan($startAt->copy()->addMinutes($tolerance))) {
                $status = 'Terlambat';
            }
        }

        DB::transaction(function () use ($user, $todayStr, $tz, $locationData, $faceData, $status, $request) {
            $attendance = WorkAttendance::create([
                'user_id' => $user->id,
                'office_location_id' => $locationData['office_location_id'],
                'date' => $todayStr,
                'clock_in_at' => now(),
                'work_type' => $locationData['work_type'],
                'latitude' => $locationData['latitude'],
                'longitude' => $locationData['longitude'],
                'accuracy_meters' => $locationData['accuracy_meters'],
                'distance_meters' => $locationData['distance_meters'],
                'location_address' => $locationData['location_address'],
                'ip_address' => $request->ip(),
                'user_agent' => (string) $request->userAgent(),
                'location_label' => $locationData['location_label'],
                'is_location_suspicious' => $locationData['is_location_suspicious'],
                'suspicion_reason' => $locationData['suspicion_reason'],
                'sampled_at' => $locationData['sampled_at'],
                'status' => $status,
                'face_confidence' => $faceData['confidence'],
                'face_snapshot_path' => $faceData['snapshot_path'],
                'timezone' => $tz,
            ]);

            WorkActivity::create([
                'work_attendance_id' => $attendance->id,
                'plan_description' => trim((string) $request->input('activity')),
            ]);

            AttendanceAuditLog::record($user->id, 'attendance.clock_in', "Clock-In {$status} ({$locationData['work_type']})", [
                'distance_meters' => $locationData['distance_meters'],
                'face_confidence' => $faceData['confidence'],
                'suspicious' => $locationData['is_location_suspicious'],
            ]);
        });

        $msg = 'Clock-In berhasil dicatat (' . $status . ' · ' . $locationData['work_type'] . '). Selamat bekerja!';
        if ($locationData['is_location_suspicious']) {
            $msg .= ' Catatan: sistem menandai anomali IP/lokasi untuk ditinjau HRD.';
        }

        return back()->with('success', $msg);
    }

    public function clockOut(Request $request, LocationSecurityService $locService)
    {
        $user = $request->user();
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $request->validate([
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'accuracy' => ['required', 'numeric'],
            'location_nonce' => ['required', 'string'],
        ], [
            'latitude.required' => 'Izin akses lokasi GPS wajib aktif saat Clock-Out.',
        ]);

        $attendance = WorkAttendance::where('user_id', $user->id)
            ->whereDate('date', $todayStr)
            ->first();

        if (! $attendance) {
            return back()->withErrors(['general' => 'Anda belum melakukan Clock-In hari ini.']);
        }
        if ($attendance->clock_out_at) {
            return back()->withErrors(['general' => 'Anda sudah melakukan Clock-Out hari ini.']);
        }
        if ($attendance->hasMissedClockOut()) {
            $attendance->update(['status' => 'Tidak Presensi Pulang']);

            return back()->withErrors(['general' => 'Batas presensi pulang (19:00 WIB) telah terlewat. Presensi tercatat sebagai Tidak Presensi Pulang (0 menit).']);
        }

        $locationData = $locService->validateAndAnalyze($user, $request->all());
        $nowLocal = Carbon::now($tz);
        $schedule = WorkSchedule::where('is_active', true)->first();
        $newStatus = $attendance->status;

        if ($schedule && $schedule->end_time) {
            $endAt = Carbon::parse($schedule->end_time, $tz)->setDate($nowLocal->year, $nowLocal->month, $nowLocal->day);
            $durationMins = $attendance->clock_in_at->diffInMinutes(now());
            if ($nowLocal->lessThan($endAt) && $durationMins < 180) {
                $newStatus = $attendance->status === 'Terlambat' ? 'Terlambat & Pulang Cepat' : 'Pulang Cepat';
            }
        }

        $attendance->update([
            'clock_out_at' => now(),
            'checkout_latitude' => $locationData['latitude'],
            'checkout_longitude' => $locationData['longitude'],
            'checkout_accuracy_meters' => $locationData['accuracy_meters'],
            'checkout_distance_meters' => $locationData['distance_meters'],
            'checkout_address' => $locationData['location_address'],
            'status' => $newStatus,
            'is_location_suspicious' => $attendance->is_location_suspicious || $locationData['is_location_suspicious'],
            'suspicion_reason' => trim(implode(' | ', array_filter([$attendance->suspicion_reason, $locationData['suspicion_reason']]))) ?: null,
        ]);

        AttendanceAuditLog::record($user->id, 'attendance.clock_out', "Clock-Out tercatat ({$newStatus})");

        return back()->with('success', 'Clock-Out berhasil dicatat. Silakan lengkapi realisasi kerja Anda.');
    }

    public function updateRealisasi(Request $request)
    {
        $cleanRealisasi = $this->cleanText((string) $request->input('realisasi'));

        $request->validate([
            'work_attendance_id' => ['required', 'exists:work_attendances,id'],
            'realisasi' => ['required', 'string'],
        ], [
            'realisasi.required' => 'Realisasi pekerjaan wajib diisi.',
        ]);

        if (mb_strlen($cleanRealisasi) < 50) {
            return back()->withErrors(['realisasi' => 'Realisasi pekerjaan minimal 50 karakter bersih.']);
        }

        if (preg_match('/([\p{L}])\1{3,}/u', $cleanRealisasi)) {
            return back()->withErrors(['realisasi' => 'Jangan mengulang huruf yang sama 4 kali berturut-turut.']);
        }

        $user = $request->user();
        $attendance = WorkAttendance::with('activity')->findOrFail($request->input('work_attendance_id'));

        if ($attendance->user_id !== $user->id && ! $user->hasPermission('hrd.reports')) {
            abort(403);
        }

        if (! $attendance->clock_out_at) {
            return back()->withErrors(['realisasi' => 'Realisasi hanya dapat diisi setelah melakukan Clock-Out.']);
        }

        $attendance->activity()->updateOrCreate(
            ['work_attendance_id' => $attendance->id],
            ['realisasi_description' => trim((string) $request->input('realisasi'))]
        );

        return back()->with('success', 'Realisasi pekerjaan berhasil disimpan.');
    }

    private function cleanText(string $raw): string
    {
        $stripped = strip_tags($raw);
        $decoded = html_entity_decode($stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim((string) preg_replace('/\s+/', ' ', $decoded));
    }
}
