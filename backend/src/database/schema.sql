PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('manager', 'employee')),
  employee_id INTEGER,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS room_types (
  room_type_id INTEGER PRIMARY KEY AUTOINCREMENT,
  type_name TEXT NOT NULL UNIQUE,
  description TEXT,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  base_price REAL NOT NULL CHECK (base_price >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS guests (
  guest_id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT NOT NULL UNIQUE,
  national_id TEXT UNIQUE,
  address TEXT,
  nationality TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
  room_id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_number TEXT NOT NULL UNIQUE,
  room_type_id INTEGER NOT NULL,
  floor_number INTEGER NOT NULL CHECK (floor_number >= 0),
  room_status TEXT NOT NULL DEFAULT 'active'
    CHECK (room_status IN ('active', 'maintenance', 'cleaning')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (room_type_id) REFERENCES room_types(room_type_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS employees (
  employee_id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL UNIQUE,
  job_title TEXT NOT NULL,
  salary REAL NOT NULL CHECK (salary >= 0),
  hire_date TEXT NOT NULL,
  employee_status TEXT NOT NULL DEFAULT 'active'
    CHECK (employee_status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS services (
  service_id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_name TEXT NOT NULL UNIQUE,
  description TEXT,
  service_price REAL NOT NULL CHECK (service_price >= 0),
  service_status TEXT NOT NULL DEFAULT 'available'
    CHECK (service_status IN ('available', 'unavailable')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reservations (
  reservation_id INTEGER PRIMARY KEY AUTOINCREMENT,
  guest_id INTEGER NOT NULL,
  room_id INTEGER NOT NULL,
  employee_id INTEGER,
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL CHECK (check_out > check_in),
  number_of_guests INTEGER NOT NULL DEFAULT 1 CHECK (number_of_guests > 0),
  nightly_rate REAL NOT NULL CHECK (nightly_rate >= 0),
  reservation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (reservation_status IN ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')),
  special_requests TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (guest_id) REFERENCES guests(guest_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS payments (
  payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id INTEGER NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  payment_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payment_method TEXT NOT NULL
    CHECK (payment_method IN ('cash', 'credit_card', 'debit_card', 'bank_transfer', 'online')),
  payment_status TEXT NOT NULL DEFAULT 'completed'
    CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  transaction_reference TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS reservation_services (
  reservation_id INTEGER NOT NULL,
  service_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price REAL NOT NULL CHECK (unit_price >= 0),
  total_price REAL GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (reservation_id, service_id),
  FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(service_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_rooms_room_type ON rooms(room_type_id);
CREATE INDEX IF NOT EXISTS idx_reservations_guest ON reservations(guest_id);
CREATE INDEX IF NOT EXISTS idx_reservations_room ON reservations(room_id);
CREATE INDEX IF NOT EXISTS idx_reservations_employee ON reservations(employee_id);
CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations(check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(reservation_status);
CREATE INDEX IF NOT EXISTS idx_payments_reservation ON payments(reservation_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);

CREATE TRIGGER IF NOT EXISTS prevent_room_double_booking_insert
BEFORE INSERT ON reservations
WHEN NEW.reservation_status <> 'cancelled'
BEGIN
  SELECT RAISE(ABORT, 'This room is already reserved during these dates')
  WHERE EXISTS (
    SELECT 1 FROM reservations
    WHERE room_id = NEW.room_id
      AND reservation_status <> 'cancelled'
      AND check_in < NEW.check_out
      AND check_out > NEW.check_in
  );
END;

CREATE TRIGGER IF NOT EXISTS prevent_room_double_booking_update
BEFORE UPDATE ON reservations
WHEN NEW.reservation_status <> 'cancelled'
BEGIN
  SELECT RAISE(ABORT, 'This room is already reserved during these dates')
  WHERE EXISTS (
    SELECT 1 FROM reservations
    WHERE room_id = NEW.room_id
      AND reservation_id <> NEW.reservation_id
      AND reservation_status <> 'cancelled'
      AND check_in < NEW.check_out
      AND check_out > NEW.check_in
  );
END;

DROP VIEW IF EXISTS reservation_details;
CREATE VIEW reservation_details AS
SELECT r.reservation_id,
       g.first_name || ' ' || g.last_name AS guest_name,
       g.phone AS guest_phone,
       rm.room_number,
       rt.type_name AS room_type,
       r.check_in,
       r.check_out,
       CAST(julianday(r.check_out) - julianday(r.check_in) AS INTEGER) AS total_nights,
       r.number_of_guests,
       r.nightly_rate,
       CAST(julianday(r.check_out) - julianday(r.check_in) AS INTEGER) * r.nightly_rate AS room_total,
       COALESCE(s.service_total, 0) AS services_total,
       CAST(julianday(r.check_out) - julianday(r.check_in) AS INTEGER) * r.nightly_rate
         + COALESCE(s.service_total, 0) AS total_amount,
       COALESCE(p.paid_amount, 0) AS paid_amount,
       CAST(julianday(r.check_out) - julianday(r.check_in) AS INTEGER) * r.nightly_rate
         + COALESCE(s.service_total, 0) - COALESCE(p.paid_amount, 0) AS remaining_amount,
       r.reservation_status
FROM reservations r
JOIN guests g ON r.guest_id = g.guest_id
JOIN rooms rm ON r.room_id = rm.room_id
JOIN room_types rt ON rm.room_type_id = rt.room_type_id
LEFT JOIN (SELECT reservation_id, SUM(total_price) AS service_total FROM reservation_services GROUP BY reservation_id) s
  ON r.reservation_id = s.reservation_id
LEFT JOIN (SELECT reservation_id, SUM(amount) AS paid_amount FROM payments WHERE payment_status = 'completed' GROUP BY reservation_id) p
  ON r.reservation_id = p.reservation_id;

DROP VIEW IF EXISTS room_availability_today;
CREATE VIEW room_availability_today AS
SELECT rm.room_id, rm.room_number, rt.type_name AS room_type, rt.capacity, rt.base_price, rm.room_status,
  CASE
    WHEN rm.room_status <> 'active' THEN 'Unavailable'
    WHEN EXISTS (
      SELECT 1 FROM reservations r
      WHERE r.room_id = rm.room_id
        AND r.reservation_status IN ('pending', 'confirmed', 'checked_in')
        AND date('now') >= r.check_in
        AND date('now') < r.check_out
    ) THEN 'Reserved'
    ELSE 'Available'
  END AS availability_status
FROM rooms rm
JOIN room_types rt ON rm.room_type_id = rt.room_type_id;

DROP VIEW IF EXISTS payment_summary;
CREATE VIEW payment_summary AS
SELECT r.reservation_id,
       g.first_name || ' ' || g.last_name AS guest_name,
       COALESCE(SUM(CASE WHEN p.payment_status = 'completed' THEN p.amount ELSE 0 END), 0) AS total_paid,
       SUM(CASE WHEN p.payment_status = 'completed' THEN 1 ELSE 0 END) AS successful_payments
FROM reservations r
JOIN guests g ON r.guest_id = g.guest_id
LEFT JOIN payments p ON r.reservation_id = p.reservation_id
GROUP BY r.reservation_id, g.first_name, g.last_name;
