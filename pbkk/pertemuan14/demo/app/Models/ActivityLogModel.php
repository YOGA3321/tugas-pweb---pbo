<?php

namespace App\Models;

use CodeIgniter\Model;

class ActivityLogModel extends Model
{
    protected $table         = 'activity_logs';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['user_id', 'activity', 'description', 'ip_address'];

    public static function record(?int $userId, string $activity, string $description, ?string $ip = null): void
    {
        (new self())->insert([
            'user_id'     => $userId,
            'activity'    => $activity,
            'description' => $description,
            'ip_address'  => $ip ?? ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'),
        ]);
    }
}
