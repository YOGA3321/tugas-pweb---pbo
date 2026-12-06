<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

// Publik & Event Storefront
$routes->get('/', 'Home::index');
$routes->get('events/(:segment)', 'Home::eventDetail/$1');

// Autentikasi (4 Role RBAC)
$routes->get('login', 'AuthController::loginForm');
$routes->post('login', 'AuthController::attemptLogin');
$routes->get('register', 'AuthController::registerForm');
$routes->post('register', 'AuthController::register');
$routes->get('logout', 'AuthController::logout');

// Midtrans Webhook API (verifikasi SHA-512)
$routes->post('payment/midtrans/callback', 'PaymentController::midtransCallback');

// Customer & Authenticated Flows
$routes->group('', ['filter' => 'role:customer,admin,organizer,officer'], static function (RouteCollection $routes) {
    $routes->get('bookings', 'BookingController::index');
    $routes->post('bookings/checkout', 'BookingController::checkout');
    $routes->get('bookings/pay/(:segment)', 'BookingController::pay/$1');
    $routes->post('bookings/simulate-pay/(:segment)', 'BookingController::simulatePay/$1');
    $routes->get('e-tickets/(:segment)', 'BookingController::eTickets/$1');
});

// Portal Manajemen Admin & Event Organizer (shadcn/ui theme)
$routes->group('admin', ['filter' => 'role:admin,organizer'], static function (RouteCollection $routes) {
    $routes->get('dashboard', 'AdminController::dashboard');
    $routes->get('events', 'AdminController::events');
    $routes->post('events', 'AdminController::storeEvent');
    $routes->post('events/(:num)/tickets', 'AdminController::storeTicketCategory/$1');
    $routes->get('bookings', 'AdminController::bookings');
    $routes->post('bookings/(:segment)/verify', 'AdminController::verifyBookingManual/$1');
});

// Manajemen Pengguna & Role (Super Admin only)
$routes->group('admin', ['filter' => 'role:admin'], static function (RouteCollection $routes) {
    $routes->get('users', 'AdminController::users');
    $routes->post('users/(:num)/role', 'AdminController::updateUserRole/$1');
});

// Portal Validasi QR Gate (Ticket Officer, Organizer, Admin)
$routes->group('officer', ['filter' => 'role:officer,organizer,admin'], static function (RouteCollection $routes) {
    $routes->get('checkin', 'OfficerController::checkin');
    $routes->post('checkin/verify', 'OfficerController::verify');
});
