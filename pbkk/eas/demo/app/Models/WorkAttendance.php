<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class WorkAttendance extends Model
{
    protected $fillable = [
        'user_id', 'office_location_id', 'date', 'clock_in_at', 'clock_out_at',
        'work_type', 'latitude', 'longitude', 'accuracy_meters', 'distance_meters',
        'location_address', 'checkout_latitude', 'checkout_longitude',
        'checkout_accuracy_meters', 'checkout_distance_meters', 'checkout_address',
        'ip_address', 'user_agent', 'location_label', 'is_location_suspicious',
        'suspicion_reason', 'sampled_at', 'status', 'face_confidence',
        'face_snapshot_path', 'timezone',
    ];

    protected $appends = ['work_duration_minutes', 'work_duration_label', 'missed_clock_out'];

    protected function casts(): array
    {
        return [
            'date' => 'date:Y-m-d',
            'clock_in_at' => 'datetime',
            'clock_out_at' => 'datetime',
            'sampled_at' => 'datetime',
            'latitude' => 'float',
            'longitude' => 'float',
            'accuracy_meters' => 'float',
            'distance_meters' => 'float',
            'checkout_latitude' => 'float',
            'checkout_longitude' => 'float',
            'checkout_accuracy_meters' => 'float',
            'checkout_distance_meters' => 'float',
            'is_location_suspicious' => 'boolean',
            'face_confidence' => 'float',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function officeLocation(): BelongsTo
    {
        return $this->belongsTo(OfficeLocation::class);
    }

    public function activity(): HasOne
    {
        return $this->hasOne(WorkActivity::class);
    }

    public function hasMissedClockOut(?Carbon $atTime = null): bool
    {
        if ($this->status === 'Tidak Presensi Pulang') {
            return true;
        }

        if (! $this->clock_in_at || $this->clock_out_at || $this->status === 'Uji Coba') {
            return false;
        }

        $tz = $this->timezone ?: 'Asia/Jakarta';
        $nowLocal = ($atTime ? $atTime->copy() : Carbon::now($tz))->setTimezone($tz);
        $dateYmd = $this->date instanceof Carbon
            ? $this->date->format('Y-m-d')
            : substr((string) $this->date, 0, 10);
        $dateLocal = Carbon::createFromFormat('Y-m-d', $dateYmd, $tz)->startOfDay();

        // Hari sebelumnya tanpa clock-out otomatis tercatat Tidak Presensi Pulang
        if ($dateLocal->lt($nowLocal->copy()->startOfDay())) {
            return true;
        }

        // Batas presensi pulang reguler harian pukul 19:00 WIB (jam 7 malam)
        $cutoffRaw = (string) config('attendance.clockout_cutoff', '19:00');
        [$hour, $minute] = array_pad(explode(':', $cutoffRaw), 2, '00');
        $cutoffAt = $dateLocal->copy()->setTime((int) $hour, (int) $minute, 0);
        $clockInLocal = Carbon::parse($this->clock_in_at)->setTimezone($tz);

        return $clockInLocal->lt($cutoffAt) && $nowLocal->gte($cutoffAt);
    }

    public function getMissedClockOutAttribute(): bool
    {
        return $this->hasMissedClockOut();
    }

    public function getWorkDurationMinutesAttribute(): int
    {
        if (! $this->clock_in_at || $this->status === 'Uji Coba' || $this->hasMissedClockOut()) {
            return 0;
        }

        $start = Carbon::parse($this->clock_in_at);
        $end = $this->clock_out_at ? Carbon::parse($this->clock_out_at) : Carbon::now();

        return max(0, (int) $start->diffInMinutes($end));
    }

    public function getWorkDurationLabelAttribute(): string
    {
        if (! $this->clock_in_at) {
            return '---';
        }
        if ($this->hasMissedClockOut()) {
            return 'Tidak Presensi Pulang';
        }
        $mins = $this->work_duration_minutes;
        $h = intdiv($mins, 60);
        $m = $mins % 60;
        $suffix = $this->clock_out_at ? '' : ' (Aktif)';

        return ($h > 0 ? "{$h}j {$m}m" : "{$m}m") . $suffix;
    }
}
