-- ====================================================================
-- TIKETIN — Online Ticket Booking & Management System
-- Database Schema (13 Tabel Relasional) & Seed Data
-- Target: Native Ubuntu MariaDB 11.x (127.0.0.1:3305)
-- ====================================================================

CREATE DATABASE IF NOT EXISTS db_tiketin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_tiketin;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS event_officers;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS payment_logs;
DROP TABLE IF EXISTS check_ins;
DROP TABLE IF EXISTS e_tickets;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS booking_items;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS ticket_categories;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS event_categories;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. roles
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. users
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_id INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NULL,
    status ENUM('Active', 'Inactive', 'Suspended') NOT NULL DEFAULT 'Active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. event_categories
CREATE TABLE event_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. events
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organizer_id INT NOT NULL,
    category_id INT NOT NULL,
    event_name VARCHAR(180) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    poster VARCHAR(255) NULL,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    venue VARCHAR(180) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL DEFAULT 'Surabaya',
    status ENUM('Draft', 'Published', 'Closed') NOT NULL DEFAULT 'Published',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_events_category FOREIGN KEY (category_id) REFERENCES event_categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. ticket_categories
CREATE TABLE ticket_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    ticket_name VARCHAR(100) NOT NULL,
    price DECIMAL(12,2) NOT NULL,
    quota INT NOT NULL,
    reserved_qty INT NOT NULL DEFAULT 0,
    sold_qty INT NOT NULL DEFAULT 0,
    max_per_order INT NOT NULL DEFAULT 5,
    sale_start DATETIME NULL,
    sale_end DATETIME NULL,
    status ENUM('Active', 'Paused', 'Sold Out') NOT NULL DEFAULT 'Active',
    CONSTRAINT fk_tc_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. bookings
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(50) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    event_id INT NOT NULL,
    booking_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(12,2) NOT NULL,
    admin_fee DECIMAL(12,2) NOT NULL DEFAULT 5000.00,
    discount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL,
    status ENUM('Pending', 'Paid', 'Expired', 'Cancelled', 'Refunded') NOT NULL DEFAULT 'Pending',
    expired_at DATETIME NOT NULL,
    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. booking_items
CREATE TABLE booking_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    ticket_category_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    CONSTRAINT fk_bi_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_bi_tc FOREIGN KEY (ticket_category_id) REFERENCES ticket_categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. payments
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    payment_reference VARCHAR(120) NOT NULL UNIQUE,
    payment_method VARCHAR(80) NOT NULL DEFAULT 'midtrans_snap',
    snap_token VARCHAR(255) NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_status ENUM('Pending', 'Paid', 'Failed', 'Expired', 'Refunded') NOT NULL DEFAULT 'Pending',
    paid_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. e_tickets
CREATE TABLE e_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_item_id INT NOT NULL,
    ticket_code VARCHAR(60) NOT NULL UNIQUE,
    attendee_name VARCHAR(120) NOT NULL,
    attendee_email VARCHAR(150) NOT NULL,
    qr_token VARCHAR(128) NOT NULL UNIQUE,
    status ENUM('Valid', 'Used', 'Cancelled') NOT NULL DEFAULT 'Valid',
    issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_et_bi FOREIGN KEY (booking_item_id) REFERENCES booking_items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. check_ins
CREATE TABLE check_ins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    e_ticket_id INT NOT NULL,
    officer_id INT NOT NULL,
    checkin_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Checked In', 'Rejected') NOT NULL DEFAULT 'Checked In',
    CONSTRAINT fk_ci_et FOREIGN KEY (e_ticket_id) REFERENCES e_tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_ci_officer FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. payment_logs
CREATE TABLE payment_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    payment_id INT NULL,
    gateway_event_id VARCHAR(120) NULL,
    payload LONGTEXT NOT NULL,
    signature_valid TINYINT(1) NOT NULL DEFAULT 0,
    processed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pl_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. activity_logs
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    activity VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    ip_address VARCHAR(45) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_al_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. event_officers
CREATE TABLE event_officers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    officer_id INT NOT NULL,
    assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_event_officer (event_id, officer_id),
    CONSTRAINT fk_eo_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    CONSTRAINT fk_eo_officer FOREIGN KEY (officer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ====================================================================
-- SEED DATA
-- Password semua akun demo: tiketin123
-- ====================================================================

INSERT INTO roles (id, role_name, description) VALUES
(1, 'admin', 'Super Admin — Kontrol penuh seluruh platform TIKETIN'),
(2, 'organizer', 'Event Organizer — Pengelola event, tiket, dan laporan penjualan'),
(3, 'officer', 'Ticket Officer — Petugas validasi QR Code & check-in di lokasi'),
(4, 'customer', 'Customer — Pembeli tiket dan pemilik E-Ticket');

INSERT INTO users (id, role_id, name, email, password, phone, status) VALUES
(1, 1, 'Ageng Prayogo (Admin)', 'admin@tiketin.test', '$2y$12$l1VZOa/Unvw8/NF/uHn7VuglFdOETlYLYbmZHWG2rfdjT1TCikPkC', '081234560001', 'Active'),
(2, 2, 'Nusantara Live Organizer', 'organizer@tiketin.test', '$2y$12$l1VZOa/Unvw8/NF/uHn7VuglFdOETlYLYbmZHWG2rfdjT1TCikPkC', '081234560002', 'Active'),
(3, 3, 'Bima Gate Officer', 'officer@tiketin.test', '$2y$12$l1VZOa/Unvw8/NF/uHn7VuglFdOETlYLYbmZHWG2rfdjT1TCikPkC', '081234560003', 'Active'),
(4, 4, 'Rina Kusuma', 'customer@tiketin.test', '$2y$12$l1VZOa/Unvw8/NF/uHn7VuglFdOETlYLYbmZHWG2rfdjT1TCikPkC', '081234560004', 'Active');

INSERT INTO event_categories (id, category_name, description) VALUES
(1, 'Musik & Konser', 'Festival musik, konser stadion, showcase indie, dan pertunjukan akustik.'),
(2, 'Seminar & Teknologi', 'Konferensi developer, tech summit, hackathon, dan kuliah umum.'),
(3, 'Workshop & Kreatif', 'Kelas praktik intensif UI/UX, cloud architecture, fotografi, dan bisnis.'),
(4, 'Olahraga & Esports', 'Turnamen esports arena, fun run, dan kejuaraan komunitas.');

INSERT INTO events (id, organizer_id, category_id, event_name, slug, description, poster, event_date, start_time, end_time, venue, address, city, status) VALUES
(1, 2, 1, 'Surabaya Soundwave Festival 2026', 'surabaya-soundwave-festival-2026',
 'Festival musik lintas generasi terbesar di Jawa Timur dengan 3 panggung utama, tata cahaya imersif, dan kuliner lokal.',
 'soundwave', '2026-12-20', '15:00:00', '23:00:00', 'Stadion Gelora Bung Tomo', 'Jl. Jawar, Benowo, Pakal', 'Surabaya', 'Published'),
(2, 2, 2, 'Indonesia Cloud & AI Developer Summit', 'indonesia-cloud-ai-dev-summit',
 'Konferensi tahunan engineer backend, arsitek cloud, dan praktisi AI dengan sesi hands-on CodeIgniter, Laravel, dan microservices.',
 'devsummit', '2026-12-27', '08:30:00', '17:00:00', 'Graha ITS Sukolilo', 'Jl. Teknik Kimia, Keputih, Sukolilo', 'Surabaya', 'Published'),
(3, 2, 3, 'Shadcn & Modern UI Engineering Workshop', 'shadcn-modern-ui-workshop',
 'Workshop full-day membangun antarmuka dashboard enterprise yang aksesibel, responsif, dan terintegrasi REST API.',
 'uiworkshop', '2027-01-10', '09:00:00', '16:00:00', 'Spazio Tower Hall B', 'Jl. Mayjend Jonosewojo Kav. 3', 'Surabaya', 'Published'),
(4, 2, 4, 'Nusantara Night Run 10K & Expo', 'nusantara-night-run-10k',
 'Lomba lari malam bertema neon 5K & 10K lengkap dengan race pack chip timing dan panggung hiburan finish line.',
 'nightrun', '2027-01-24', '18:30:00', '22:00:00', 'Balai Kota Taman Surya', 'Jl. Taman Surya No. 1, Genteng', 'Surabaya', 'Published');

INSERT INTO ticket_categories (id, event_id, ticket_name, price, quota, reserved_qty, sold_qty, max_per_order, status) VALUES
(1, 1, 'Early Bird Festival', 150000.00, 120, 0, 2, 4, 'Active'),
(2, 1, 'Regular Pass', 250000.00, 300, 0, 0, 5, 'Active'),
(3, 1, 'VIP Front Stage', 550000.00, 60, 0, 0, 2, 'Active'),
(4, 2, 'Student & Mahasiswa', 95000.00, 150, 0, 0, 3, 'Active'),
(5, 2, 'Pro Engineer Pass', 225000.00, 200, 0, 0, 5, 'Active'),
(6, 3, 'Workshop Seat + Sertifikat', 175000.00, 80, 0, 0, 3, 'Active'),
(7, 4, '5K Fun Neon Run', 135000.00, 250, 0, 0, 4, 'Active'),
(8, 4, '10K Timed Race', 195000.00, 180, 0, 0, 4, 'Active');

-- Assign officer ke semua event demo
INSERT INTO event_officers (event_id, officer_id) VALUES
(1, 3), (2, 3), (3, 3), (4, 3);

-- 1 Sample Paid Booking + 2 E-Tickets (1 Valid siap scan, 1 Used sudah check-in)
INSERT INTO bookings (id, booking_code, user_id, event_id, booking_date, subtotal, admin_fee, discount, total_amount, status, expired_at) VALUES
(1, 'TKT-20261206-DEMO01', 4, 1, '2026-12-06 07:30:00', 300000.00, 5000.00, 0.00, 305000.00, 'Paid', '2026-12-06 07:45:00');

INSERT INTO booking_items (id, booking_id, ticket_category_id, quantity, unit_price, subtotal) VALUES
(1, 1, 1, 2, 150000.00, 300000.00);

INSERT INTO payments (id, booking_id, payment_reference, payment_method, snap_token, amount, payment_status, paid_at) VALUES
(1, 1, 'MID-TKT-20261206-DEMO01', 'midtrans_qris', 'sandbox-snap-demo-001', 305000.00, 'Paid', '2026-12-06 07:33:00');

INSERT INTO e_tickets (id, booking_item_id, ticket_code, attendee_name, attendee_email, qr_token, status, issued_at) VALUES
(1, 1, 'ETK-SWF26-0001', 'Rina Kusuma', 'customer@tiketin.test', 'QR-TIKETIN-VALID-0001', 'Valid', '2026-12-06 07:33:01'),
(2, 1, 'ETK-SWF26-0002', 'Rina Kusuma (Guest)', 'customer@tiketin.test', 'QR-TIKETIN-USED-0002', 'Used', '2026-12-06 07:33:01');

INSERT INTO check_ins (id, e_ticket_id, officer_id, checkin_time, status) VALUES
(1, 2, 3, '2026-12-06 07:50:00', 'Checked In');

INSERT INTO payment_logs (id, payment_id, gateway_event_id, payload, signature_valid, processed_at) VALUES
(1, 1, 'midtrans-demo-evt-001', '{"order_id":"TKT-20261206-DEMO01","status_code":"200","transaction_status":"settlement","payment_type":"qris","gross_amount":"305000.00"}', 1, '2026-12-06 07:33:00');

INSERT INTO activity_logs (user_id, activity, description, ip_address) VALUES
(4, 'booking.paid', 'Pembayaran TKT-20261206-DEMO01 terverifikasi Midtrans (QRIS)', '127.0.0.1'),
(3, 'ticket.checkin', 'Check-in e-ticket ETK-SWF26-0002 berhasil di Gate', '127.0.0.1');
