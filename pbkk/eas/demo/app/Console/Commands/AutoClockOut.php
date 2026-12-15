<?php

namespace App\Console\Commands;

use App\Models\OvertimeRequest;
use App\Models\WorkAttendance;
use Illuminate\Console\Command;

class AutoClockOut extends Command
{
    protected $signature = 'app:auto-clock-out';

    protected $description = 'Tandai presensi reguler & lembur yang melewati batas presensi pulang (19:00 WIB / hari berakhir) sebagai Tidak Presensi Pulang';

    public function handle(): int
    {
        $closed = 0;

        $openRegular = WorkAttendance::whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->where('status', '!=', 'Tidak Presensi Pulang')
            ->get();

        foreach ($openRegular as $attendance) {
            if ($attendance->hasMissedClockOut()) {
                $attendance->update(['status' => 'Tidak Presensi Pulang']);
                $closed++;
            }
        }

        $openOvertime = OvertimeRequest::whereNotNull('clock_in_at')
            ->whereNull('clock_out_at')
            ->where('status', 'approved')
            ->get();

        foreach ($openOvertime as $overtime) {
            if ($overtime->hasMissedClockOut()) {
                $overtime->update([
                    'status' => 'missed_checkout',
                    'overtime_minutes' => 0,
                ]);
                $closed++;
            }
        }

        $this->info("Auto cutoff selesai: {$closed} sesi ditandai Tidak Presensi Pulang.");

        return self::SUCCESS;
    }
}
