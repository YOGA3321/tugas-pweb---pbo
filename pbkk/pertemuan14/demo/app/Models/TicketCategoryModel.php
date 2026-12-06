<?php

namespace App\Models;

use CodeIgniter\Model;

class TicketCategoryModel extends Model
{
    protected $table         = 'ticket_categories';
    protected $primaryKey    = 'id';
    protected $allowedFields = [
        'event_id', 'ticket_name', 'price', 'quota', 'reserved_qty', 'sold_qty',
        'max_per_order', 'sale_start', 'sale_end', 'status',
    ];

    public function getByEvent(int $eventId): array
    {
        return $this->where('event_id', $eventId)->orderBy('price', 'ASC')->findAll();
    }

    public static function availableQty(array $category): int
    {
        return max(0, (int) $category['quota'] - (int) $category['reserved_qty'] - (int) $category['sold_qty']);
    }
}
