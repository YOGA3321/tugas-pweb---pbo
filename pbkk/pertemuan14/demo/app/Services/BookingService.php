<?php

namespace App\Services;

use App\Models\ActivityLogModel;
use App\Models\BookingItemModel;
use App\Models\BookingModel;
use App\Models\PaymentModel;
use App\Models\TicketCategoryModel;
use Config\Database;
use Config\Midtrans as MidtransConfig;

/**
 * Layanan pemesanan tiket & reservasi kuota secara atomik.
 */
class BookingService
{
    /**
     * @return array{ok:bool, message:string, booking_code?:string}
     */
    public function createBooking(int $userId, int $eventId, int $ticketCategoryId, int $quantity): array
    {
        if ($quantity < 1) {
            return ['ok' => false, 'message' => 'Jumlah tiket minimal 1.'];
        }

        $db = Database::connect();
        $db->transBegin();

        $event = $db->table('events')
            ->where('id', $eventId)
            ->where('status', 'Published')
            ->get()
            ->getRowArray();

        if (! $event) {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Event tidak tersedia untuk pemesanan.'];
        }

        $category = $db->table('ticket_categories')
            ->where('id', $ticketCategoryId)
            ->where('event_id', $eventId)
            ->get()
            ->getRowArray();

        if (! $category || $category['status'] !== 'Active') {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Kategori tiket tidak aktif atau tidak ditemukan.'];
        }

        $available = TicketCategoryModel::availableQty($category);
        if ($quantity > $available) {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Stok tiket tersisa ' . $available . ' lembar.'];
        }

        if ($quantity > (int) $category['max_per_order']) {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Maksimal pembelian per transaksi adalah ' . $category['max_per_order'] . ' tiket.'];
        }

        // Reservasi kuota secara atomik
        $db->table('ticket_categories')
            ->set('reserved_qty', 'reserved_qty + ' . $quantity, false)
            ->where('id', $ticketCategoryId)
            ->update();

        $unitPrice   = (float) $category['price'];
        $subtotal    = $unitPrice * $quantity;
        $adminFee    = (new MidtransConfig())->adminFee;
        $discount    = 0.0;
        $totalAmount = $subtotal + $adminFee - $discount;

        $bookingCode = 'TKT-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $now         = date('Y-m-d H:i:s');
        $expiredAt   = date('Y-m-d H:i:s', strtotime('+15 minutes'));

        $bookingModel = new BookingModel();
        $bookingId    = $bookingModel->insert([
            'booking_code' => $bookingCode,
            'user_id'      => $userId,
            'event_id'     => $eventId,
            'booking_date' => $now,
            'subtotal'     => $subtotal,
            'admin_fee'    => $adminFee,
            'discount'     => $discount,
            'total_amount' => $totalAmount,
            'status'       => 'Pending',
            'expired_at'   => $expiredAt,
        ]);

        (new BookingItemModel())->insert([
            'booking_id'         => $bookingId,
            'ticket_category_id' => $ticketCategoryId,
            'quantity'           => $quantity,
            'unit_price'         => $unitPrice,
            'subtotal'           => $subtotal,
        ]);

        (new PaymentModel())->insert([
            'booking_id'        => $bookingId,
            'payment_reference' => 'MID-' . $bookingCode,
            'payment_method'    => 'midtrans_snap',
            'amount'            => $totalAmount,
            'payment_status'    => 'Pending',
        ]);

        if ($db->transStatus() === false) {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Terjadi kesalahan saat menyimpan pesanan.'];
        }

        $db->transCommit();

        ActivityLogModel::record(
            $userId,
            'booking.created',
            'Membuat pesanan ' . $bookingCode . ' (' . $quantity . 'x ' . $category['ticket_name'] . ')'
        );

        return ['ok' => true, 'message' => 'Pesanan berhasil dibuat! Silakan selesaikan pembayaran dalam 15 menit.', 'booking_code' => $bookingCode];
    }
}
