<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OvertimeRequest extends Model
{
    protected $fillable = [
        'user_id', 'overtime_date', 'planned_start_time', 'planned_end_time',
        'max_duration_minutes', 'reason', 'source', 'status',
        'reviewed_by', 'reviewed_at', 'review_note',
        'office_location_id', 'clock_in_at', 'clock_out_at',
        'latitude', 'longitude', 'accuracy_meters', 'distance_meters', 'location_address',
        'checkout_latitude', 'checkout_longitude', 'checkout_accuracy_meters',
        'checkout_distance_meters', 'checkout_address',
        'ip_address', 'location_label', 'is_location_suspicious', 'suspicion_reason',
        'face_confidence', 'face_snapshot_path', 'realisasi_description',
        'overtime_minutes', 'timezone',
    ];

    protected $appends = ['duration_minutes', 'duration_label', 'missed_clock_out'];

    protected function casts(): array
    {
        return [
            'overtime_date' => 'date:Y-m-d',
            'reviewed_at' => 'datetime',
            'clock_in_at' => 'datetime',
            'clock_out_at' => 'datetime',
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

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function officeLocation(): BelongsTo
    {
        return $this->belongsTo(OfficeLocation::class);
    }

    public function hasMissedClockOut(?Carbon $atTime = null): bool
    {
        if ($this->status === 'missed_checkout') {
            return true;
        }

        if (! $this->clock_in_at || $this->clock_out_at) {
            return false;
        }

        $tz = $this->timezone ?: 'Asia/Jakarta';
        $nowLocal = ($atTime ? $atTime->copy() : Carbon::now($tz))->setTimezone($tz);
        $dateYmd = $this->overtime_date instanceof Carbon
            ? $this->overtime_date->format('Y-m-d')
            : substr((string) $this->overtime_date, 0, 10);
        $cutoffNextMorning = Carbon::createFromFormat('Y-m-d', $dateYmd, $tz)->addDay()->setTime(7, 0, 0);

        return $nowLocal->gte($cutoffNextMorning);
    }

    public function getMissedClockOutAttribute(): bool
    {
        return $this->hasMissedClockOut();
    }

    public function getDurationMinutesAttribute(): int
    {
        if ($this->hasMissedClockOut() || ! $this->clock_in_at) {
            return 0;
        }

        if ($this->clock_out_at) {
            return (int) $this->overtime_minutes;
        }

        $elapsed = (int) Carbon::parse($this->clock_in_at)->diffInMinutes(now());

        return min($this->max_duration_minutes ?: 480, max(0, $elapsed));
    }

    public function getDurationLabelAttribute(): string
    {
        if ($this->status === 'pending') {
            return 'Menunggu ACC HRD';
        }
        if ($this->status === 'rejected') {
            return 'Ditolak';
        }
        if ($this->hasMissedClockOut()) {
            return 'Tidak Presensi Pulang';
        }
        if (! $this->clock_in_at) {
            return 'Disetujui (Siap Lembur)';
        }

        $mins = $this->duration_minutes;
        $h = intdiv($mins, 60);
        $m = $mins % 60;
        $suffix = $this->clock_out_at ? '' : ' (Lembur Aktif)';

        return ($h > 0 ? "{$h}j {$m}m" : "{$m}m") . $suffix;
    }
}
