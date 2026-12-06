<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table         = 'users';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['role_id', 'name', 'email', 'password', 'phone', 'status'];
    protected $useTimestamps = true;

    public function findByEmailWithRole(string $email): ?array
    {
        return $this->select('users.*, roles.role_name')
            ->join('roles', 'roles.id = users.role_id')
            ->where('users.email', $email)
            ->first();
    }

    public function getAllWithRole(): array
    {
        return $this->select('users.id, users.role_id, users.name, users.email, users.phone, users.status, users.created_at, roles.role_name')
            ->join('roles', 'roles.id = users.role_id')
            ->orderBy('users.id', 'ASC')
            ->findAll();
    }
}
