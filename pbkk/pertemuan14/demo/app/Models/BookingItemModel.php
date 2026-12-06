<?php

namespace App\Models;

use CodeIgniter\Model;

class BookingItemModel extends Model
{
    protected $table         = 'booking_items';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['booking_id', 'ticket_category_id', 'quantity', 'unit_price', 'subtotal'];

    public function getItemsByBooking(int $bookingId): array
    {
        return $this->db->table('booking_items bi')
            ->select('bi.*, tc.ticket_name')
            ->join('ticket_categories tc', 'tc.id = bi.ticket_category_id')
            ->where('bi.booking_id', $bookingId)
            ->get()
            ->getResultArray();
    }
}
