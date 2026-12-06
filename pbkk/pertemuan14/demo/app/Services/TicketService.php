<?php

namespace App\Services;

use App\Models\ActivityLogModel;
use App\Models\CheckInModel;
use App\Models\ETicketModel;
use App\Models\EventOfficerModel;
use chillerlan\QRCode\Output\QRMarkupSVG;
use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;
use Config\Database;

/**
 * Layanan penerbitan E-Ticket, pembuatan QR Code SVG, dan validasi check-in Gate.
 */
class TicketService
{
    public function renderQrSvgUri(string $qrToken): string
    {
        $options                       = new QROptions();
        $options->outputInterface      = QRMarkupSVG::class;
        $options->outputBase64         = true;
        $options->drawLightModules     = true;
        $options->svgUseFillAttributes = true;

        return (new QRCode($options))->render($qrToken);
    }

    /**
     * Terbitkan e-ticket untuk setiap lembar pada booking yang telah lunas (idempoten).
     */
    public function issueTicketsForBooking(int $bookingId, string $attendeeName, string $attendeeEmail): int
    {
        $db = Database::connect();

        $existingCount = $db->table('e_tickets et')
            ->join('booking_items bi', 'bi.id = et.booking_item_id')
            ->where('bi.booking_id', $bookingId)
            ->countAllResults();

        if ($existingCount > 0) {
            return $existingCount;
        }

        $items        = $db->table('booking_items')->where('booking_id', $bookingId)->get()->getResultArray();
        $eTicketModel = new ETicketModel();
        $issued       = 0;

        foreach ($items as $item) {
            $qty = (int) $item['quantity'];
            for ($i = 1; $i <= $qty; $i++) {
                $rand       = strtoupper(bin2hex(random_bytes(3)));
                $ticketCode = 'ETK-' . date('ymd') . '-' . $rand;
                $qrToken    = 'QR-TIKETIN-' . strtoupper(bin2hex(random_bytes(8)));

                $eTicketModel->insert([
                    'booking_item_id' => $item['id'],
                    'ticket_code'     => $ticketCode,
                    'attendee_name'   => $attendeeName,
                    'attendee_email'  => $attendeeEmail,
                    'qr_token'        => $qrToken,
                    'status'          => 'Valid',
                    'issued_at'       => date('Y-m-d H:i:s'),
                ]);
                $issued++;
            }
        }

        return $issued;
    }

    /**
     * Validasi atomik QR Token atau Kode Tiket saat Gate Check-in.
     *
     * @return array{ok:bool, message:string, ticket?:array}
     */
    public function validateAndCheckIn(string $codeOrToken, int $officerId, string $roleName): array
    {
        $codeOrToken = trim($codeOrToken);
        if ($codeOrToken === '') {
            return ['ok' => false, 'message' => 'Kode tiket atau QR Token wajib diisi.'];
        }

        $eTicketModel = new ETicketModel();
        $ticket       = $eTicketModel->findByTokenOrCode($codeOrToken);

        if (! $ticket) {
            return ['ok' => false, 'message' => 'Tiket tidak ditemukan atau kode QR tidak valid.'];
        }

        if ($roleName === 'officer') {
            $assigned = (new EventOfficerModel())->isAssigned((int) $ticket['event_id'], $officerId);
            if (! $assigned) {
                return ['ok' => false, 'message' => 'Anda tidak ditugaskan sebagai Ticket Officer untuk event ini.', 'ticket' => $ticket];
            }
        } elseif ($roleName === 'organizer' && (int) $ticket['organizer_id'] !== $officerId) {
            return ['ok' => false, 'message' => 'Tiket ini bukan milik event yang Anda kelola.', 'ticket' => $ticket];
        }

        if ($ticket['booking_status'] !== 'Paid') {
            return ['ok' => false, 'message' => 'Pembayaran belum lunas (Status Booking: ' . $ticket['booking_status'] . ').', 'ticket' => $ticket];
        }

        if ($ticket['status'] === 'Used') {
            $lastCheckIn = (new CheckInModel())
                ->where('e_ticket_id', $ticket['id'])
                ->where('status', 'Checked In')
                ->orderBy('id', 'DESC')
                ->first();
            $time = $lastCheckIn['checkin_time'] ?? '-';

            return ['ok' => false, 'message' => 'Tiket sudah digunakan (Used) pada ' . $time . '. Check-in ganda ditolak.', 'ticket' => $ticket];
        }

        if ($ticket['status'] !== 'Valid') {
            return ['ok' => false, 'message' => 'Status tiket tidak aktif (' . $ticket['status'] . ').', 'ticket' => $ticket];
        }

        $db = Database::connect();
        $db->transBegin();

        $eTicketModel->update($ticket['id'], ['status' => 'Used']);
        (new CheckInModel())->insert([
            'e_ticket_id'  => $ticket['id'],
            'officer_id'   => $officerId,
            'checkin_time' => date('Y-m-d H:i:s'),
            'status'       => 'Checked In',
        ]);

        if ($db->transStatus() === false) {
            $db->transRollback();
            return ['ok' => false, 'message' => 'Gagal menyimpan check-in ke database.'];
        }

        $db->transCommit();
        $ticket['status'] = 'Used';

        ActivityLogModel::record(
            $officerId,
            'ticket.checkin',
            'Check-in tiket ' . $ticket['ticket_code'] . ' (' . $ticket['event_name'] . ') berhasil'
        );

        return ['ok' => true, 'message' => 'Check-in berhasil! Akses masuk disetujui untuk ' . $ticket['attendee_name'] . '.', 'ticket' => $ticket];
    }
}
