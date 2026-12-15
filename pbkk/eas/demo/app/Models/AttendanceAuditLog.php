<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AttendanceAuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = ['actor_id', 'action', 'description', 'meta', 'ip_address', 'created_at'];

    protected function casts(): array
    {
        return [
            'meta' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public static function record(?int $actorId, string $action, string $description, array $meta = []): void
    {
        self::create([
            'actor_id' => $actorId,
            'action' => $action,
            'description' => $description,
            'meta' => $meta,
            'ip_address' => request()->ip(),
            'created_at' => now(),
        ]);
    }
}
