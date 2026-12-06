<?php

namespace App\Models;

use CodeIgniter\Model;

class CheckInModel extends Model
{
    protected $table         = 'check_ins';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['e_ticket_id', 'officer_id', 'checkin_time', 'status'];

    public function getRecentCheckIns(int $limit = 25): array
    {
        return $this->db->table('check_ins ci')
            ->select('ci.*, et.ticket_code, et.attendee_name, et.status AS ticket_status,
                      tc.ticket_name, e.event_name, u.name AS officer_name')
            ->join('e_tickets et', 'et.id = ci.e_ticket_id')
            ->join('booking_items bi', 'bi.id = et.booking_item_id')
            ->join('bookings b', 'b.id = bi.booking_id')
            ->join('ticket_categories tc', 'tc.id = bi.ticket_category_id')
            ->join('events e', 'e.id = b.event_id')
            ->join('users u', 'u.id = ci.officer_id')
            ->orderBy('ci.id', 'DESC')
            ->limit($limit)
            ->get()
            ->getResultArray();
    }
}
