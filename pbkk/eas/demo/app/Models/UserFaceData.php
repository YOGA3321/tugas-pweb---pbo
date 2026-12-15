<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserFaceData extends Model
{
    protected $table = 'user_face_data';

    protected $fillable = [
        'user_id', 'driver', 'face_descriptor', 'person_id',
        'persisted_face_id', 'image_path', 'quality_score',
        'status', 'error_message', 'last_scanned_at',
    ];

    protected function casts(): array
    {
        return [
            'quality_score' => 'float',
            'last_scanned_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return float[]|null
     */
    public function getDescriptorVector(): ?array
    {
        if (! $this->face_descriptor) {
            return null;
        }
        $decoded = json_decode($this->face_descriptor, true);

        return is_array($decoded) ? array_map('floatval', $decoded) : null;
    }
}
