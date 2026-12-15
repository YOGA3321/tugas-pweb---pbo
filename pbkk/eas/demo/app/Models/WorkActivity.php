<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkActivity extends Model
{
    protected $fillable = ['work_attendance_id', 'plan_description', 'realisasi_description'];

    public function workAttendance(): BelongsTo
    {
        return $this->belongsTo(WorkAttendance::class);
    }
}
