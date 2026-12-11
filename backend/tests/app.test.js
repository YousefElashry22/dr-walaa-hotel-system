import { describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { config } from '../src/config/environment.js'
import { openDatabase } from '../src/config/database.js'

describe('Dar Al-Diyafa API', () => {
  const registerAndLogin = async (role = 'employee') => {
    const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`
    const username = `${role}_${suffix}`
    const password = 'test1234'
    const registered = await request(app).post('/api/auth/register').send({
      username,
      password,
      fullName: `${role} Test`,
      role,
      ...(role === 'manager' ? { managerRegistrationKey: process.env.MANAGER_REGISTRATION_KEY } : {}),
    })
    expect(registered.status).toBe(201)
    return { ...registered.body.data, password }
  }

  it('reports database health', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.data.status).toBe('ok')
  })

  it('retrieves rooms', async () => {
    const login = await registerAndLogin('employee')
    const response = await request(app)
      .get('/api/rooms')
      .set('Authorization', `Bearer ${login.token}`)
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })

  it('retrieves room types with filtering and pagination', async () => {
    const login = await registerAndLogin('employee')
    const response = await request(app)
      .get('/api/room-types?search=Single&page=1&limit=1&order=asc')
      .set('Authorization', `Bearer ${login.token}`)

    expect(response.status).toBe(200)
    expect(response.body.data.some((type) => type.name === 'Single')).toBe(true)
  })

  it('creates a new guest together with a booking in an available room', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }
    const phone = `09${Date.now().toString().slice(-9)}`
    const created = await request(app).post('/api/reservations').set(headers).send({
      guest: 'يوسف جديد',
      guestPhone: phone,
      room: '201',
      checkIn: '2027-03-10',
      checkOut: '2027-03-12',
      numberOfGuests: 1,
      nightlyRate: 120,
      status: 'قادم',
    })

    expect(created.status).toBe(201)
    expect(created.body.data.guest).toBe('يوسف جديد')
    expect(created.body.data.room).toBe('201')
    expect(created.body.data.amount).toBe(240)

    const guests = await request(app).get('/api/guests').set(headers)
    const createdGuest = guests.body.data.find((guest) => guest.phone === phone)
    expect(createdGuest).toBeDefined()

    const reservations = await request(app).get('/api/reservations').set(headers)
    expect(reservations.body.data.some((reservation) => reservation.id === created.body.data.id)).toBe(true)

    await request(app).delete(`/api/reservations/${created.body.data.reservationId}`).set(headers)
    const manager = await registerAndLogin('manager')
    const managerHeaders = { Authorization: `Bearer ${manager.token}` }
    expect((await request(app).delete(`/api/guests/${createdGuest.guestId}`).set(managerHeaders)).status).toBe(200)
  })

  it('labels reserved rooms and filters availability by stay dates', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }
    const dateAfter = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)
    const checkIn = dateAfter(30)
    const checkOut = dateAfter(32)
    const phone = `07${Date.now().toString().slice(-9)}`
    const reservation = await request(app).post('/api/reservations').set(headers).send({
      guest: 'حاجز تجريبي',
      guestPhone: phone,
      room: '201',
      checkIn,
      checkOut,
      numberOfGuests: 1,
      nightlyRate: 120,
      status: 'مؤكد',
    })
    expect(reservation.status).toBe(201)

    const rooms = await request(app).get('/api/rooms').set(headers)
    const bookedRoom = rooms.body.data.find((room) => room.number === '201')
    expect(bookedRoom.status).toBe('محجوزة')
    expect(bookedRoom.guestName).toBe('حاجز تجريبي')

    const occupiedDates = await request(app).get(`/api/availability?checkIn=${checkIn}&checkOut=${checkOut}`).set(headers)
    expect(occupiedDates.body.data.some((room) => room.number === '201')).toBe(false)
    const freeDates = await request(app).get(`/api/availability?checkIn=${dateAfter(40)}&checkOut=${dateAfter(42)}`).set(headers)
    expect(freeDates.body.data.some((room) => room.number === '201')).toBe(true)

    const occupiedPhone = `06${Date.now().toString().slice(-9)}`
    const residentGuest = await request(app).post('/api/guests').set(headers).send({
      name: 'نزيل مقيم',
      phone: occupiedPhone,
    })
    expect(residentGuest.status).toBe(201)
    const occupiedReservation = await request(app).post('/api/reservations').set(headers).send({
      guest: 'نزيل مقيم',
      room: '301',
      checkIn: dateAfter(0),
      checkOut: dateAfter(1),
      numberOfGuests: 1,
      nightlyRate: 120,
      status: 'مقيم حالياً',
    })
    expect(occupiedReservation.status).toBe(201)
    const occupiedRooms = await request(app).get('/api/rooms').set(headers)
    const occupiedRoom = occupiedRooms.body.data.find((room) => room.number === '301')
    expect(occupiedRoom.status).toBe('مشغولة')
    expect(occupiedRoom.guestName).toBe('نزيل مقيم')

    await request(app).delete(`/api/reservations/${occupiedReservation.body.data.reservationId}`).set(headers)
    const manager = await registerAndLogin('manager')
    const managerHeaders = { Authorization: `Bearer ${manager.token}` }
    expect((await request(app).delete(`/api/guests/${residentGuest.body.data.guestId}`).set(managerHeaders)).status).toBe(200)
    await request(app).delete(`/api/reservations/${reservation.body.data.reservationId}`).set(headers)
    const guest = (await request(app).get('/api/guests').set(headers)).body.data.find((item) => item.phone === phone)
    expect((await request(app).delete(`/api/guests/${guest.guestId}`).set(managerHeaders)).status).toBe(200)
  })

  it('rejects calendar dates that do not exist', async () => {
    const login = await registerAndLogin('employee')
    const response = await request(app)
      .post('/api/reservations')
      .set({ Authorization: `Bearer ${login.token}` })
      .send({
        guest: 'تاريخ غير صحيح',
        guestPhone: `09${Date.now().toString().slice(-9)}`,
        room: '201',
        checkIn: '2027-02-31',
        checkOut: '2027-03-02',
        numberOfGuests: 1,
        nightlyRate: 120,
        status: 'قادم',
      })

    expect(response.status).toBe(400)
  })

  it('reuses an existing guest for a checked-in booking and requires selecting a registered guest', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }
    const unknownResident = await request(app).post('/api/reservations').set(headers).send({
      guest: 'غير مسجل',
      guestPhone: '09988887777',
      room: '201',
      checkIn: '2027-03-20',
      checkOut: '2027-03-21',
      numberOfGuests: 1,
      nightlyRate: 120,
      status: 'مقيم حالياً',
    })
    expect(unknownResident.status).toBe(400)

    const created = await request(app).post('/api/reservations').set(headers).send({
      guest: 'Ahmed Mohamed',
      room: '201',
      checkIn: '2027-03-20',
      checkOut: '2027-03-21',
      numberOfGuests: 1,
      nightlyRate: 120,
      status: 'مقيم حالياً',
    })
    expect(created.status).toBe(201)
    expect(created.body.data.guestPhone).toBe('01011111111')

    await request(app).delete(`/api/reservations/${created.body.data.reservationId}`).set(headers)
  })

  it('returns 404 for unknown routes', async () => {
    const response = await request(app).get('/api/unknown')
    expect(response.status).toBe(404)
  })

  it('requires authentication for protected resources', async () => {
    const response = await request(app).get('/api/reservations')
    expect(response.status).toBe(401)
  })

  it('rejects employee access to salary records', async () => {
    const login = await registerAndLogin('employee')
    const response = await request(app)
      .get('/api/employees')
      .set('Authorization', `Bearer ${login.token}`)
    expect(response.status).toBe(403)
  })

  it('allows manager login and rejects invalid credentials', async () => {
    const validAccount = await registerAndLogin('manager')
    const valid = await request(app).post('/api/auth/login').send({
      username: validAccount.user.username,
      password: validAccount.password,
    })
    const invalid = await request(app).post('/api/auth/login').send({
      username: validAccount.user.username,
      password: 'wrong',
    })
    expect(valid.status).toBe(200)
    expect(valid.body.data.user.role).toBe('manager')
    expect(invalid.status).toBe(401)
  })

  it('creates accounts with selected roles and rejects duplicate usernames', async () => {
    const username = `registration_${Date.now()}`
    const payload = {
      username,
      password: 'register123',
      fullName: 'Registration Test',
      role: 'manager',
    }
    const unauthorized = await request(app).post('/api/auth/register').send(payload)
    const authorizedPayload = { ...payload, managerRegistrationKey: process.env.MANAGER_REGISTRATION_KEY }
    const created = await request(app).post('/api/auth/register').send(authorizedPayload)
    const duplicate = await request(app).post('/api/auth/register').send(authorizedPayload)
    const invalid = await request(app).post('/api/auth/register').send({ ...payload, role: 'owner' })

    expect(unauthorized.status).toBe(403)
    expect(created.status).toBe(201)
    expect(created.body.data.user.role).toBe('manager')
    expect(duplicate.status).toBe(409)
    expect(invalid.status).toBe(400)
  })

  it('supports guest CRUD and invalid guest validation', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }

    const protectedDelete = await request(app).delete('/api/guests/1').set(headers)
    expect(protectedDelete.status).toBe(403)
    expect(protectedDelete.body.message).toBe('ليس لديك صلاحية لتنفيذ هذا الإجراء')

    const invalid = await request(app).post('/api/guests').set(headers).send({ name: 'Audit Guest' })
    expect(invalid.status).toBe(400)

    const created = await request(app).post('/api/guests').set(headers).send({
      name: 'Audit Guest',
      phone: '09999990000',
      email: 'audit.guest@example.com',
      nationality: 'Test',
    })
    expect(created.status).toBe(201)

    const id = created.body.data.guestId
    const updated = await request(app).put(`/api/guests/${id}`).set(headers).send({
      name: 'Audit Guest Updated',
      phone: '09999990000',
      email: 'audit.updated@example.com',
      nationality: 'Test',
    })
    expect(updated.status).toBe(200)

    const employeeDelete = await request(app).delete(`/api/guests/${id}`).set(headers)
    expect(employeeDelete.status).toBe(403)

    const manager = await registerAndLogin('manager')
    const managerDelete = await request(app)
      .delete(`/api/guests/${id}`)
      .set({ Authorization: `Bearer ${manager.token}` })
    expect(managerDelete.status).toBe(200)
  })

  it('allows a manager to delete a guest using its displayed identifier', async () => {
    const login = await registerAndLogin('manager')
    const headers = { Authorization: `Bearer ${login.token}` }
    const created = await request(app).post('/api/guests').set(headers).send({
      name: 'Manager Delete Guest',
      phone: `099${Date.now().toString().slice(-8)}`,
    })
    expect(created.status).toBe(201)

    const deleted = await request(app).delete(`/api/guests/${created.body.data.id}`).set(headers)
    expect(deleted.status).toBe(200)

    const guests = await request(app).get('/api/guests').set(headers)
    expect(guests.body.data.some((guest) => guest.guestId === created.body.data.guestId)).toBe(false)

    const linkedGuest = await request(app).delete('/api/guests/1').set(headers)
    expect(linkedGuest.status).toBe(409)
    expect(linkedGuest.body.message).toBe('لا يمكن حذف هذا السجل لارتباطه بحجوزات أو سجلات أخرى.')
  })

  it('supports manager CRUD for hotel resources and reports', async () => {
    const login = await registerAndLogin('manager')
    const headers = { Authorization: `Bearer ${login.token}` }

    const roomType = await request(app).post('/api/room-types').set(headers).send({
      name: 'Audit Room Type',
      description: 'Temporary test type',
      capacity: 2,
      price: 250,
    })
    expect(roomType.status).toBe(201)
    const updatedType = await request(app).put(`/api/room-types/${roomType.body.data.roomTypeId}`).set(headers).send({
      name: 'Audit Room Type Updated',
      description: 'Updated test type',
      capacity: 3,
      price: 275,
    })
    expect(updatedType.status).toBe(200)

    const room = await request(app).post('/api/rooms').set(headers).send({
      number: '998',
      type: 'Single',
      status: 'تنظيف',
    })
    expect(room.status).toBe(201)
    const rooms = await request(app).get('/api/rooms').set(headers)
    expect(rooms.body.data.find((item) => item.number === '998').status).toBe('تنظيف')
    const updatedRoom = await request(app).put('/api/rooms/998').set(headers).send({
      number: '997',
      type: 'Double',
      status: 'متاحة',
    })
    expect(updatedRoom.status).toBe(200)
    expect((await request(app).delete('/api/rooms/997').set(headers)).status).toBe(200)
    expect((await request(app).delete('/api/rooms/997').set(headers)).status).toBe(404)

    const employee = await request(app).post('/api/employees').set(headers).send({
      name: 'Audit Employee',
      email: `audit-${Date.now()}@example.com`,
      phone: `012${Date.now().toString().slice(-8)}`,
      role: 'Receptionist',
      salary: 5000,
    })
    expect(employee.status).toBe(201)
    expect((await request(app).get('/api/employees').set(headers)).body.data.some((item) => item.employeeId === employee.body.data.employeeId)).toBe(true)
    const duplicateEmail = await request(app).post('/api/employees').set(headers).send({
      name: 'Duplicate Employee',
      email: employee.body.data.email,
      phone: `014${Date.now().toString().slice(-8)}`,
      role: 'Receptionist',
      salary: 5000,
    })
    expect(duplicateEmail.status).toBe(409)
    expect(duplicateEmail.body.message).toBe('البريد الإلكتروني مستخدم بالفعل.')
    expect((await request(app).put(`/api/employees/${employee.body.data.employeeId}`).set(headers).send({
      name: 'Audit Employee Updated',
      email: `updated-${Date.now()}@example.com`,
      phone: `013${Date.now().toString().slice(-8)}`,
      role: 'Receptionist',
      salary: 5500,
    })).status).toBe(200)
    const database = await openDatabase(config)
    try {
      await database.prepare('UPDATE reservations SET employee_id = ? WHERE reservation_id = 1')
        .run(employee.body.data.employeeId)
      await database.prepare('UPDATE users SET employee_id = ? WHERE username = ?')
        .run(employee.body.data.employeeId, login.user.username)

      expect((await request(app).delete(`/api/employees/${employee.body.data.employeeId}`).set(headers)).status).toBe(200)
      expect((await database.prepare('SELECT employee_id FROM reservations WHERE reservation_id = 1').get()).employee_id).toBeNull()
      expect((await database.prepare('SELECT employee_id FROM users WHERE username = ?').get(login.user.username)).employee_id).toBeNull()
    } finally {
      await database.close()
    }

    const service = await request(app).post('/api/services').set(headers).send({
      name: `Audit Service ${Date.now()}`,
      description: 'Temporary test service',
      price: 50,
    })
    expect(service.status).toBe(201)
    expect((await request(app).put(`/api/services/${service.body.data.serviceId}`).set(headers).send({
      name: `Audit Service Updated ${Date.now()}`,
      description: 'Updated test service',
      price: 60,
    })).status).toBe(200)
    expect((await request(app).delete(`/api/services/${service.body.data.serviceId}`).set(headers)).status).toBe(200)

    const payment = await request(app).post('/api/payments').set(headers).send({
      reservation: 'RES-1',
      method: 'مدى',
      amount: 25,
      status: 'معلق',
      date: '2027-01-12',
    })
    expect(payment.status).toBe(201)
    expect((await request(app).put(`/api/payments/${payment.body.data.paymentId}`).set(headers).send({
      reservation: '1',
      method: 'نقداً',
      amount: 30,
      status: 'مكتمل',
      date: '2027-01-13',
    })).status).toBe(200)
    expect((await request(app).get('/api/payments').set(headers)).status).toBe(200)
    expect((await request(app).delete(`/api/payments/${payment.body.data.paymentId}`).set(headers)).status).toBe(200)

    expect((await request(app).get('/api/availability').set(headers)).status).toBe(200)
    expect((await request(app).get('/api/reports/summary').set(headers)).status).toBe(200)
    expect((await request(app).delete(`/api/room-types/${roomType.body.data.roomTypeId}`).set(headers)).status).toBe(200)
  })

  it('persists and removes all hotel records through the API', async () => {
    const login = await registerAndLogin('manager')
    const headers = { Authorization: `Bearer ${login.token}` }
    const database = await openDatabase(config)
    const assertStored = async (table, column, id, expected) => {
      const row = await database.prepare(`SELECT 1 FROM ${table} WHERE ${column} = ?`).get(id)
      expect(Boolean(row)).toBe(expected)
    }

    try {
      const suffix = Date.now()
      const roomType = await request(app).post('/api/room-types').set(headers).send({
        name: `Database Check ${suffix}`,
        description: 'Temporary persistence check',
        capacity: 2,
        price: 250,
      })
      expect(roomType.status).toBe(201)

      const room = await request(app).post('/api/rooms').set(headers).send({
        number: `T${suffix}`,
        type: roomType.body.data.name,
        status: 'متاحة',
      })
      expect(room.status).toBe(201)

      const guest = await request(app).post('/api/guests').set(headers).send({
        name: 'Database Check Guest',
        phone: `09${String(suffix).slice(-9)}`,
      })
      expect(guest.status).toBe(201)

      const employee = await request(app).post('/api/employees').set(headers).send({
        name: 'Database Check Employee',
        email: `database-check-${suffix}@example.com`,
        phone: `015${String(suffix).slice(-8)}`,
        role: 'Receptionist',
        salary: 5000,
      })
      expect(employee.status).toBe(201)

      const service = await request(app).post('/api/services').set(headers).send({
        name: `Database Check Service ${suffix}`,
        description: 'Temporary persistence check',
        price: 50,
      })
      expect(service.status).toBe(201)

      const reservation = await request(app).post('/api/reservations').set(headers).send({
        guest: guest.body.data.name,
        guestPhone: guest.body.data.phone,
        room: room.body.data.number,
        checkIn: '2031-05-10',
        checkOut: '2031-05-12',
        numberOfGuests: 1,
        nightlyRate: 250,
        status: 'مؤكد',
      })
      expect(reservation.status).toBe(201)

      const payment = await request(app).post('/api/payments').set(headers).send({
        reservation: reservation.body.data.reservationId,
        method: 'نقداً',
        amount: 50,
        status: 'معلق',
        date: '2031-05-10',
      })
      expect(payment.status).toBe(201)

      const records = [
        ['room_types', 'room_type_id', roomType.body.data.roomTypeId],
        ['rooms', 'room_id', room.body.data.roomId],
        ['guests', 'guest_id', guest.body.data.guestId],
        ['employees', 'employee_id', employee.body.data.employeeId],
        ['services', 'service_id', service.body.data.serviceId],
        ['reservations', 'reservation_id', reservation.body.data.reservationId],
        ['payments', 'payment_id', payment.body.data.paymentId],
      ]
      for (const [table, column, id] of records) await assertStored(table, column, id, true)

      expect((await request(app).delete(`/api/payments/${payment.body.data.paymentId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/reservations/${reservation.body.data.reservationId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/guests/${guest.body.data.guestId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/rooms/${room.body.data.number}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/room-types/${roomType.body.data.roomTypeId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/services/${service.body.data.serviceId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/employees/${employee.body.data.employeeId}`).set(headers)).status).toBe(200)

      for (const [table, column, id] of records) await assertStored(table, column, id, false)
    } finally {
      await database.close()
    }
  })

  it('creates new guests for confirmed and completed bookings', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }
    const manager = await registerAndLogin('manager')
    const managerHeaders = { Authorization: `Bearer ${manager.token}` }

    for (const [index, status] of ['مؤكد', 'مكتمل'].entries()) {
      const phone = `08${String(Date.now() + index).slice(-9)}`
      const created = await request(app).post('/api/reservations').set(headers).send({
        guest: `حجز ${index}`,
        guestPhone: phone,
        room: '201',
        checkIn: `2027-04-${10 + index}`,
        checkOut: `2027-04-${11 + index}`,
        numberOfGuests: 1,
        nightlyRate: 120,
        status,
      })
      expect(created.status).toBe(201)
      expect(created.body.data.status).toBe(status)
      const guest = (await request(app).get('/api/guests').set(headers)).body.data.find((row) => row.phone === phone)
      expect(guest).toBeDefined()
      expect((await request(app).delete(`/api/reservations/${created.body.data.reservationId}`).set(headers)).status).toBe(200)
      expect((await request(app).delete(`/api/guests/${guest.guestId}`).set(managerHeaders)).status).toBe(200)
    }
  })

  it('allows employee reservations but blocks employee room mutations', async () => {
    const login = await registerAndLogin('employee')
    const headers = { Authorization: `Bearer ${login.token}` }
    const blocked = await request(app).post('/api/rooms').set(headers).send({
      number: '999',
      type: 'Single',
      status: 'متاحة',
    })
    expect(blocked.status).toBe(403)
    expect(blocked.body.message).toBe('ليس لديك صلاحية لتنفيذ هذا الإجراء')
  })

  it('rejects overlapping room reservations', async () => {
    const login = await registerAndLogin('employee')
    const response = await request(app)
      .post('/api/reservations')
      .set({ Authorization: `Bearer ${login.token}` })
      .send({
        guest: 'Ahmed Mohamed',
        room: '101',
        checkIn: '2027-01-11',
        checkOut: '2027-01-12',
        status: 'مؤكد',
        amount: 1000,
      })
    expect(response.status).toBe(409)
  })
})
