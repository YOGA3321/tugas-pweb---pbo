<?php

namespace App\Services;

use App\Models\ActivityLogModel;
use App\Models\BookingItemModel;
use App\Models\BookingModel;
use App\Models\PaymentLogModel;
use App\Models\PaymentModel;
use Config\Database;
use Config\Midtrans as MidtransConfig;

/**
 * Layanan integrasi Midtrans Snap, verifikasi Signature SHA-512, dan settlement idempoten.
 */
class PaymentService
{
    private MidtransConfig $config;

    public function __construct()
    {
        $this->config = new MidtransConfig();
    }

    /**
     * Siapkan Snap Token dari Midtrans (atau fallback simulator Sandbox saat key placeholder aktif).
     *
     * @return array{mode:string, snap_token:string, client_key:string, snap_js_url:string, error:?string}
     */
    public function prepareSnapToken(array $booking, array $items): array
    {
        $snapJsUrl = $this->config->isProduction
            ? 'https://app.midtrans.com/snap/snap.js'
            : 'https://app.sandbox.midtrans.com/snap/snap.js';

        if (! empty($booking['snap_token'])) {
            return [
                'mode'        => $this->config->isPlaceholderKey() ? 'sandbox_simulator' : 'midtrans_snap',
                'snap_token'  => $booking['snap_token'],
                'client_key'  => $this->config->clientKey,
                'snap_js_url' => $snapJsUrl,
                'error'       => null,
            ];
        }

        if ($this->config->isPlaceholderKey()) {
            $simToken = 'sandbox-sim-' . strtolower($booking['booking_code']);
            if (! empty($booking['payment_id'])) {
                (new PaymentModel())->update($booking['payment_id'], ['snap_token' => $simToken]);
            }

            return [
                'mode'        => 'sandbox_simulator',
                'snap_token'  => $simToken,
                'client_key'  => $this->config->clientKey,
                'snap_js_url' => $snapJsUrl,
                'error'       => null,
            ];
        }

        try {
            \Midtrans\Config::$serverKey    = $this->config->serverKey;
            \Midtrans\Config::$isProduction = $this->config->isProduction;
            \Midtrans\Config::$isSanitized  = true;
            \Midtrans\Config::$is3ds        = true;

            $itemDetails = [];
            foreach ($items as $item) {
                $itemDetails[] = [
                    'id'       => 'TC-' . $item['ticket_category_id'],
                    'price'    => (int) round((float) $item['unit_price']),
                    'quantity' => (int) $item['quantity'],
                    'name'     => substr($item['ticket_name'], 0, 50),
                ];
            }
            if ((float) $booking['admin_fee'] > 0) {
                $itemDetails[] = [
                    'id'       => 'ADMIN-FEE',
                    'price'    => (int) round((float) $booking['admin_fee']),
                    'quantity' => 1,
                    'name'     => 'Biaya Layanan Platform',
                ];
            }

            $params = [
                'transaction_details' => [
                    'order_id'     => $booking['booking_code'],
                    'gross_amount' => (int) round((float) $booking['total_amount']),
                ],
                'item_details'     => $itemDetails,
                'customer_details' => [
                    'first_name' => $booking['customer_name'],
                    'email'      => $booking['customer_email'],
                    'phone'      => $booking['customer_phone'] ?? '081234567890',
                ],
            ];

            $snapToken = \Midtrans\Snap::getSnapToken($params);
            if (! empty($booking['payment_id']) && $snapToken) {
                (new PaymentModel())->update($booking['payment_id'], ['snap_token' => $snapToken]);
            }

            return [
                'mode'        => 'midtrans_snap',
                'snap_token'  => (string) $snapToken,
                'client_key'  => $this->config->clientKey,
                'snap_js_url' => $snapJsUrl,
                'error'       => null,
            ];
        } catch (\Throwable $e) {
            return [
                'mode'        => 'sandbox_simulator',
                'snap_token'  => 'fallback-sim-' . strtolower($booking['booking_code']),
                'client_key'  => $this->config->clientKey,
                'snap_js_url' => $snapJsUrl,
                'error'       => 'Midtrans Sandbox API tidak terhubung (' . $e->getMessage() . '). Mode Sandbox Simulator diaktifkan.',
            ];
        }
    }

    /**
     * Hitung signature resmi Midtrans: SHA512(order_id + status_code + gross_amount + server_key).
     */
    public function computeSignature(string $orderId, string $statusCode, string $grossAmount): string
    {
        return hash('sha512', $orderId . $statusCode . $grossAmount . $this->config->serverKey);
    }

    public function verifySignature(array $payload): bool
    {
        $orderId     = (string) ($payload['order_id'] ?? '');
        $statusCode  = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signature   = (string) ($payload['signature_key'] ?? '');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signature === '') {
            return false;
        }

        return hash_equals($this->computeSignature($orderId, $statusCode, $grossAmount), $signature);
    }

    /**
     * Proses payload webhook Midtrans secara aman, teraudit, dan idempoten.
     *
     * @return array{ok:bool, http_code:int, message:string}
     */
    public function handleWebhookPayload(array $payload): array
    {
        $orderId           = (string) ($payload['order_id'] ?? '');
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $paymentType       = (string) ($payload['payment_type'] ?? 'midtrans_snap');
        $fraudStatus       = (string) ($payload['fraud_status'] ?? 'accept');
        $gatewayEventId    = (string) ($payload['transaction_id'] ?? ('midtrans-' . time()));

        $booking = (new BookingModel())->findWithRelations($orderId);
        $sigOk   = $this->verifySignature($payload);

        (new PaymentLogModel())->insert([
            'payment_id'       => $booking['payment_id'] ?? null,
            'gateway_event_id' => $gatewayEventId,
            'payload'          => json_encode($payload, JSON_UNESCAPED_SLASHES),
            'signature_valid'  => $sigOk ? 1 : 0,
            'processed_at'     => date('Y-m-d H:i:s'),
        ]);

        if (! $sigOk) {
            return ['ok' => false, 'http_code' => 403, 'message' => 'Signature SHA-512 Midtrans tidak valid.'];
        }

        if (! $booking) {
            return ['ok' => false, 'http_code' => 404, 'message' => 'Order ID tidak ditemukan.'];
        }

        $isPaidEvent = $transactionStatus === 'settlement'
            || ($transactionStatus === 'capture' && $fraudStatus === 'accept');

        if ($isPaidEvent) {
            return $this->markBookingPaid($booking, $paymentType);
        }

        if (in_array($transactionStatus, ['expire', 'cancel', 'deny'], true) && $booking['status'] === 'Pending') {
            return $this->markBookingExpiredOrCancelled($booking, $transactionStatus);
        }

        return ['ok' => true, 'http_code' => 200, 'message' => 'Status ' . $transactionStatus . ' dicatat.'];
    }

    /**
     * Jalankan simulasi pembayaran Sandbox melalui pipeline resmi SHA-512 webhook.
     */
    public function simulateSandboxPayment(array $booking, string $channel): array
    {
        $grossAmount = number_format((float) $booking['total_amount'], 2, '.', '');
        $statusCode  = '200';
        $orderId     = $booking['booking_code'];

        $payload = [
            'order_id'           => $orderId,
            'status_code'        => $statusCode,
            'gross_amount'       => $grossAmount,
            'payment_type'       => $channel,
            'transaction_status' => 'settlement',
            'fraud_status'       => 'accept',
            'transaction_id'     => 'sim-' . strtoupper(bin2hex(random_bytes(5))),
            'signature_key'      => $this->computeSignature($orderId, $statusCode, $grossAmount),
        ];

        return $this->handleWebhookPayload($payload);
    }

    /**
     * Tandai booking lunas, konversi reserved -> sold, dan terbitkan E-Ticket.
     */
    public function markBookingPaid(array $booking, string $paymentMethod = 'midtrans_snap', ?int $actorId = null): array
    {
        if ($booking['status'] === 'Paid') {
            return ['ok' => true, 'http_code' => 200, 'message' => 'Pembayaran sudah tercatat lunas sebelumnya (idempotent).'];
        }

        $db = Database::connect();
        $db->transBegin();

        $now = date('Y-m-d H:i:s');

        (new BookingModel())->update($booking['id'], ['status' => 'Paid']);

        if (! empty($booking['payment_id'])) {
            (new PaymentModel())->update($booking['payment_id'], [
                'payment_method' => $paymentMethod,
                'payment_status' => 'Paid',
                'paid_at'        => $now,
            ]);
        }

        $items = (new BookingItemModel())->where('booking_id', $booking['id'])->findAll();
        foreach ($items as $item) {
            $qty = (int) $item['quantity'];
            $db->table('ticket_categories')
                ->set('reserved_qty', 'GREATEST(0, reserved_qty - ' . $qty . ')', false)
                ->set('sold_qty', 'sold_qty + ' . $qty, false)
                ->where('id', $item['ticket_category_id'])
                ->update();
        }

        if ($db->transStatus() === false) {
            $db->transRollback();
            return ['ok' => false, 'http_code' => 500, 'message' => 'Gagal memproses settlement database.'];
        }

        $db->transCommit();

        $issued = (new TicketService())->issueTicketsForBooking(
            (int) $booking['id'],
            (string) $booking['customer_name'],
            (string) $booking['customer_email']
        );

        ActivityLogModel::record(
            $actorId ?? (int) $booking['user_id'],
            'booking.paid',
            'Booking ' . $booking['booking_code'] . ' lunas via ' . $paymentMethod . ', diterbitkan ' . $issued . ' e-ticket'
        );

        return ['ok' => true, 'http_code' => 200, 'message' => 'Pembayaran terverifikasi lunas dan ' . $issued . ' E-Ticket diterbitkan.'];
    }

    private function markBookingExpiredOrCancelled(array $booking, string $gatewayStatus): array
    {
        $db = Database::connect();
        $db->transBegin();

        $newStatus = $gatewayStatus === 'expire' ? 'Expired' : 'Cancelled';
        (new BookingModel())->update($booking['id'], ['status' => $newStatus]);

        if (! empty($booking['payment_id'])) {
            (new PaymentModel())->update($booking['payment_id'], [
                'payment_status' => $gatewayStatus === 'expire' ? 'Expired' : 'Failed',
            ]);
        }

        $items = (new BookingItemModel())->where('booking_id', $booking['id'])->findAll();
        foreach ($items as $item) {
            $qty = (int) $item['quantity'];
            $db->table('ticket_categories')
                ->set('reserved_qty', 'GREATEST(0, reserved_qty - ' . $qty . ')', false)
                ->where('id', $item['ticket_category_id'])
                ->update();
        }

        $db->transCommit();

        return ['ok' => true, 'http_code' => 200, 'message' => 'Booking diperbarui ke status ' . $newStatus . ' dan kuota dilepas.'];
    }
}
