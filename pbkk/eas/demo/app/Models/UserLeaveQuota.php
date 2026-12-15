<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserLeaveQuota extends Model
{
    protected $fillable = ['user_id', 'leave_type_id', 'year', 'total_quota', 'used_days'];

    public function leaveType(): BelongsTo
    {
        return $this->belongsTo(LeaveType::class);
    }

    public function getRemainingDaysAttribute(): int
    {
        return max(0, (int) $this->total_quota - (int) $this->used_days);
    }
}
