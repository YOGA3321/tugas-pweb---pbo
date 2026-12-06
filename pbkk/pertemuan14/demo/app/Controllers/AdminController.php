<?php

namespace App\Controllers;

use App\Models\ActivityLogModel;
use App\Models\BookingModel;
use App\Models\EventCategoryModel;
use App\Models\EventModel;
use App\Models\EventOfficerModel;
use App\Models\RoleModel;
use App\Models\TicketCategoryModel;
use App\Models\UserModel;
use App\Services\PaymentService;
use Config\Database;

class AdminController extends BaseController
{
    public function dashboard(): string
    {
        $role        = (string) session('role_name');
        $organizerId = $role === 'organizer' ? (int) session('user_id') : null;
        $db          = Database::connect();

        // Hitung metrik pendapatan & pesanan lunas
        $bookingStat = $db->table('bookings b')
            ->select('COUNT(*) AS total_bookings,
                      SUM(CASE WHEN b.status = "Paid" THEN 1 ELSE 0 END) AS paid_bookings,
                      COALESCE(SUM(CASE WHEN b.status = "Paid" THEN b.total_amount ELSE 0 END), 0) AS revenue')
            ->join('events e', 'e.id = b.event_id');
        if ($organizerId !== null) {
            $bookingStat->where('e.organizer_id', $organizerId);
        }
        $stats = $bookingStat->get()->getRowArray();

        // Hitung total tiket terjual & check-in
        $ticketStat = $db->table('ticket_categories tc')
            ->select('COALESCE(SUM(tc.sold_qty), 0) AS sold_qty,
                      COALESCE(SUM(tc.quota - tc.reserved_qty - tc.sold_qty), 0) AS remaining_qty')
            ->join('events e', 'e.id = tc.event_id');
        if ($organizerId !== null) {
            $ticketStat->where('e.organizer_id', $organizerId);
        }
        $tStats = $ticketStat->get()->getRowArray();

        $checkinQuery = $db->table('check_ins ci')
            ->join('e_tickets et', 'et.id = ci.e_ticket_id')
            ->join('booking_items bi', 'bi.id = et.booking_item_id')
            ->join('bookings b', 'b.id = bi.booking_id')
            ->join('events e', 'e.id = b.event_id')
            ->where('ci.status', 'Checked In');
        if ($organizerId !== null) {
            $checkinQuery->where('e.organizer_id', $organizerId);
        }
        $checkedInCount = $checkinQuery->countAllResults();

        $events         = (new EventModel())->getCatalog(null, null, $organizerId, false);
        $recentBookings = array_slice((new BookingModel())->getBookingsList(null, $organizerId), 0, 8);
        $recentLogs     = (new ActivityLogModel())->orderBy('id', 'DESC')->limit(6)->findAll();

        return view('admin/dashboard', [
            'title'          => 'Overview & Sales — TIKETIN Console',
            'activeMenu'     => 'dashboard',
            'stats'          => $stats,
            'ticketStats'    => $tStats,
            'checkedInCount' => $checkedInCount,
            'events'         => $events,
            'recentBookings' => $recentBookings,
            'recentLogs'     => $recentLogs,
        ]);
    }

    public function events(): string
    {
        $role        = (string) session('role_name');
        $organizerId = $role === 'organizer' ? (int) session('user_id') : null;

        $events     = (new EventModel())->getCatalog(null, null, $organizerId, false);
        $categories = (new EventCategoryModel())->orderBy('id', 'ASC')->findAll();
        $tcModel    = new TicketCategoryModel();

        foreach ($events as &$ev) {
            $ev['ticket_categories'] = $tcModel->getByEvent((int) $ev['id']);
        }
        unset($ev);

        return view('admin/events', [
            'title'      => 'Event & Ticket Catalog — TIKETIN Console',
            'activeMenu' => 'events',
            'events'     => $events,
            'categories' => $categories,
        ]);
    }

    public function storeEvent()
    {
        $eventName = trim((string) $this->request->getPost('event_name'));
        if ($eventName === '') {
            return redirect()->back()->with('error', 'Nama event wajib diisi.');
        }

        $slug = strtolower(trim((string) preg_replace('/[^a-zA-Z0-9]+/', '-', $eventName), '-'))
            . '-' . substr(bin2hex(random_bytes(2)), 0, 4);

        $eventModel = new EventModel();
        $eventId    = $eventModel->insert([
            'organizer_id' => (int) session('user_id'),
            'category_id'  => (int) $this->request->getPost('category_id'),
            'event_name'   => $eventName,
            'slug'         => $slug,
            'description'  => trim((string) $this->request->getPost('description')),
            'poster'       => 'custom',
            'event_date'   => (string) $this->request->getPost('event_date'),
            'start_time'   => (string) $this->request->getPost('start_time') . ':00',
            'end_time'     => (string) $this->request->getPost('end_time') . ':00',
            'venue'        => trim((string) $this->request->getPost('venue')),
            'address'      => trim((string) $this->request->getPost('address')),
            'city'         => trim((string) $this->request->getPost('city')) ?: 'Surabaya',
            'status'       => 'Published',
        ]);

        // Otomatis tugaskan semua Ticket Officer aktif ke event baru agar bisa langsung test check-in
        $officers = (new UserModel())->select('users.id')
            ->join('roles', 'roles.id = users.role_id')
            ->where('roles.role_name', 'officer')
            ->findAll();
        $eoModel = new EventOfficerModel();
        foreach ($officers as $off) {
            $eoModel->insert(['event_id' => $eventId, 'officer_id' => $off['id']]);
        }

        ActivityLogModel::record((int) session('user_id'), 'event.created', 'Membuat event baru: ' . $eventName);

        return redirect()->to('/admin/events')->with('success', 'Event "' . $eventName . '" berhasil dipublikasikan.');
    }

    public function storeTicketCategory(int $eventId)
    {
        $event = (new EventModel())->find($eventId);
        if (! $event) {
            return redirect()->back()->with('error', 'Event tidak ditemukan.');
        }

        if (session('role_name') === 'organizer' && (int) $event['organizer_id'] !== (int) session('user_id')) {
            return redirect()->back()->with('error', 'Anda tidak berwenang menambah tiket pada event ini.');
        }

        (new TicketCategoryModel())->insert([
            'event_id'      => $eventId,
            'ticket_name'   => trim((string) $this->request->getPost('ticket_name')),
            'price'         => (float) $this->request->getPost('price'),
            'quota'         => (int) $this->request->getPost('quota'),
            'reserved_qty'  => 0,
            'sold_qty'      => 0,
            'max_per_order' => max(1, (int) $this->request->getPost('max_per_order')),
            'status'        => 'Active',
        ]);

        ActivityLogModel::record((int) session('user_id'), 'ticket_category.created', 'Menambah kategori tiket pada event #' . $eventId);

        return redirect()->to('/admin/events')->with('success', 'Kategori tiket berhasil ditambahkan.');
    }

    public function bookings(): string
    {
        $role        = (string) session('role_name');
        $organizerId = $role === 'organizer' ? (int) session('user_id') : null;

        $bookings = (new BookingModel())->getBookingsList(null, $organizerId);

        return view('admin/bookings', [
            'title'      => 'Transactions & Midtrans Verification — TIKETIN Console',
            'activeMenu' => 'bookings',
            'bookings'   => $bookings,
        ]);
    }

    public function verifyBookingManual(string $bookingCode)
    {
        $booking = (new BookingModel())->findWithRelations($bookingCode);
        if (! $booking) {
            return redirect()->back()->with('error', 'Pesanan tidak ditemukan.');
        }

        if (session('role_name') === 'organizer' && (int) $booking['organizer_id'] !== (int) session('user_id')) {
            return redirect()->back()->with('error', 'Akses ditolak untuk pesanan event lain.');
        }

        $result = (new PaymentService())->markBookingPaid($booking, 'admin_verified', (int) session('user_id'));

        return redirect()->to('/admin/bookings')->with($result['ok'] ? 'success' : 'error', $result['message']);
    }

    public function users(): string
    {
        $users = (new UserModel())->getAllWithRole();
        $roles = (new RoleModel())->orderBy('id', 'ASC')->findAll();

        return view('admin/users', [
            'title'      => 'User & Role Management — TIKETIN Console',
            'activeMenu' => 'users',
            'users'      => $users,
            'roles'      => $roles,
        ]);
    }

    public function updateUserRole(int $userId)
    {
        $roleId = (int) $this->request->getPost('role_id');
        $status = (string) $this->request->getPost('status');

        if (! in_array($status, ['Active', 'Inactive', 'Suspended'], true)) {
            $status = 'Active';
        }

        (new UserModel())->update($userId, [
            'role_id' => $roleId,
            'status'  => $status,
        ]);

        ActivityLogModel::record((int) session('user_id'), 'user.role_updated', 'Memperbarui role/status user #' . $userId);

        return redirect()->to('/admin/users')->with('success', 'Peran dan status pengguna berhasil diperbarui.');
    }
}
