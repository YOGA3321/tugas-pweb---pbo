<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\NationalHoliday;
use App\Models\User;
use App\Models\WorkAttendance;
use App\Models\WorkSchedule;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class HrdController extends Controller
{
    public function dashboard(Request $request)
    {
        $tz = 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $todayStr = $nowLocal->toDateString();

        $this->syncOverdueAttendances();

        $startDate = $this->parseDateOrDefault($request->query('start_date'), $nowLocal->copy()->startOfMonth(), $tz);
        $endDate = $this->parseDateOrDefault($request->query('end_date'), $nowLocal->copy(), $tz);
        if ($startDate > $endDate) {
            [$startDate, $endDate] = [$endDate, $startDate];
        }

        $todayAttendances = WorkAttendance::with(['user.role', 'user.department', 'activity', 'officeLocation'])
            ->whereDate('date', $todayStr)
            ->orderByDesc('clock_in_at')
            ->get();

        $presentUserIds = $todayAttendances->pluck('user_id')->all();

        $onLeaveStaff = User::with(['role', 'department'])
            ->where('status', 'active')
            ->whereHas('leaveRequests', fn ($q) => $q->where('status', 'approved')
                ->whereDate('start_date', '<=', $todayStr)
                ->whereDate('end_date', '>=', $todayStr))
            ->get(['id', 'name', 'email', 'employee_code', 'role_id', 'department_id']);

        $leaveUserIds = $onLeaveStaff->pluck('id')->all();

        $missingStaff = User::with(['role', 'department'])
            ->where('status', 'active')
            ->whereNotIn('id', array_merge($presentUserIds, $leaveUserIds))
            ->get(['id', 'name', 'email', 'employee_code', 'role_id', 'department_id']);

        $periodAttendances = WorkAttendance::with(['user.role', 'user.department', 'activity'])
            ->whereBetween('date', [$startDate, $endDate])
            ->orderByDesc('date')
            ->orderByDesc('clock_in_at')
            ->get();

        $stats = [
            'today_present' => $todayAttendances->count(),
            'today_late' => $todayAttendances->filter(fn ($a) => str_contains($a->status, 'Terlambat'))->count(),
            'today_leave' => $onLeaveStaff->count(),
            'today_missing' => $missingStaff->count(),
            'period_suspicious' => $periodAttendances->where('is_location_suspicious', true)->count(),
            'period_wfo' => $periodAttendances->where('work_type', 'WFO')->count(),
            'period_wfa' => $periodAttendances->where('work_type', 'WFA')->count(),
        ];

        $staffSummary = $periodAttendances->groupBy('user_id')->map(function ($records) {
            $u = $records->first()->user;
            $mins = $records->sum('work_duration_minutes');

            return [
                'user_id' => $u->id,
                'name' => $u->name,
                'employee_code' => $u->employee_code,
                'role' => $u->role?->name ?? '-',
                'department' => $u->department?->name ?? '-',
                'total_days' => $records->count(),
                'total_hours_label' => intdiv($mins, 60) . 'j ' . ($mins % 60) . 'm',
                'late_count' => $records->filter(fn ($r) => str_contains($r->status, 'Terlambat'))->count(),
                'suspicious_count' => $records->where('is_location_suspicious', true)->count(),
                'wfo_count' => $records->where('work_type', 'WFO')->count(),
                'wfa_count' => $records->where('work_type', 'WFA')->count(),
            ];
        })->values();

        return Inertia::render('Hrd/Dashboard', [
            'filters' => ['start_date' => $startDate, 'end_date' => $endDate],
            'stats' => $stats,
            'todayAttendances' => $todayAttendances,
            'missingStaff' => $missingStaff,
            'onLeaveStaff' => $onLeaveStaff,
            'periodAttendances' => $periodAttendances->take(80)->values(),
            'staffSummary' => $staffSummary,
            'recentAuditLogs' => AttendanceAuditLog::with('actor:id,name')->orderByDesc('id')->limit(8)->get(),
        ]);
    }

    public function updateStatus(Request $request, WorkAttendance $attendance)
    {
        $validated = $request->validate([
            'status' => ['required', 'in:Hadir,Terlambat,Pulang Cepat,Terlambat & Pulang Cepat,Sedang Cuti,Tidak Presensi Pulang,Tidak Melakukan Presensi'],
            'clear_suspicious' => ['nullable', 'boolean'],
            'note' => ['nullable', 'string', 'max:200'],
        ]);

        $old = $attendance->status;
        $attendance->update([
            'status' => $validated['status'],
            'is_location_suspicious' => $request->boolean('clear_suspicious') ? false : $attendance->is_location_suspicious,
        ]);

        AttendanceAuditLog::record(
            $request->user()->id,
            'attendance.corrected',
            "Koreksi presensi #{$attendance->id}: {$old} -> {$validated['status']}",
            ['note' => $validated['note'] ?? null]
        );

        return back()->with('success', 'Status presensi berhasil dikoreksi.');
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $tz = 'Asia/Jakarta';
        $nowLocal = Carbon::now($tz);
        $this->syncOverdueAttendances();

        $startDate = $this->parseDateOrDefault($request->query('start_date'), $nowLocal->copy()->startOfMonth(), $tz);
        $endDate = $this->parseDateOrDefault($request->query('end_date'), $nowLocal->copy(), $tz);
        if ($startDate > $endDate) {
            [$startDate, $endDate] = [$endDate, $startDate];
        }

        $rows = WorkAttendance::with(['user.role', 'user.department', 'activity'])
            ->whereBetween('date', [$startDate, $endDate])
            ->orderByDesc('date')
            ->get();

        $filename = "rekap-presensiku-{$startDate}-sd-{$endDate}.csv";

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'Tanggal', 'NIP/ID', 'Nama', 'Role', 'Departemen', 'Clock In', 'Clock Out',
                'Durasi', 'Mode', 'Status', 'Koordinat Masuk', 'Alamat OSM', 'Jarak Kantor (m)',
                'Face Match (%)', 'Anomali GPS', 'IP Address', 'Rencana Kerja', 'Realisasi',
            ]);

            foreach ($rows as $r) {
                fputcsv($out, [
                    $r->date?->format('Y-m-d'),
                    $r->user?->employee_code,
                    $r->user?->name,
                    $r->user?->role?->name,
                    $r->user?->department?->name,
                    $r->clock_in_at?->setTimezone('Asia/Jakarta')->format('H:i:s'),
                    $r->clock_out_at?->setTimezone('Asia/Jakarta')->format('H:i:s') ?? '-',
                    $r->work_duration_label,
                    $r->work_type,
                    $r->status,
                    "{$r->latitude}, {$r->longitude}",
                    $r->location_address,
                    $r->distance_meters,
                    $r->face_confidence ?? '-',
                    $r->is_location_suspicious ? ('Ya: ' . $r->suspicion_reason) : 'Aman',
                    $r->ip_address,
                    $r->activity?->plan_description,
                    $r->activity?->realisasi_description ?? '-',
                ]);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function schedules()
    {
        return Inertia::render('Hrd/Schedules', [
            'schedules' => WorkSchedule::orderByDesc('is_active')->orderBy('id')->get(),
            'holidays' => NationalHoliday::orderBy('date')->get(),
        ]);
    }

    public function storeSchedule(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'start_time' => ['required'],
            'end_time' => ['required'],
            'late_tolerance_minutes' => ['required', 'integer', 'min:0', 'max:180'],
            'early_access_minutes' => ['required', 'integer', 'min:0', 'max:180'],
            'work_days' => ['required', 'array', 'min:1'],
        ]);

        WorkSchedule::create([
            ...$validated,
            'start_time' => strlen($validated['start_time']) === 5 ? $validated['start_time'] . ':00' : $validated['start_time'],
            'end_time' => strlen($validated['end_time']) === 5 ? $validated['end_time'] . ':00' : $validated['end_time'],
            'is_active' => false,
        ]);

        return back()->with('success', 'Jadwal kerja baru berhasil ditambahkan.');
    }

    public function activateSchedule(Request $request, WorkSchedule $schedule)
    {
        WorkSchedule::query()->update(['is_active' => false]);
        $schedule->update(['is_active' => true]);
        AttendanceAuditLog::record($request->user()->id, 'schedule.activated', "Mengaktifkan shift {$schedule->name}");

        return back()->with('success', "Shift '{$schedule->name}' sekarang aktif.");
    }

    public function storeHoliday(Request $request)
    {
        $validated = $request->validate([
            'date' => ['required', 'date', 'unique:national_holidays,date'],
            'name' => ['required', 'string', 'max:150'],
            'type' => ['required', 'string', 'max:50'],
        ]);

        NationalHoliday::create([...$validated, 'is_holiday' => true]);

        return back()->with('success', 'Hari libur berhasil ditambahkan.');
    }

    public function deleteHoliday(NationalHoliday $holiday)
    {
        $holiday->delete();

        return back()->with('success', 'Hari libur dihapus.');
    }

    private function parseDateOrDefault(mixed $raw, Carbon $fallback, string $tz): string
    {
        if (! is_string($raw) || trim($raw) === '') {
            return $fallback->toDateString();
        }

        try {
            return Carbon::parse(trim($raw), $tz)->toDateString();
        } catch (\Throwable) {
            return $fallback->toDateString();
        }
    }

    private function syncOverdueAttendances(): void
    {
        $open = WorkAttendance::whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->where('status', '!=', 'Tidak Presensi Pulang')
            ->get();

        foreach ($open as $att) {
            if ($att->hasMissedClockOut()) {
                $att->update(['status' => 'Tidak Presensi Pulang']);
            }
        }
    }
}
