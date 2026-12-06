<?php

namespace App\Controllers;

use App\Models\BookingItemModel;
use App\Models\BookingModel;
use App\Models\ETicketModel;
use App\Services\BookingService;
use App\Services\PaymentService;
use App\Services\TicketService;

class BookingController extends BaseController
{
    public function index(): string
    {
        $bookings = (new BookingModel())->getBookingsList((int) session('user_id'));

        return view('customer/bookings', [
            'title'    => 'Pesanan & E-Ticket Saya — TIKETIN',
            'bookings' => $bookings,
        ]);
    }

    public function checkout()
    {
        $eventId          = (int) $this->request->getPost('event_id');
        $ticketCategoryId = (int) $this->request->getPost('ticket_category_id');
        $quantity         = (int) $this->request->getPost('quantity');

        $result = (new BookingService())->createBooking(
            (int) session('user_id'),
            $eventId,
            $ticketCategoryId,
            $quantity
        );

        if (! $result['ok']) {
            return redirect()->back()->with('error', $result['message']);
        }

        return redirect()->to('/bookings/pay/' . $result['booking_code'])->with('success', $result['message']);
    }

    public function pay(string $bookingCode)
    {
        $booking = $this->findAuthorizedBooking($bookingCode);
        if (! $booking) {
            return redirect()->to('/bookings')->with('error', 'Pesanan tidak ditemukan atau bukan milik Anda.');
        }

        if ($booking['status'] === 'Paid') {
            return redirect()->to('/e-tickets/' . $bookingCode)->with('success', 'Pesanan sudah lunas! Berikut E-Ticket Anda.');
        }

        $items       = (new BookingItemModel())->getItemsByBooking((int) $booking['id']);
        $snapPayload = (new PaymentService())->prepareSnapToken($booking, $items);

        return view('customer/payment', [
            'title'       => 'Pembayaran Midtrans ' . $bookingCode . ' — TIKETIN',
            'booking'     => $booking,
            'items'       => $items,
            'snapPayload' => $snapPayload,
        ]);
    }

    public function simulatePay(string $bookingCode)
    {
        $booking = $this->findAuthorizedBooking($bookingCode);
        if (! $booking) {
            return redirect()->to('/bookings')->with('error', 'Pesanan tidak ditemukan.');
        }

        $channel = trim((string) $this->request->getPost('channel')) ?: 'midtrans_qris';
        $result  = (new PaymentService())->simulateSandboxPayment($booking, $channel);

        if (! $result['ok']) {
            return redirect()->back()->with('error', $result['message']);
        }

        return redirect()->to('/e-tickets/' . $bookingCode)->with('success', $result['message']);
    }

    public function eTickets(string $bookingCode)
    {
        $booking = $this->findAuthorizedBooking($bookingCode);
        if (! $booking) {
            return redirect()->to('/bookings')->with('error', 'Pesanan tidak ditemukan.');
        }

        if ($booking['status'] !== 'Paid') {
            return redirect()->to('/bookings/pay/' . $bookingCode)->with('error', 'Selesaikan pembayaran terlebih dahulu untuk melihat E-Ticket.');
        }

        $tickets       = (new ETicketModel())->getByBookingCode($bookingCode);
        $ticketService = new TicketService();

        foreach ($tickets as &$ticket) {
            $ticket['qr_svg_uri'] = $ticketService->renderQrSvgUri($ticket['qr_token']);
        }
        unset($ticket);

        return view('customer/etickets', [
            'title'   => 'E-Ticket ' . $bookingCode . ' — TIKETIN',
            'booking' => $booking,
            'tickets' => $tickets,
        ]);
    }

    private function findAuthorizedBooking(string $bookingCode): ?array
    {
        $booking = (new BookingModel())->findWithRelations($bookingCode);
        if (! $booking) {
            return null;
        }

        $role   = (string) session('role_name');
        $userId = (int) session('user_id');

        if ($role === 'admin') {
            return $booking;
        }
        if ($role === 'organizer' && (int) $booking['organizer_id'] === $userId) {
            return $booking;
        }
        if ((int) $booking['user_id'] === $userId) {
            return $booking;
        }

        return null;
    }
}
