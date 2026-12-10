INSERT OR IGNORE INTO room_types (room_type_id, type_name, description, capacity, base_price) VALUES
(1, 'Single', 'Single room for one guest', 1, 1000),
(2, 'Double', 'Double room for two guests', 2, 1500),
(3, 'Suite', 'Luxury suite room', 4, 3000);

INSERT OR IGNORE INTO guests (guest_id, first_name, last_name, email, phone, national_id, address, nationality) VALUES
(1, 'Ahmed', 'Mohamed', 'ahmed@example.com', '01011111111', 'ID1001', 'Cairo', 'Egyptian'),
(2, 'Omar', 'Ali', 'omar@example.com', '01022222222', 'ID1002', 'Alexandria', 'Egyptian'),
(3, 'Sara', 'Hassan', 'sara@example.com', '01033333333', 'ID1003', 'Giza', 'Egyptian');

INSERT OR IGNORE INTO rooms (room_id, room_number, room_type_id, floor_number, room_status) VALUES
(1, '101', 1, 1, 'active'),
(2, '102', 2, 1, 'active'),
(3, '201', 2, 2, 'active'),
(4, '301', 3, 3, 'active');

INSERT OR IGNORE INTO employees (employee_id, first_name, last_name, email, phone, job_title, salary, hire_date) VALUES
(1, 'Mohamed', 'Ibrahim', 'mohamed@hotel.com', '01111111111', 'Receptionist', 7000, '2025-01-01'),
(2, 'Mona', 'Ahmed', 'mona@hotel.com', '01122222222', 'Manager', 12000, '2024-06-01');

INSERT OR IGNORE INTO services (service_id, service_name, description, service_price, service_status) VALUES
(1, 'Breakfast', 'Daily breakfast', 200, 'available'),
(2, 'Airport Pickup', 'Transportation from airport', 500, 'available'),
(3, 'Laundry', 'Laundry service', 150, 'available'),
(4, 'Spa', 'Spa session', 700, 'available');

INSERT OR IGNORE INTO reservations
(reservation_id, guest_id, room_id, employee_id, check_in, check_out, number_of_guests, nightly_rate, reservation_status)
SELECT 1, 1, 1, 1, '2027-01-10', '2027-01-13', 1, 1000, 'confirmed'
WHERE NOT EXISTS (SELECT 1 FROM reservations WHERE reservation_id = 1);
INSERT OR IGNORE INTO reservations
(reservation_id, guest_id, room_id, employee_id, check_in, check_out, number_of_guests, nightly_rate, reservation_status)
SELECT 2, 2, 2, 1, '2027-01-15', '2027-01-18', 2, 1500, 'pending'
WHERE NOT EXISTS (SELECT 1 FROM reservations WHERE reservation_id = 2);
INSERT OR IGNORE INTO reservations
(reservation_id, guest_id, room_id, employee_id, check_in, check_out, number_of_guests, nightly_rate, reservation_status)
SELECT 3, 3, 4, 2, '2027-02-01', '2027-02-05', 3, 3000, 'confirmed'
WHERE NOT EXISTS (SELECT 1 FROM reservations WHERE reservation_id = 3);

INSERT OR IGNORE INTO reservation_services (reservation_id, service_id, quantity, unit_price) VALUES
(1, 1, 3, 200), (1, 3, 1, 150), (2, 2, 1, 500), (3, 4, 2, 700);

INSERT OR IGNORE INTO payments
(payment_id, reservation_id, amount, payment_method, payment_status, transaction_reference)
VALUES
(1, 1, 1000, 'credit_card', 'completed', 'TXN10001'),
(2, 1, 500, 'cash', 'completed', 'TXN10002'),
(3, 2, 1000, 'bank_transfer', 'completed', 'TXN10003'),
(4, 3, 3000, 'online', 'pending', 'TXN10004');

