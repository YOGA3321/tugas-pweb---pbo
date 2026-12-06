<?php

namespace App\Models;

use CodeIgniter\Model;

class EventModel extends Model
{
    protected $table         = 'events';
    protected $primaryKey    = 'id';
    protected $allowedFields = [
        'organizer_id', 'category_id', 'event_name', 'slug', 'description',
        'poster', 'event_date', 'start_time', 'end_time', 'venue', 'address', 'city', 'status',
    ];
    protected $useTimestamps = true;

    /**
     * Ambil daftar event beserta kategori, organizer, harga termurah, dan total sisa kuota.
     */
    public function getCatalog(?string $search = null, ?int $categoryId = null, ?int $organizerId = null, bool $publishedOnly = true): array
    {
        $builder = $this->db->table('events e')
            ->select('e.*, ec.category_name, u.name AS organizer_name,
                      COALESCE(MIN(tc.price), 0) AS min_price,
                      COALESCE(SUM(tc.quota - tc.reserved_qty - tc.sold_qty), 0) AS available_tickets,
                      COALESCE(SUM(tc.sold_qty), 0) AS total_sold')
            ->join('event_categories ec', 'ec.id = e.category_id')
            ->join('users u', 'u.id = e.organizer_id')
            ->join('ticket_categories tc', 'tc.event_id = e.id', 'left')
            ->groupBy('e.id');

        if ($publishedOnly) {
            $builder->where('e.status', 'Published');
        }
        if ($organizerId !== null) {
            $builder->where('e.organizer_id', $organizerId);
        }
        if ($categoryId) {
            $builder->where('e.category_id', $categoryId);
        }
        if ($search) {
            $builder->groupStart()
                ->like('e.event_name', $search)
                ->orLike('e.venue', $search)
                ->orLike('e.city', $search)
                ->groupEnd();
        }

        return $builder->orderBy('e.event_date', 'ASC')->get()->getResultArray();
    }

    public function findBySlugWithDetails(string $slug): ?array
    {
        return $this->db->table('events e')
            ->select('e.*, ec.category_name, u.name AS organizer_name')
            ->join('event_categories ec', 'ec.id = e.category_id')
            ->join('users u', 'u.id = e.organizer_id')
            ->where('e.slug', $slug)
            ->get()
            ->getRowArray();
    }
}
