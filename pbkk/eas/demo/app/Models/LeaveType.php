<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeaveType extends Model
{
    protected $fillable = ['name', 'default_quota', 'requires_attachment', 'is_paid'];

    protected function casts(): array
    {
        return [
            'default_quota' => 'integer',
            'requires_attachment' => 'boolean',
            'is_paid' => 'boolean',
        ];
    }
}
