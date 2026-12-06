<?php

namespace App\Models;

use CodeIgniter\Model;

class ETicketModel extends Model
{
    protected $table         = 'e_tickets';
    protected $primaryKey    = 'id';
    protected $allowedFields = ['booking_item_id', 'ticket_code', 'attendee_name', 'attendee_email', 'qr_token', 'status', 'issued_at'];

    public function getByBookingCode(string $bookingCode): array
    {
        return $this->db->table('e_tickets et')
            ->select('et.*, tc.ticket_name, tc.price, bi.booking_id,
                      b.booking_code, b.status AS booking_status,
                      e.event_name, e.event_date, e.start_time, e.end_time, e.venue, e.city,
                      ci.checkin_time')
            ->join('booking_items bi', 'bi.id = et.booking_item_id')
            ->join('bookings b', 'b.id = bi.booking_id')
            ->join('ticket_categories tc', 'tc.id = bi.ticket_category_id')
            ->join('events e', 'e.id = b.event_id')
            ->join('check_ins ci', "ci.e_ticket_id = et.id AND ci.status = 'Checked In'", 'left')
            ->where('b.booking_code', $bookingCode)
            ->orderBy('et.id', 'ASC')
            ->get()
            ->getResultArray();
    }

    public function findByTokenOrCode(string $codeOrToken): ?array
    {
        return $this->db->table('e_tickets et')
            ->select('et.*, tc.ticket_name, bi.booking_id,
                      b.booking_code, b.status AS booking_status,
                      e.id AS event_id, e.event_name, e.event_date, e.venue, e.organizer_id')
            ->join('booking_items bi', 'bi.id = et.booking_item_id')
            ->join('bookings b', 'b.id = bi.booking_id')
            ->join('ticket_categories tc', 'tc.id = bi.ticket_category_id')
            ->join('events e', 'e.id = b.event_id')
            ->groupStart()
                ->where('et.qr_token', $codeOrToken)
                ->orWhere('et.ticket_code', $codeOrToken)
            ->groupEnd()
            ->get()
            ->getRowArray();
    }
}
