<?php

namespace App\Controllers;

use App\Models\EventCategoryModel;
use App\Models\EventModel;
use App\Models\TicketCategoryModel;

class Home extends BaseController
{
    public function index(): string
    {
        $search     = trim((string) $this->request->getGet('q'));
        $categoryId = $this->request->getGet('category') ? (int) $this->request->getGet('category') : null;

        $eventModel    = new EventModel();
        $categoryModel = new EventCategoryModel();

        return view('frontend/home', [
            'title'            => 'TIKETIN — Jelajahi & Pesan Tiket Event Terbaik',
            'events'           => $eventModel->getCatalog($search ?: null, $categoryId, null, true),
            'categories'       => $categoryModel->orderBy('id', 'ASC')->findAll(),
            'activeSearch'     => $search,
            'activeCategoryId' => $categoryId,
        ]);
    }

    public function eventDetail(string $slug)
    {
        $event = (new EventModel())->findBySlugWithDetails($slug);
        if (! $event || ($event['status'] !== 'Published' && ! in_array(session('role_name'), ['admin', 'organizer'], true))) {
            return redirect()->to('/')->with('error', 'Event tidak ditemukan.');
        }

        $ticketCategories = (new TicketCategoryModel())->getByEvent((int) $event['id']);

        return view('frontend/event_detail', [
            'title'            => $event['event_name'] . ' — TIKETIN',
            'event'            => $event,
            'ticketCategories' => $ticketCategories,
        ]);
    }
}
