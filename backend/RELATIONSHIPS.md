# Database Relationships

- `room_types` has many `rooms`.
- `guests` has many `reservations`.
- `rooms` has many `reservations`.
- `employees` has zero or many `reservations`; deleting an employee sets `reservations.employee_id` to `NULL`.
- `reservations` has many `payments`.
- `reservations` and `services` have a many-to-many relationship through `reservation_services`.
- Deleting a reservation cascades to `reservation_services`, but reservations cannot be deleted when linked to payments because payments use `ON DELETE RESTRICT`.
- Deleting a room or guest is restricted while reservations reference it.
- Deleting a room type is restricted while rooms reference it.
- Deleting a service is restricted while reservation service rows reference it.
