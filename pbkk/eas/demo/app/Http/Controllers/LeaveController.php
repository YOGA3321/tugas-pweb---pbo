<?php

namespace App\Http\Controllers;

use App\Models\AttendanceAuditLog;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\NationalHoliday;
use App\Models\UserLeaveQuota;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class LeaveController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $year = (int) Carbon::now($tz)->year;

        return Inertia::render('Leave/Index', [
            'quotas' => UserLeaveQuota::with('leaveType')->where('user_id', $user->id)->where('year', $year)->get(),
            'leaveTypes' => LeaveType::all(),
            'requests' => LeaveRequest::with(['leaveType', 'reviewer'])
                ->where('user_id', $user->id)
                ->orderByDesc('id')
                ->get(),
            'todayDate' => Carbon::now($tz)->toDateString(),
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $tz = $user->timezone ?: 'Asia/Jakarta';
        $todayStr = Carbon::now($tz)->toDateString();

        $validated = $request->validate([
            'leave_type_id' => ['required', 'exists:leave_types,id'],
            'start_date' => ['required', 'date', "after_or_equal:{$todayStr}"],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['required', 'string', 'min:10', 'max:500'],
        ], [
            'start_date.after_or_equal' => 'Tanggal mulai cuti minimal hari ini (tidak bisa backdate).',
            'end_date.after_or_equal' => 'Tanggal selesai cuti harus sama atau setelah tanggal mulai.',
            'reason.min' => 'Alasan pengajuan cuti minimal 10 karakter.',
        ]);

        $holidays = NationalHoliday::where('is_holiday', true)->pluck('date')->map(fn ($d) => Carbon::parse($d)->toDateString())->all();
        $workingDays = 0;
        foreach (CarbonPeriod::create($validated['start_date'], $validated['end_date']) as $date) {
            if (! $date->isWeekend() && ! in_array($date->toDateString(), $holidays, true)) {
                $workingDays++;
            }
        }

        if ($workingDays <= 0) {
            return back()->withErrors(['start_date' => 'Rentang tanggal tidak mengandung hari kerja aktif.']);
        }

        $year = (int) Carbon::parse($validated['start_date'], $tz)->year;
        $quota = UserLeaveQuota::where('user_id', $user->id)
            ->where('leave_type_id', $validated['leave_type_id'])
            ->where('year', $year)
            ->first();

        if ($quota && ($quota->total_quota - $quota->used_days) < $workingDays) {
            return back()->withErrors(['end_date' => 'Sisa kuota cuti tidak mencukupi (' . $quota->remaining_days . ' hari tersisa).']);
        }

        LeaveRequest::create([
            'user_id' => $user->id,
            'leave_type_id' => $validated['leave_type_id'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'total_days' => $workingDays,
            'reason' => $validated['reason'],
            'status' => 'pending',
        ]);

        AttendanceAuditLog::record($user->id, 'leave.submitted', "Mengajukan cuti {$workingDays} hari kerja");

        return back()->with('success', "Pengajuan cuti ({$workingDays} hari kerja) berhasil dikirim ke HRD/Supervisor.");
    }

    public function manage(Request $request)
    {
        return Inertia::render('Leave/Manage', [
            'requests' => LeaveRequest::with(['user.department', 'user.role', 'leaveType', 'reviewer'])
                ->orderByRaw("CASE WHEN status = 'pending' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->get(),
        ]);
    }

    public function review(Request $request, LeaveRequest $leaveRequest)
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:approved,rejected'],
            'review_note' => ['nullable', 'string', 'max:255'],
        ]);

        if ($leaveRequest->status !== 'pending') {
            return back()->with('error', 'Pengajuan ini sudah diproses sebelumnya.');
        }

        DB::transaction(function () use ($leaveRequest, $validated, $request) {
            $leaveRequest->update([
                'status' => $validated['decision'],
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
                'review_note' => $validated['review_note'] ?? null,
            ]);

            if ($validated['decision'] === 'approved') {
                $year = (int) Carbon::parse($leaveRequest->start_date)->year;
                UserLeaveQuota::where('user_id', $leaveRequest->user_id)
                    ->where('leave_type_id', $leaveRequest->leave_type_id)
                    ->where('year', $year)
                    ->increment('used_days', $leaveRequest->total_days);
            }

            AttendanceAuditLog::record(
                $request->user()->id,
                'leave.' . $validated['decision'],
                ucfirst($validated['decision']) . " cuti #{$leaveRequest->id} milik user #{$leaveRequest->user_id}"
            );
        });

        return back()->with('success', 'Status pengajuan cuti berhasil diperbarui.');
    }
}
