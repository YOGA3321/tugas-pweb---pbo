<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class WorkSchedule extends Model
{
    protected $fillable = [
        'name', 'start_time', 'end_time', 'work_days',
        'late_tolerance_minutes', 'early_access_minutes', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'work_days' => 'array',
            'late_tolerance_minutes' => 'integer',
            'early_access_minutes' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function isWorkDay(?Carbon $date = null, string $timezone = 'Asia/Jakarta'): bool
    {
        $target = ($date ? $date->copy() : Carbon::now($timezone));
        $dayOfWeek = $target->dayOfWeekIso; // 1 = Mon .. 7 = Sun
        $workDays = $this->work_days ?? [1, 2, 3, 4, 5];

        return in_array($dayOfWeek, array_map('intval', $workDays), true);
    }
}
