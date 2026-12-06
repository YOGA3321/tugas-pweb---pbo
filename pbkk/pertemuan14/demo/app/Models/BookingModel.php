<?php

namespace App\Models;

use CodeIgniter\Model;

class BookingModel extends Model
{
    protected $table         = 'bookings';
    protected $primaryKey    = 'id';
    protected $allowedFields = [
        'booking_code', 'user_id', 'event_id', 'booking_date',
        'subtotal', 'admin_fee', 'discount', 'total_amount', 'status', 'expired_at',
    ];

    public function findWithRelations(string $bookingCode): ?array
    {
        return $this->db->table('bookings b')
            ->select('b.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
                      e.event_name, e.slug AS event_slug, e.event_date, e.start_time, e.venue, e.city, e.organizer_id,
                      p.id AS payment_id, p.payment_reference, p.payment_method, p.snap_token, p.payment_status, p.paid_at')
            ->join('users u', 'u.id = b.user_id')
            ->join('events e', 'e.id = b.event_id')
            ->join('payments p', 'p.booking_id = b.id', 'left')
            ->where('b.booking_code', $bookingCode)
            ->get()
            ->getRowArray();
    }

    public function getBookingsList(?int $userId = null, ?int $organizerId = null): array
    {
        $builder = $this->db->table('bookings b')
            ->select('b.*, u.name AS customer_name, u.email AS customer_email,
                      e.event_name, e.slug AS event_slug, e.event_date,
                      p.payment_reference, p.payment_method, p.payment_status, p.paid_at,
                      COALESCE(SUM(bi.quantity), 0) AS total_tickets')
            ->join('users u', 'u.id = b.user_id')
            ->join('events e', 'e.id = b.event_id')
            ->join('payments p', 'p.booking_id = b.id', 'left')
            ->join('booking_items bi', 'bi.booking_id = b.id', 'left')
            ->groupBy('b.id');

        if ($userId !== null) {
            $builder->where('b.user_id', $userId);
        }
        if ($organizerId !== null) {
            $builder->where('e.organizer_id', $organizerId);
        }

        return $builder->orderBy('b.id', 'DESC')->get()->getResultArray();
    }
}
