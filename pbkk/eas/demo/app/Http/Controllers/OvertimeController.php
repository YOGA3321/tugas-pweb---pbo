<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\OfficeLocation;
use App\Models\OvertimeRequest;
use App\Models\User;
use App\Models\WorkAttendance;
use App\Models\WorkSchedule;
use App\Services\FaceRecognitionService;
use App\Services\LocationSecurityService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class OvertimeController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $this->syncOverdueOvertime($user->id);

        $overtimes = OvertimeRequest::with(['reviewer:id,name', 'officeLocation:id,name'])
            ->where('user_id', $user->id)
            ->orderByDesc('overtime_date')
            ->orderByDesc('id')
            ->limit(30)
            ->get();

        $todayOvertime = OvertimeRequest::with(['reviewer:id,name', 'officeLocation:id,name'])
            ->where('user_id', $user->id)
            ->where('status', 'approved')
            ->whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->orderByDesc('id')
            ->first()
            ?: OvertimeRequest::with(['reviewer:id,name', 'officeLocation:id,name'])
                ->where('user_id', $user->id)
                ->whereDate('overtime_date', $todayStr)
                ->where('status', 'approved')
                ->orderByDesc('id')
                ->first();

        $todayAttendance = WorkAttendance::where('user_id', $user->id)
            ->whereDate('date', $todayStr)
            ->first();

        return Inertia::render('Overtime/Index', [
            'overtimes' => $overtimes,
            'todayOvertime' => $todayOvertime,
            'todayAttendance' => $todayAttendance,
            'officeLocations' => OfficeLocation::where('is_active', true)->get(),
            'todayDate' => $todayStr,
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $cleanReason = $this->cleanText((string) $request->input('reason'));

        $validated = $request->validate([
            'overtime_date' => ['required', 'date', "after_or_equal:{$todayStr}"],
            'planned_start_time' => ['required', 'date_format:H:i'],
            'planned_end_time' => ['required', 'date_format:H:i'],
            'reason' => ['required', 'string'],
        ], [
            'overtime_date.after_or_equal' => 'Pengajuan lembur harus untuk hari ini atau tanggal mendatang (tidak bisa backdate).',
            'reason.required' => 'Alasan & target output lembur wajib diisi.',
        ]);

        if (mb_strlen($cleanReason) < 20) {
            return back()->withErrors(['reason' => 'Alasan & target output lembur minimal 20 karakter bersih.']);
        }

        if (preg_match('/([\p{L}])\1{3,}/u', $cleanReason)) {
            return back()->withErrors(['reason' => 'Jangan mengulang huruf yang sama 4 kali berturut-turut pada alasan lembur.']);
        }

        $start = Carbon::createFromFormat('Y-m-d H:i', "{$validated['overtime_date']} {$validated['planned_start_time']}", $tz);
        $end = Carbon::createFromFormat('Y-m-d H:i', "{$validated['overtime_date']} {$validated['planned_end_time']}", $tz);
        if ($end->lessThanOrEqualTo($start)) {
            return back()->withErrors(['planned_end_time' => 'Jam selesai lembur harus lebih besar dari jam mulai.']);
        }

        $plannedMinutes = (int) $start->diffInMinutes($end);
        if ($plannedMinutes < 30 || $plannedMinutes > 480) {
            return back()->withErrors(['planned_end_time' => 'Durasi pengajuan lembur harus antara 30 menit hingga 8 jam.']);
        }

        $exists = OvertimeRequest::where('user_id', $user->id)
            ->whereDate('overtime_date', $validated['overtime_date'])
            ->whereIn('status', ['pending', 'approved'])
            ->whereNull('clock_out_at')
            ->exists();

        if ($exists) {
            return back()->withErrors(['overtime_date' => 'Sudah ada pengajuan atau jadwal lembur aktif pada tanggal tersebut.']);
        }

        OvertimeRequest::create([
            'user_id' => $user->id,
            'overtime_date' => $validated['overtime_date'],
            'planned_start_time' => $validated['planned_start_time'] . ':00',
            'planned_end_time' => $validated['planned_end_time'] . ':00',
            'max_duration_minutes' => $plannedMinutes,
            'reason' => trim((string) $validated['reason']),
            'source' => 'employee',
            'status' => 'pending',
            'timezone' => $tz,
        ]);

        AttendanceAuditLog::record($user->id, 'overtime.requested', "Mengajukan lembur tanggal {$validated['overtime_date']} ({$validated['planned_start_time']}-{$validated['planned_end_time']})");

        return back()->with('success', 'Pengajuan lembur dikirim ke HRD/Supervisor. Lembur baru dapat dijalankan setelah disetujui (WFO).');
    }

    public function manage(Request $request)
    {
        $tz = 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $this->syncOverdueOvertime();

        $overtimes = OvertimeRequest::with([
            'user.role:id,name',
            'user.department:id,name',
            'reviewer:id,name',
            'officeLocation:id,name',
        ])
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 WHEN 'completed' THEN 2 WHEN 'missed_checkout' THEN 3 ELSE 4 END")
            ->orderByDesc('overtime_date')
            ->orderByDesc('id')
            ->limit(100)
            ->get();

        $employees = User::with(['role:id,name', 'department:id,name'])
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'employee_code', 'role_id', 'department_id']);

        return Inertia::render('Overtime/Manage', [
            'overtimes' => $overtimes,
            'employees' => $employees,
            'todayDate' => $todayStr,
        ]);
    }

    public function assign(Request $request)
    {
        $actor = $request->user();
        $tz = 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $cleanReason = $this->cleanText((string) $request->input('reason'));

        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'overtime_date' => ['required', 'date', "after_or_equal:{$todayStr}"],
            'planned_start_time' => ['required', 'date_format:H:i'],
            'planned_end_time' => ['required', 'date_format:H:i'],
            'reason' => ['required', 'string'],
        ], [
            'reason.required' => 'Instruksi/tugas lembur wajib diisi.',
        ]);

        if (mb_strlen($cleanReason) < 15) {
            return back()->withErrors(['reason' => 'Instruksi/tugas lembur minimal 15 karakter bersih.']);
        }

        $start = Carbon::createFromFormat('Y-m-d H:i', "{$validated['overtime_date']} {$validated['planned_start_time']}", $tz);
        $end = Carbon::createFromFormat('Y-m-d H:i', "{$validated['overtime_date']} {$validated['planned_end_time']}", $tz);
        if ($end->lessThanOrEqualTo($start)) {
            return back()->withErrors(['planned_end_time' => 'Jam selesai lembur harus lebih besar dari jam mulai.']);
        }

        $plannedMinutes = (int) $start->diffInMinutes($end);
        if ($plannedMinutes < 30 || $plannedMinutes > 480) {
            return back()->withErrors(['planned_end_time' => 'Durasi lembur harus antara 30 menit hingga 8 jam.']);
        }

        $targetUser = User::findOrFail($validated['user_id']);

        $exists = OvertimeRequest::where('user_id', $targetUser->id)
            ->whereDate('overtime_date', $validated['overtime_date'])
            ->whereIn('status', ['pending', 'approved'])
            ->whereNull('clock_out_at')
            ->exists();

        if ($exists) {
            return back()->withErrors(['user_id' => "{$targetUser->name} sudah memiliki jadwal lembur aktif/menunggu pada tanggal tersebut."]);
        }

        OvertimeRequest::create([
            'user_id' => $targetUser->id,
            'overtime_date' => $validated['overtime_date'],
            'planned_start_time' => $validated['planned_start_time'] . ':00',
            'planned_end_time' => $validated['planned_end_time'] . ':00',
            'max_duration_minutes' => $plannedMinutes,
            'reason' => trim((string) $validated['reason']),
            'source' => 'hrd_assigned',
            'status' => 'approved',
            'reviewed_by' => $actor->id,
            'reviewed_at' => now(),
            'review_note' => 'Ditugaskan langsung oleh ' . $actor->name,
            'timezone' => $targetUser->timezone ?: 'Asia/Jakarta',
        ]);

        AttendanceAuditLog::record($actor->id, 'overtime.assigned', "Menugaskan lembur ke {$targetUser->name} ({$validated['overtime_date']} {$validated['planned_start_time']}-{$validated['planned_end_time']})");

        return back()->with('success', "Penugasan lembur WFO untuk {$targetUser->name} berhasil dibuat dan langsung aktif.");
    }

    public function review(Request $request, OvertimeRequest $overtime)
    {
        if ($overtime->status !== 'pending') {
            return back()->with('error', 'Pengajuan lembur ini sudah diproses sebelumnya.');
        }

        $validated = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'review_note' => ['nullable', 'string', 'max:255'],
        ]);

        $overtime->update([
            'status' => $validated['decision'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'review_note' => $validated['review_note'] ?? null,
        ]);

        AttendanceAuditLog::record($request->user()->id, 'overtime.reviewed', "Lembur #{$overtime->id} ({$overtime->user?->name}) -> {$validated['decision']}");

        return back()->with('success', 'Status pengajuan lembur diperbarui menjadi ' . ($validated['decision'] === 'approved' ? 'Disetujui (WFO)' : 'Ditolak') . '.');
    }

    /**
     * Sekali klik & sekali scan wajah:
     * 1) Jika masih bekerja reguler hari ini -> otomatis Clock-Out reguler (sebelum batas 19:00 WIB)
     * 2) Langsung Clock-In lembur WFO (Wajib radius kantor, terlarang WFA / lembur dadakan)
     */
    public function clockIn(
        Request $request,
        OvertimeRequest $overtime,
        LocationSecurityService $locService,
        FaceRecognitionService $faceService
    ) {
        $user = $request->user()->load('faceData');
        if ($overtime->user_id !== $user->id) {
            abort(403, 'Anda tidak berhak memulai jadwal lembur milik pengguna lain.');
        }

        if ($overtime->status !== 'approved' || $overtime->clock_in_at !== null) {
            return back()->withErrors(['general' => 'Lembur wajib disetujui HRD/Admin terlebih dahulu dan belum pernah dimulai.']);
        }

        $tz = $user->timezone ?: 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $todayStr = $nowLocal->toDateString();

        if ($overtime->overtime_date->format('Y-m-d') !== $todayStr) {
            return back()->withErrors(['general' => 'Jadwal lembur ini hanya dapat dimulai pada tanggal ' . $overtime->overtime_date->format('d M Y') . '.']);
        }

        $request->validate([
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'accuracy' => ['required', 'numeric'],
            'location_nonce' => ['required', 'string'],
        ], [
            'latitude.required' => 'Izin lokasi GPS wajib aktif untuk presensi lembur WFO.',
        ]);

        // 1. Validasi Lokasi OpenStreetMap + Wajib WFO (jangan hanguskan nonce sebelum WFO & wajah lulus)
        $locationData = $locService->validateAndAnalyze($user, $request->all(), false);
        if ($locationData['work_type'] !== 'WFO') {
            throw ValidationException::withMessages([
                'location' => 'Presensi lembur HANYA diperbolehkan secara WFO di dalam radius kantor. Posisi GPS Anda saat ini terdeteksi di luar radius WFO (' . ($locationData['distance_meters'] ?? '?') . 'm).',
            ]);
        }

        // 2. Verifikasi Wajah 1x Scan (menyimpan snapshot terkompresi WebP)
        $faceData = $faceService->verifyForUser(
            $user,
            $request->input('face_descriptor'),
            $request->input('face_snapshot'),
            true,
            'overtime-snaps/'
        );

        // Hanguskan nonce hanya setelah lokasi WFO & verifikasi wajah lulus
        $locService->consumeChallenge($user->id, (string) $request->input('location_nonce'));

        $autoClosedRegular = false;
        $regularMarkedMissed = false;

        DB::transaction(function () use (
            $user,
            $overtime,
            $todayStr,
            $tz,
            $nowLocal,
            $locationData,
            $faceData,
            $request,
            &$autoClosedRegular,
            &$regularMarkedMissed
        ) {
            $todayAttendance = WorkAttendance::where('user_id', $user->id)
                ->whereDate('date', $todayStr)
                ->first();

            if ($todayAttendance && ! $todayAttendance->clock_out_at) {
                if ($todayAttendance->hasMissedClockOut()) {
                    $todayAttendance->update(['status' => 'Tidak Presensi Pulang']);
                    $regularMarkedMissed = true;
                    AttendanceAuditLog::record($user->id, 'attendance.missed_checkout', 'Presensi reguler melewati 19:00 WIB saat memulai lembur');
                } else {
                    $schedule = WorkSchedule::where('is_active', true)->first();
                    $newStatus = $todayAttendance->status;
                    if ($schedule && $schedule->end_time) {
                        $endAt = Carbon::parse($schedule->end_time, $tz)->setDate($nowLocal->year, $nowLocal->month, $nowLocal->day);
                        $durationMins = $todayAttendance->clock_in_at->diffInMinutes(now());
                        if ($nowLocal->lessThan($endAt) && $durationMins < 180) {
                            $newStatus = $todayAttendance->status === 'Terlambat' ? 'Terlambat & Pulang Cepat' : 'Pulang Cepat';
                        }
                    }

                    $todayAttendance->update([
                        'clock_out_at' => now(),
                        'checkout_latitude' => $locationData['latitude'],
                        'checkout_longitude' => $locationData['longitude'],
                        'checkout_accuracy_meters' => $locationData['accuracy_meters'],
                        'checkout_distance_meters' => $locationData['distance_meters'],
                        'checkout_address' => $locationData['location_address'],
                        'status' => $newStatus,
                        'is_location_suspicious' => $todayAttendance->is_location_suspicious || $locationData['is_location_suspicious'],
                        'suspicion_reason' => trim(implode(' | ', array_filter([$todayAttendance->suspicion_reason, $locationData['suspicion_reason']]))) ?: null,
                    ]);

                    $autoClosedRegular = true;
                    AttendanceAuditLog::record($user->id, 'attendance.clock_out', 'Clock-Out reguler otomatis saat memulai presensi lembur (1x scan)');
                }
            }

            $overtime->update([
                'office_location_id' => $locationData['office_location_id'],
                'clock_in_at' => now(),
                'latitude' => $locationData['latitude'],
                'longitude' => $locationData['longitude'],
                'accuracy_meters' => $locationData['accuracy_meters'],
                'distance_meters' => $locationData['distance_meters'],
                'location_address' => $locationData['location_address'],
                'ip_address' => $request->ip(),
                'location_label' => $locationData['location_label'],
                'is_location_suspicious' => $locationData['is_location_suspicious'],
                'suspicion_reason' => $locationData['suspicion_reason'],
                'face_confidence' => $faceData['confidence'],
                'face_snapshot_path' => $faceData['snapshot_path'],
                'timezone' => $tz,
            ]);

            AttendanceAuditLog::record($user->id, 'overtime.clock_in', "Memulai lembur WFO (#{$overtime->id})", [
                'distance_meters' => $locationData['distance_meters'],
                'face_confidence' => $faceData['confidence'],
                'auto_closed_regular' => $autoClosedRegular,
            ]);
        });

        if ($autoClosedRegular) {
            return back()->with('success', 'Clock-Out reguler otomatis dicatat & presensi lembur WFO dimulai (1x scan wajah).');
        }

        if ($regularMarkedMissed) {
            return back()->with('success', 'Presensi reguler tercatat Tidak Presensi Pulang (lewat 19:00 WIB), & presensi lembur WFO berhasil dimulai!');
        }

        return back()->with('success', 'Presensi masuk lembur WFO berhasil dimulai.');
    }

    public function clockOut(Request $request, OvertimeRequest $overtime, LocationSecurityService $locService)
    {
        $user = $request->user();
        if ($overtime->user_id !== $user->id) {
            abort(403);
        }

        if (! $overtime->clock_in_at) {
            return back()->withErrors(['general' => 'Lembur ini belum dimulai.']);
        }
        if ($overtime->clock_out_at) {
            return back()->withErrors(['general' => 'Lembur ini sudah selesai di-Clock-Out.']);
        }

        if ($overtime->hasMissedClockOut()) {
            $overtime->update([
                'status' => 'missed_checkout',
                'overtime_minutes' => 0,
            ]);

            return back()->withErrors(['general' => 'Batas waktu selesai lembur telah terlewat. Status dicatat sebagai Tidak Presensi Pulang (0 menit).']);
        }

        $cleanRealisasi = $this->cleanText((string) $request->input('realisasi'));

        $request->validate([
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'accuracy' => ['required', 'numeric'],
            'location_nonce' => ['required', 'string'],
            'realisasi' => ['required', 'string'],
        ], [
            'latitude.required' => 'Izin GPS wajib aktif saat menyelesaikan lembur WFO.',
            'realisasi.required' => 'Realisasi hasil pekerjaan lembur wajib diisi.',
        ]);

        if (mb_strlen($cleanRealisasi) < 20) {
            return back()->withErrors([
                'overtime_realisasi' => 'Realisasi hasil pekerjaan lembur minimal 20 karakter bersih.',
            ]);
        }

        if (preg_match('/([\p{L}])\1{3,}/u', $cleanRealisasi)) {
            return back()->withErrors([
                'overtime_realisasi' => 'Jangan mengulang huruf yang sama 4 kali berturut-turut pada realisasi lembur.',
            ]);
        }

        $locationData = $locService->validateAndAnalyze($user, $request->all(), false);
        if ($locationData['work_type'] !== 'WFO') {
            throw ValidationException::withMessages([
                'location' => 'Clock-Out lembur wajib berada di area WFO kantor.',
            ]);
        }

        $locService->consumeChallenge($user->id, (string) $request->input('location_nonce'));

        $rawMinutes = (int) Carbon::parse($overtime->clock_in_at)->diffInMinutes(now());
        $overtimeMinutes = min($overtime->max_duration_minutes ?: 480, max(0, $rawMinutes));

        $overtime->update([
            'clock_out_at' => now(),
            'checkout_latitude' => $locationData['latitude'],
            'checkout_longitude' => $locationData['longitude'],
            'checkout_accuracy_meters' => $locationData['accuracy_meters'],
            'checkout_distance_meters' => $locationData['distance_meters'],
            'checkout_address' => $locationData['location_address'],
            'realisasi_description' => trim((string) $request->input('realisasi')),
            'overtime_minutes' => $overtimeMinutes,
            'status' => 'completed',
            'is_location_suspicious' => $overtime->is_location_suspicious || $locationData['is_location_suspicious'],
            'suspicion_reason' => trim(implode(' | ', array_filter([$overtime->suspicion_reason, $locationData['suspicion_reason']]))) ?: null,
        ]);

        AttendanceAuditLog::record($user->id, 'overtime.clock_out', "Selesai lembur WFO #{$overtime->id} ({$overtimeMinutes} menit)");

        return back()->with('success', "Lembur WFO selesai dicatat ({$overtimeMinutes} menit). Terima kasih atas kerja kerasnya!");
    }

    private function syncOverdueOvertime(?int $userId = null): void
    {
        $query = OvertimeRequest::whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->where('status', 'approved');

        if ($userId !== null) {
            $query->where('user_id', $userId);
        }

        foreach ($query->get() as $item) {
            if ($item->hasMissedClockOut()) {
                $item->update([
                    'status' => 'missed_checkout',
                    'overtime_minutes' => 0,
                ]);
            }
        }
    }

    private function cleanText(string $raw): string
    {
        $stripped = strip_tags($raw);
        $decoded = html_entity_decode($stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim((string) preg_replace('/\s+/', ' ', $decoded));
    }
}
