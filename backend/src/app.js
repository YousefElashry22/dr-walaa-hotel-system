import 'express-async-errors'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { initializeDatabase } from './database/init.js'
import { config } from './config/environment.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { authenticate, authorize } from './middleware/auth.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { timingSafeEqual } from 'node:crypto'

const db = await initializeDatabase()
const app = express()
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || config.corsOrigins.includes(origin))
  },
}))
app.use(express.json({ limit: '1mb' }))
app.use((req, res, next) => {
  const startedAt = Date.now()
  res.on('finish', () => {
    console.info(`${req.method} ${req.path} ${res.statusCode} ${Date.now() - startedAt}ms`)
  })
  next()
})
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)
    && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))) {
    return res.status(400).json({ success: false, message: 'A JSON object body is required', data: null })
  }
  next()
})

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required', data: null })
  }

  const user = await db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ success: false, message: 'Invalid username or password', data: null })
  }

  const token = jwt.sign(
    { userId: user.user_id, username: user.username, role: user.role, fullName: user.full_name },
    config.jwtSecret,
    { expiresIn: '8h' },
  )
  ok(res, { token, user: { id: user.user_id, username: user.username, fullName: user.full_name, role: user.role } })
})

app.post('/api/auth/register', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const fullName = String(req.body.fullName || '').trim()
  const role = req.body.role

  if (!username || !password || !fullName) {
    return res.status(400).json({ success: false, message: 'Full name, username and password are required', data: null })
  }
  if (!/^[a-zA-Z0-9._-]{3,30}$/.test(username)) {
    return res.status(400).json({ success: false, message: 'Username must contain 3-30 letters, numbers, dots, underscores or hyphens', data: null })
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters', data: null })
  }
  if (!['manager', 'employee'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Role must be manager or employee', data: null })
  }
  if (role === 'manager') {
    const suppliedKey = Buffer.from(String(req.body.managerRegistrationKey || ''))
    const expectedKey = Buffer.from(config.managerRegistrationKey)
    if (!expectedKey.length || suppliedKey.length !== expectedKey.length || !timingSafeEqual(suppliedKey, expectedKey)) {
      return res.status(403).json({ success: false, message: 'أدخل مفتاح إنشاء حساب المدير الصحيح', data: null })
    }
  }
  if (await db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
    return res.status(409).json({ success: false, message: 'This username is already registered', data: null })
  }

  const passwordHash = bcrypt.hashSync(password, 10)
  const result = await db.prepare('INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)')
    .run(username, passwordHash, fullName, role)

  const token = jwt.sign(
    { userId: result.lastInsertRowid, username, role, fullName },
    config.jwtSecret,
    { expiresIn: '8h' },
  )
  ok(res, { token, user: { id: result.lastInsertRowid, username, fullName, role } }, 'Account created successfully', 201)
})

app.get('/api/auth/me', authenticate, (req, res) => {
  ok(res, { id: req.user.userId, username: req.user.username, fullName: req.user.fullName, role: req.user.role })
})

const ok = (res, data, message = 'Operation completed successfully', status = 200, meta = {}) =>
  res.status(status).json({ success: true, message, data, meta })

const asInt = (value) => {
  if (!/^[1-9]\d*$/.test(String(value))) {
    const error = new Error('Invalid numeric identifier')
    error.status = 400
    throw error
  }
  return Number(value)
}

const asGuestInt = (value) => {
  const numericId = String(value).replace(/^GST-/i, '').replace(/^0+(?=\d)/, '')
  return asInt(numericId)
}

const requireFields = (body, fields) => {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === '')
  if (missing.length) {
    const error = new Error(`Missing required fields: ${missing.join(', ')}`)
    error.status = 400
    throw error
  }
}

const requireRecord = async (table, idColumn, id, entityName) => {
  if (!await db.prepare(`SELECT 1 FROM ${table} WHERE ${idColumn} = ?`).get(id)) {
    const error = new Error(`${entityName} not found`)
    error.status = 404
    throw error
  }
}

const numericField = (value, label, { minimum = 0, integer = false } = {}) => {
  if (!['number', 'string'].includes(typeof value) || (typeof value === 'string' && !value.trim())) {
    const error = new Error(`${label} is invalid`)
    error.status = 400
    throw error
  }
  const number = Number(value)
  if (value === undefined || value === null || value === '' || !Number.isFinite(number)
    || number < minimum || (integer && !Number.isInteger(number))) {
    const error = new Error(`${label} is invalid`)
    error.status = 400
    throw error
  }
  return number
}

async function listWithSearch(table, idColumn, searchColumns, req) {
  const parseQueryInteger = (value, fallback, name, maximum = Number.MAX_SAFE_INTEGER) => {
    if (value === undefined || value === '') return fallback
    if (!/^\d+$/.test(String(value))) {
      const error = new Error(`${name} must be a positive integer`)
      error.status = 400
      throw error
    }
    return Math.min(maximum, Math.max(1, Number(value)))
  }
  const page = parseQueryInteger(req.query.page, 1, 'page')
  const limit = parseQueryInteger(req.query.limit, 100, 'limit', 100)
  const offset = (page - 1) * limit
  const search = String(req.query.search || '').trim()
  const allowed = new Set(searchColumns)
  let where = ''
  const params = []
  if (search && searchColumns.length) {
    where = ` WHERE ${searchColumns.map((column) => `${column} LIKE ?`).join(' OR ')}`
    params.push(...searchColumns.map(() => `%${search}%`))
  }
  const sortColumn = allowed.has(String(req.query.sort || idColumn)) ? String(req.query.sort || idColumn) : idColumn
  const sortOrder = String(req.query.order || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC'
  const count = (await db.prepare(`SELECT COUNT(*) AS total FROM ${table}${where}`).get(...params)).total
  const rows = await db.prepare(`SELECT * FROM ${table}${where} ORDER BY ${sortColumn} ${sortOrder} LIMIT ? OFFSET ?`).all(...params, limit, offset)
  return { rows, meta: { page, limit, total: count, pages: Math.ceil(count / limit) } }
}

app.get('/api/health', async (req, res) => {
  await db.prepare('SELECT 1').get()
  ok(res, { status: 'ok', database: 'connected' })
})

app.use('/api/room-types', authenticate)
app.get('/api/room-types', async (req, res) => {
  const result = await listWithSearch('room_types', 'room_type_id', ['type_name', 'description'], req)
  const rows = result.rows.map((row) => ({
    id: `RT-${row.room_type_id}`, roomTypeId: row.room_type_id, name: row.type_name,
    description: row.description || '', capacity: row.capacity, price: row.base_price,
  }))
  ok(res, rows, 'Room types retrieved', 200, result.meta)
})

app.post('/api/room-types', authorize('manager'), async (req, res) => {
  const { name, description, capacity, price } = req.body
  if (typeof name !== 'string' || !name.trim())
    return res.status(400).json({ success: false, message: 'Invalid room type data', data: null })
  const validCapacity = numericField(capacity, 'capacity', { minimum: 1, integer: true })
  const validPrice = numericField(price, 'price')
  const result = await db.prepare('INSERT INTO room_types (type_name, description, capacity, base_price) VALUES (?, ?, ?, ?)')
    .run(name.trim(), description || null, validCapacity, validPrice)
  ok(res, { id: `RT-${result.lastInsertRowid}`, roomTypeId: result.lastInsertRowid, name: name.trim(), description, capacity: validCapacity, price: validPrice }, 'Room type created', 201)
})

app.put('/api/room-types/:id', authorize('manager'), async (req, res) => {
  const id = asInt(req.params.id)
  const { name, description, capacity, price } = req.body
  await requireRecord('room_types', 'room_type_id', id, 'Room type')
  if (typeof name !== 'string' || !name.trim())
    return res.status(400).json({ success: false, message: 'Invalid room type data', data: null })
  const validCapacity = numericField(capacity, 'capacity', { minimum: 1, integer: true })
  const validPrice = numericField(price, 'price')
  await db.prepare('UPDATE room_types SET type_name = ?, description = ?, capacity = ?, base_price = ? WHERE room_type_id = ?')
    .run(name.trim(), description || null, validCapacity, validPrice, id)
  ok(res, { id: `RT-${id}`, roomTypeId: id, name: name.trim(), description, capacity: validCapacity, price: validPrice }, 'Room type updated')
})

app.delete('/api/room-types/:id', authorize('manager'), async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('room_types', 'room_type_id', id, 'Room type')
  await db.prepare('DELETE FROM room_types WHERE room_type_id = ?').run(id)
  ok(res, { id })
})

app.use('/api/guests', authenticate)
app.get('/api/guests', async (req, res) => {
  const result = await listWithSearch('guests', 'guest_id', ['first_name', 'last_name', 'phone', 'email'], req)
  const visitsByGuest = new Map((await db.prepare('SELECT guest_id, COUNT(*) AS total FROM reservations GROUP BY guest_id')
    .all()).map((row) => [row.guest_id, row.total]))
  const rows = result.rows.map((row) => ({
    id: `GST-${String(row.guest_id).padStart(4, '0')}`, guestId: row.guest_id,
    name: `${row.first_name} ${row.last_name}`, phone: row.phone, email: row.email || '',
    nationality: row.nationality || '', visits: visitsByGuest.get(row.guest_id) || 0,
    type: 'عادي',
  }))
  ok(res, rows, 'Guests retrieved', 200, result.meta)
})

app.post('/api/guests', async (req, res) => {
  requireFields(req.body, ['name', 'phone'])
  if (typeof req.body.name !== 'string' || typeof req.body.phone !== 'string')
    return res.status(400).json({ success: false, message: 'Guest name and phone must be text', data: null })
  const parts = String(req.body.name || '').trim().split(/\s+/)
  if (!parts[0] || !req.body.phone) return res.status(400).json({ success: false, message: 'Guest name and phone are required', data: null })
  const firstName = parts.shift()
  const lastName = parts.join(' ') || '.'
  const result = await db.prepare('INSERT INTO guests (first_name, last_name, email, phone, nationality) VALUES (?, ?, ?, ?, ?)')
    .run(firstName, lastName, req.body.email || null, req.body.phone, req.body.nationality || null)
  ok(res, { id: `GST-${String(result.lastInsertRowid).padStart(4, '0')}`, guestId: result.lastInsertRowid, name: `${firstName} ${lastName === '.' ? '' : lastName}`.trim(), phone: req.body.phone, email: req.body.email || '', nationality: req.body.nationality || '', visits: 0, type: req.body.type || 'عادي' }, 'Guest created', 201)
})

app.put('/api/guests/:id', async (req, res) => {
  const id = asGuestInt(req.params.id)
  await requireRecord('guests', 'guest_id', id, 'Guest')
  requireFields(req.body, ['name', 'phone'])
  if (typeof req.body.name !== 'string' || typeof req.body.phone !== 'string')
    return res.status(400).json({ success: false, message: 'Guest name and phone must be text', data: null })
  const parts = String(req.body.name || '').trim().split(/\s+/)
  await db.prepare('UPDATE guests SET first_name = ?, last_name = ?, email = ?, phone = ?, nationality = ? WHERE guest_id = ?')
    .run(parts.shift() || '', parts.join(' ') || '.', req.body.email || null, req.body.phone, req.body.nationality || null, id)
  ok(res, { id: `GST-${String(id).padStart(4, '0')}`, guestId: id, name: req.body.name, phone: req.body.phone, email: req.body.email || '', nationality: req.body.nationality || '', visits: req.body.visits || 0, type: req.body.type || 'عادي' }, 'Guest updated')
})

app.delete('/api/guests/:id', authorize('manager'), async (req, res) => {
  const id = asGuestInt(req.params.id)
  await requireRecord('guests', 'guest_id', id, 'Guest')
  await db.prepare('DELETE FROM guests WHERE guest_id = ?').run(id)
  ok(res, { id: req.params.id })
})

app.use('/api/rooms', authenticate)
app.get('/api/rooms', async (req, res) => {
  const rows = await db.prepare(`WITH upcoming_reservations AS (
      SELECT r.room_id, r.reservation_status, r.check_in, r.check_out,
        g.first_name || ' ' || CASE WHEN g.last_name = '.' THEN '' ELSE g.last_name END AS guest_name,
        ROW_NUMBER() OVER (
          PARTITION BY r.room_id
          ORDER BY CASE WHEN r.reservation_status = 'checked_in' AND date('now') >= r.check_in THEN 0 ELSE 1 END,
            r.check_in
        ) AS position
      FROM reservations r
      JOIN guests g ON g.guest_id = r.guest_id
      WHERE r.reservation_status IN ('pending', 'confirmed', 'checked_in')
        AND r.check_out > date('now')
    )
    SELECT rm.*, rt.type_name, rt.base_price, rt.capacity,
      upcoming_reservations.reservation_status AS booking_status,
      upcoming_reservations.check_in AS booking_check_in,
      upcoming_reservations.check_out AS booking_check_out,
      upcoming_reservations.guest_name AS booking_guest
    FROM rooms rm
    JOIN room_types rt ON rt.room_type_id = rm.room_type_id
    LEFT JOIN upcoming_reservations ON upcoming_reservations.room_id = rm.room_id
      AND upcoming_reservations.position = 1
    ORDER BY rm.room_id DESC`).all()
  const today = new Date().toISOString().slice(0, 10)
  const data = rows.map((row) => ({
    id: row.room_number, number: row.room_number, type: row.type_name, price: row.base_price,
    status: row.room_status === 'maintenance' ? 'صيانة'
      : row.room_status === 'cleaning' ? 'تنظيف'
        : row.booking_status === 'checked_in' && row.booking_check_in <= today && row.booking_check_out > today
          ? 'مشغولة' : row.booking_status ? 'محجوزة' : 'متاحة',
    operationalStatus: row.room_status === 'active' ? 'متاحة' : row.room_status === 'cleaning' ? 'تنظيف' : 'صيانة',
    guestName: row.booking_guest || '',
    facilities: '', image: '', roomId: row.room_id,
  }))
  ok(res, data)
})

const roomStatusToEnglish = { 'متاحة': 'active', 'صيانة': 'maintenance', 'تنظيف': 'cleaning' }

app.post('/api/rooms', authorize('manager'), async (req, res) => {
  requireFields(req.body, ['number', 'type'])
  const type = await db.prepare('SELECT * FROM room_types WHERE type_name = ?').get(req.body.type)
  if (!type) return res.status(400).json({ success: false, message: 'Create a room type first', data: null })
  const status = roomStatusToEnglish[req.body.status || 'متاحة']
  if (!status) return res.status(400).json({ success: false, message: 'Invalid room status', data: null })
  const result = await db.prepare('INSERT INTO rooms (room_number, room_type_id, floor_number, room_status) VALUES (?, ?, ?, ?)')
    .run(String(req.body.number).trim(), type.room_type_id, 1, status)
  ok(res, { id: String(req.body.number).trim(), number: String(req.body.number).trim(), type: type.type_name, price: type.base_price, status: req.body.status || 'متاحة', facilities: req.body.facilities || '', image: req.body.image || '', roomId: result.lastInsertRowid }, 'Room created', 201)
})

app.put('/api/rooms/:id', authorize('manager'), async (req, res) => {
  requireFields(req.body, ['number', 'type'])
  const room = await db.prepare('SELECT * FROM rooms WHERE room_number = ?').get(req.params.id)
  if (!room) return res.status(404).json({ success: false, message: 'Room not found', data: null })
  const type = await db.prepare('SELECT * FROM room_types WHERE type_name = ?').get(req.body.type)
  if (!type) return res.status(400).json({ success: false, message: 'Room type not found', data: null })
  const status = roomStatusToEnglish[req.body.status || 'متاحة']
  if (!status) return res.status(400).json({ success: false, message: 'Invalid room status', data: null })
  await db.prepare('UPDATE rooms SET room_number = ?, room_type_id = ?, room_status = ? WHERE room_id = ?')
    .run(String(req.body.number).trim(), type.room_type_id, status, room.room_id)
  ok(res, { id: String(req.body.number).trim(), number: String(req.body.number).trim(), type: type.type_name, price: type.base_price, status: req.body.status || 'متاحة', facilities: req.body.facilities || '', image: req.body.image || '', roomId: room.room_id }, 'Room updated')
})

app.delete('/api/rooms/:id', authorize('manager'), async (req, res) => {
  const result = await db.prepare('DELETE FROM rooms WHERE room_number = ?').run(req.params.id)
  if (!result.changes) {
    const error = new Error('Room not found')
    error.status = 404
    throw error
  }
  ok(res, { id: req.params.id })
})

app.use('/api/employees', authenticate, authorize('manager'))
app.get('/api/employees', async (req, res) => {
  const rows = await db.prepare('SELECT * FROM employees ORDER BY employee_id DESC').all()
  ok(res, rows.map((row) => ({ id: `EMP-${row.employee_id}`, employeeId: row.employee_id, name: `${row.first_name} ${row.last_name}`, role: row.job_title, department: '', phone: row.phone, email: row.email, salary: row.salary })))
})

app.post('/api/employees', async (req, res) => {
  requireFields(req.body, ['name', 'email', 'phone', 'role', 'salary'])
  if (typeof req.body.name !== 'string' || typeof req.body.email !== 'string'
    || typeof req.body.phone !== 'string' || typeof req.body.role !== 'string') {
    return res.status(400).json({ success: false, message: 'Employee text fields are invalid', data: null })
  }
  const parts = String(req.body.name || '').trim().split(/\s+/)
  if (!parts.length || !req.body.email || !req.body.phone) return res.status(400).json({ success: false, message: 'Name, email and phone are required', data: null })
  const salary = numericField(req.body.salary, 'salary')
  const result = await db.prepare('INSERT INTO employees (first_name, last_name, email, phone, job_title, salary, hire_date) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(parts.shift(), parts.join(' ') || '.', req.body.email, req.body.phone, req.body.role, salary, new Date().toISOString().slice(0, 10))
  ok(res, { id: `EMP-${result.lastInsertRowid}`, employeeId: result.lastInsertRowid, name: req.body.name, role: req.body.role, department: req.body.department || '', phone: req.body.phone, email: req.body.email, salary }, 'Employee created', 201)
})

app.put('/api/employees/:id', async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('employees', 'employee_id', id, 'Employee')
  requireFields(req.body, ['name', 'email', 'phone', 'role', 'salary'])
  if (typeof req.body.name !== 'string' || typeof req.body.email !== 'string'
    || typeof req.body.phone !== 'string' || typeof req.body.role !== 'string') {
    return res.status(400).json({ success: false, message: 'Employee text fields are invalid', data: null })
  }
  const parts = String(req.body.name || '').trim().split(/\s+/)
  const salary = numericField(req.body.salary, 'salary')
  await db.prepare('UPDATE employees SET first_name = ?, last_name = ?, email = ?, phone = ?, job_title = ?, salary = ? WHERE employee_id = ?')
    .run(parts.shift() || '', parts.join(' ') || '.', req.body.email, req.body.phone, req.body.role, salary, id)
  ok(res, { id: `EMP-${id}`, employeeId: id, name: req.body.name, role: req.body.role, department: req.body.department || '', phone: req.body.phone, email: req.body.email, salary }, 'Employee updated')
})

app.delete('/api/employees/:id', async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('employees', 'employee_id', id, 'Employee')
  await db.transaction(async (transaction) => {
    await transaction.prepare('UPDATE users SET employee_id = NULL WHERE employee_id = ?').run(id)
    await transaction.prepare('UPDATE reservations SET employee_id = NULL WHERE employee_id = ?').run(id)
    await transaction.prepare('DELETE FROM employees WHERE employee_id = ?').run(id)
  })
  ok(res, { id: req.params.id })
})

app.use('/api/services', authenticate)
app.get('/api/services', async (req, res) => {
  const rows = await db.prepare('SELECT * FROM services ORDER BY service_id DESC').all()
  ok(res, rows.map((row) => ({ id: `SRV-${row.service_id}`, serviceId: row.service_id, name: row.service_name, description: row.description || '', category: 'خدمات الفندق', price: row.service_price, image: '' })))
})

app.post('/api/services', authorize('manager'), async (req, res) => {
  requireFields(req.body, ['name', 'price'])
  if (typeof req.body.name !== 'string' || !req.body.name.trim())
    return res.status(400).json({ success: false, message: 'Service name is required', data: null })
  const price = numericField(req.body.price, 'price')
  const result = await db.prepare('INSERT INTO services (service_name, description, service_price) VALUES (?, ?, ?)')
    .run(req.body.name.trim(), req.body.description || null, price)
  ok(res, { id: `SRV-${result.lastInsertRowid}`, serviceId: result.lastInsertRowid, name: req.body.name, description: req.body.description || '', category: req.body.category || 'خدمات الفندق', price: Number(req.body.price || 0), image: req.body.image || '' }, 'Service created', 201)
})

app.put('/api/services/:id', authorize('manager'), async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('services', 'service_id', id, 'Service')
  requireFields(req.body, ['name', 'price'])
  if (typeof req.body.name !== 'string' || !req.body.name.trim())
    return res.status(400).json({ success: false, message: 'Service name is required', data: null })
  const price = numericField(req.body.price, 'price')
  await db.prepare('UPDATE services SET service_name = ?, description = ?, service_price = ? WHERE service_id = ?')
    .run(req.body.name.trim(), req.body.description || null, price, id)
  ok(res, { id: `SRV-${id}`, serviceId: id, name: req.body.name, description: req.body.description || '', category: req.body.category || 'خدمات الفندق', price: Number(req.body.price || 0), image: req.body.image || '' }, 'Service updated')
})

app.delete('/api/services/:id', authorize('manager'), async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('services', 'service_id', id, 'Service')
  await db.prepare('DELETE FROM services WHERE service_id = ?').run(id)
  ok(res, { id: req.params.id })
})

const statusToEnglish = { 'قادم': 'pending', 'مؤكد': 'confirmed', 'مقيم حالياً': 'checked_in', 'مكتمل': 'checked_out', 'ملغي': 'cancelled' }
const statusToArabic = { pending: 'قادم', confirmed: 'مؤكد', checked_in: 'مقيم حالياً', checked_out: 'مكتمل', cancelled: 'ملغي' }

app.use('/api/reservations', authenticate)
const normalizeGuestName = (value) => String(value || '').trim().replace(/\s+/g, ' ')
const isValidCalendarDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}
const validateStay = ({ checkIn, checkOut, status }) => {
  if (!isValidCalendarDate(checkIn) || !isValidCalendarDate(checkOut) || checkOut <= checkIn) {
    const error = new Error('تاريخ الوصول أو المغادرة غير صالح، ويجب أن تكون المغادرة بعد الوصول')
    error.status = 400
    throw error
  }
  if (!Object.hasOwn(statusToEnglish, status)) {
    const error = new Error('حالة الحجز غير صحيحة')
    error.status = 400
    throw error
  }
}

const resolveReservationGuest = async ({ guest, guestPhone, guestEmail, nationality, status }, fallbackGuestId, database = db) => {
  const name = normalizeGuestName(guest)
  let existing = await database.prepare(`SELECT * FROM guests
    WHERE lower(trim(first_name || ' ' || last_name)) = lower(?)
    ORDER BY guest_id LIMIT 1`).get(name)
  if (!existing && fallbackGuestId) {
    const fallback = await database.prepare('SELECT * FROM guests WHERE guest_id = ?').get(fallbackGuestId)
    if (fallback && normalizeGuestName(`${fallback.first_name} ${fallback.last_name}`) === name) existing = fallback
  }

  const phone = String(guestPhone || '').trim()
  if (existing) {
    if (phone) {
      const phoneOwner = await database.prepare('SELECT guest_id FROM guests WHERE phone = ?').get(phone)
      if (phoneOwner && phoneOwner.guest_id !== existing.guest_id) {
        const error = new Error('رقم الهاتف مسجل لنزيل آخر')
        error.status = 409
        throw error
      }
    }
    return existing
  }

  if (status === 'مقيم حالياً') {
    const error = new Error('للنزيل المقيم، ابحث عن ملفه واختره من قائمة النزلاء المسجلين')
    error.status = 400
    throw error
  }

  if (!phone) {
    const error = new Error('أدخل رقم هاتف النزيل الجديد أو اختر نزيلاً مسجلاً')
    error.status = 400
    throw error
  }
  const phoneOwner = await database.prepare('SELECT * FROM guests WHERE phone = ?').get(phone)
  if (phoneOwner) {
    const error = new Error('رقم الهاتف مسجل باسم نزيل آخر؛ اختر ملفه من قائمة النزلاء')
    error.status = 409
    throw error
  }

  const parts = name.split(' ')
  const result = await database.prepare(`INSERT INTO guests
    (first_name, last_name, phone, email, nationality)
    VALUES (?, ?, ?, ?, ?)`).run(
    parts[0],
    parts.slice(1).join(' ') || '.',
    phone,
    guestEmail || null,
    nationality || null,
  )
  return database.prepare('SELECT * FROM guests WHERE guest_id = ?').get(result.lastInsertRowid)
}

const getReservationRecord = async (reservationId, database = db) => {
  const row = await database.prepare(`SELECT r.*, g.first_name, g.last_name, g.phone, rm.room_number, rd.total_amount
    FROM reservations r
    JOIN guests g ON g.guest_id = r.guest_id
    JOIN rooms rm ON rm.room_id = r.room_id
    LEFT JOIN reservation_details rd ON rd.reservation_id = r.reservation_id
    WHERE r.reservation_id = ?`).get(reservationId)
  return {
    id: `RES-${row.reservation_id}`,
    reservationId: row.reservation_id,
    guest: `${row.first_name} ${row.last_name}`.trim(),
    room: row.room_number,
    checkIn: row.check_in,
    checkOut: row.check_out,
    amount: row.total_amount,
    nightlyRate: row.nightly_rate,
    numberOfGuests: row.number_of_guests,
    status: statusToArabic[row.reservation_status],
    phone: row.phone,
    guestPhone: row.phone,
    payment: row.reservation_status === 'cancelled' ? 'مسترد' : 'بانتظار الدفع',
  }
}

const getBookingRoom = async (roomNumber, database = db) => {
  const room = await database.prepare(`SELECT r.room_id, r.room_number, r.room_status, rt.capacity, rt.base_price
    FROM rooms r JOIN room_types rt ON rt.room_type_id = r.room_type_id
    WHERE r.room_number = ?`).get(String(roomNumber).trim())
  if (!room) {
    const error = new Error('رقم الغرفة غير موجود')
    error.status = 404
    throw error
  }
  if (room.room_status !== 'active') {
    const error = new Error('الغرفة غير جاهزة للحجز بسبب الصيانة أو التنظيف')
    error.status = 409
    throw error
  }
  return room
}

const getBookingValues = (body, room) => {
  const numberOfGuests = Number(body.numberOfGuests ?? 1)
  if (!Number.isInteger(numberOfGuests) || numberOfGuests < 1) {
    const error = new Error('عدد النزلاء يجب أن يكون رقماً صحيحاً أكبر من صفر')
    error.status = 400
    throw error
  }
  if (numberOfGuests > room.capacity) {
    const error = new Error(`سعة الغرفة القصوى ${room.capacity} نزلاء`)
    error.status = 400
    throw error
  }

  const rate = Number(body.nightlyRate ?? body.amount ?? room.base_price)
  if (!Number.isFinite(rate) || rate < 0) {
    const error = new Error('سعر الليلة غير صحيح')
    error.status = 400
    throw error
  }
  return { numberOfGuests, rate }
}

async function createReservation(body, user) {
  validateStay(body)
  const room = await getBookingRoom(body.room)
  const { numberOfGuests, rate } = getBookingValues(body, room)
  return db.transaction(async (transaction) => {
    if (statusToEnglish[body.status] !== 'cancelled') {
      const conflict = await transaction.prepare(`SELECT 1 FROM reservations
        WHERE room_id = ?
          AND reservation_status <> 'cancelled'
          AND check_in < ?
          AND check_out > ?
        LIMIT 1`).get(room.room_id, body.checkOut, body.checkIn)
      if (conflict) {
        const error = new Error('This room is already reserved during these dates')
        error.status = 409
        throw error
      }
    }
    const guest = await resolveReservationGuest(body, undefined, transaction)
    const result = await transaction.prepare(`INSERT INTO reservations
      (guest_id, room_id, employee_id, check_in, check_out, number_of_guests, nightly_rate, reservation_status, special_requests)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      guest.guest_id,
      room.room_id,
      user.employeeId || null,
      body.checkIn,
      body.checkOut,
      numberOfGuests,
      rate,
      statusToEnglish[body.status],
      body.specialRequests || null,
    )
    return getReservationRecord(result.lastInsertRowid, transaction)
  })
}

async function updateReservation(reservationId, body) {
  validateStay(body)
  const current = await db.prepare('SELECT * FROM reservations WHERE reservation_id = ?').get(reservationId)
  if (!current) {
    const error = new Error('الحجز غير موجود')
    error.status = 404
    throw error
  }
  const room = await getBookingRoom(body.room)
  const { numberOfGuests, rate } = getBookingValues(body, room)
  return db.transaction(async (transaction) => {
    if (statusToEnglish[body.status] !== 'cancelled') {
      const conflict = await transaction.prepare(`SELECT 1 FROM reservations
        WHERE room_id = ?
          AND reservation_id <> ?
          AND reservation_status <> 'cancelled'
          AND check_in < ?
          AND check_out > ?
        LIMIT 1`).get(room.room_id, reservationId, body.checkOut, body.checkIn)
      if (conflict) {
        const error = new Error('This room is already reserved during these dates')
        error.status = 409
        throw error
      }
    }
    const guest = await resolveReservationGuest(body, current.guest_id, transaction)
    await transaction.prepare(`UPDATE reservations SET guest_id = ?, room_id = ?, check_in = ?, check_out = ?,
      number_of_guests = ?, nightly_rate = ?, reservation_status = ?, special_requests = ?
      WHERE reservation_id = ?`).run(
      guest.guest_id,
      room.room_id,
      body.checkIn,
      body.checkOut,
      numberOfGuests,
      rate,
      statusToEnglish[body.status],
      body.specialRequests || null,
      reservationId,
    )
    return getReservationRecord(reservationId, transaction)
  })
}

app.get('/api/reservations', async (req, res) => {
  const rows = await db.prepare(`SELECT r.*, g.first_name, g.last_name, g.phone, rm.room_number,
    rd.total_amount
    FROM reservations r
    JOIN guests g ON g.guest_id = r.guest_id
    JOIN rooms rm ON rm.room_id = r.room_id
    LEFT JOIN reservation_details rd ON rd.reservation_id = r.reservation_id
    ORDER BY r.reservation_id DESC`).all()
  ok(res, rows.map((row) => ({
    id: `RES-${row.reservation_id}`, reservationId: row.reservation_id,
    guest: `${row.first_name} ${row.last_name}`, room: row.room_number, checkIn: row.check_in,
    checkOut: row.check_out, amount: row.total_amount ?? row.nightly_rate,
    nightlyRate: row.nightly_rate, numberOfGuests: row.number_of_guests, guestPhone: row.phone,
    status: statusToArabic[row.reservation_status] || row.reservation_status,
    phone: row.phone || '', payment: row.reservation_status === 'cancelled' ? 'مسترد' : 'بانتظار الدفع',
  })))
})

app.post('/api/reservations', async (req, res) => {
  requireFields(req.body, ['guest', 'room', 'checkIn', 'checkOut', 'status'])
  const reservation = await createReservation(req.body, req.user)
  ok(res, reservation, 'Reservation created', 201)
})

app.put('/api/reservations/:id', async (req, res) => {
  requireFields(req.body, ['guest', 'room', 'checkIn', 'checkOut', 'status'])
  const id = asInt(req.params.id)
  const reservation = await updateReservation(id, req.body)
  ok(res, reservation, 'Reservation updated')
})

app.delete('/api/reservations/:id', async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('reservations', 'reservation_id', id, 'Reservation')
  await db.prepare('DELETE FROM reservations WHERE reservation_id = ?').run(id)
  ok(res, { id: req.params.id })
})

app.use('/api/payments', authenticate, authorize('manager'))
app.get('/api/payments', async (req, res) => {
  const rows = await db.prepare(`SELECT p.*, r.reservation_id, g.first_name, g.last_name
    FROM payments p JOIN reservations r ON r.reservation_id = p.reservation_id
    JOIN guests g ON g.guest_id = r.guest_id ORDER BY p.payment_id DESC`).all()
  const method = { cash: 'نقداً', credit_card: 'بطاقة ائتمانية', debit_card: 'مدى', bank_transfer: 'تحويل بنكي', online: 'بطاقة ائتمانية' }
  const status = { pending: 'معلق', completed: 'مكتمل', failed: 'معلق', refunded: 'مسترد' }
  ok(res, rows.map((row) => ({ id: `PAY-${row.payment_id}`, paymentId: row.payment_id, reservation: `RES-${row.reservation_id}`, guest: `${row.first_name} ${row.last_name}`, method: method[row.payment_method] || row.payment_method, amount: row.amount, date: String(row.payment_date).slice(0, 10), status: status[row.payment_status] || row.payment_status })))
})

app.post('/api/payments', async (req, res) => {
  requireFields(req.body, ['reservation', 'method', 'amount', 'status'])
  const reservationMatch = /^(?:RES-)?([1-9]\d*)$/i.exec(String(req.body.reservation || '').trim())
  if (!reservationMatch) return res.status(400).json({ success: false, message: 'Invalid reservation identifier', data: null })
  const reservationId = Number(reservationMatch[1])
  await requireRecord('reservations', 'reservation_id', reservationId, 'Reservation')
  const methodMap = { 'نقداً': 'cash', 'بطاقة ائتمانية': 'credit_card', 'مدى': 'debit_card', 'تحويل بنكي': 'bank_transfer' }
  const statusMap = { 'معلق': 'pending', 'مكتمل': 'completed', 'مسترد': 'refunded' }
  if (!methodMap[req.body.method] || !statusMap[req.body.status])
    return res.status(400).json({ success: false, message: 'Invalid payment method or status', data: null })
  const amount = numericField(req.body.amount, 'amount', { minimum: Number.EPSILON })
  const paymentDate = req.body.date || new Date().toISOString().slice(0, 10)
  if (!isValidCalendarDate(paymentDate))
    return res.status(400).json({ success: false, message: 'Invalid payment date', data: null })
  const result = await db.prepare('INSERT INTO payments (reservation_id, amount, payment_method, payment_status, payment_date) VALUES (?, ?, ?, ?, ?)')
    .run(reservationId, amount, methodMap[req.body.method], statusMap[req.body.status], paymentDate)
  ok(res, { id: `PAY-${result.lastInsertRowid}`, paymentId: result.lastInsertRowid, reservation: `RES-${reservationId}`, guest: req.body.guest || '', method: req.body.method, amount, date: paymentDate, status: req.body.status }, 'Payment created', 201)
})

app.put('/api/payments/:id', async (req, res) => {
  requireFields(req.body, ['reservation', 'method', 'amount', 'status'])
  const id = asInt(req.params.id)
  await requireRecord('payments', 'payment_id', id, 'Payment')
  const methodMap = { 'نقداً': 'cash', 'بطاقة ائتمانية': 'credit_card', 'مدى': 'debit_card', 'تحويل بنكي': 'bank_transfer' }
  const statusMap = { 'معلق': 'pending', 'مكتمل': 'completed', 'مسترد': 'refunded' }
  const reservationMatch = /^(?:RES-)?([1-9]\d*)$/i.exec(String(req.body.reservation || '').trim())
  if (!reservationMatch) return res.status(400).json({ success: false, message: 'Invalid reservation identifier', data: null })
  const reservationId = Number(reservationMatch[1])
  await requireRecord('reservations', 'reservation_id', reservationId, 'Reservation')
  if (!methodMap[req.body.method] || !statusMap[req.body.status])
    return res.status(400).json({ success: false, message: 'Invalid payment method or status', data: null })
  const amount = numericField(req.body.amount, 'amount', { minimum: Number.EPSILON })
  const paymentDate = req.body.date || new Date().toISOString().slice(0, 10)
  if (!isValidCalendarDate(paymentDate))
    return res.status(400).json({ success: false, message: 'Invalid payment date', data: null })
  await db.prepare('UPDATE payments SET reservation_id = ?, amount = ?, payment_method = ?, payment_status = ?, payment_date = ? WHERE payment_id = ?')
    .run(reservationId, amount, methodMap[req.body.method], statusMap[req.body.status], paymentDate, id)
  ok(res, { id: `PAY-${id}`, paymentId: id, reservation: `RES-${reservationId}`, guest: req.body.guest || '', method: req.body.method, amount, date: paymentDate, status: req.body.status }, 'Payment updated')
})

app.delete('/api/payments/:id', async (req, res) => {
  const id = asInt(req.params.id)
  await requireRecord('payments', 'payment_id', id, 'Payment')
  await db.prepare('DELETE FROM payments WHERE payment_id = ?').run(id)
  ok(res, { id: req.params.id })
})

app.use('/api/availability', authenticate)
app.get('/api/availability', async (req, res) => {
  const { checkIn, checkOut } = req.query
  if (checkIn !== undefined || checkOut !== undefined) {
    if (!isValidCalendarDate(checkIn) || !isValidCalendarDate(checkOut) || checkOut <= checkIn) {
      return res.status(400).json({ success: false, message: 'تواريخ الإقامة غير صالحة', data: null })
    }
    let excludeSql = ''
    const params = [checkOut, checkIn]
    if (req.query.excludeReservationId !== undefined && req.query.excludeReservationId !== '') {
      const reservationId = asInt(req.query.excludeReservationId)
      excludeSql = 'AND booked.reservation_id <> ?'
      params.push(reservationId)
    }
    const rooms = await db.prepare(`SELECT rm.room_id, rm.room_number, rt.type_name, rt.capacity, rt.base_price
      FROM rooms rm
      JOIN room_types rt ON rt.room_type_id = rm.room_type_id
      WHERE rm.room_status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM reservations booked
          WHERE booked.room_id = rm.room_id
            AND booked.reservation_status <> 'cancelled'
            AND booked.check_in < ?
            AND booked.check_out > ?
            ${excludeSql}
        )
      ORDER BY rm.room_number`).all(...params)
    return ok(res, rooms.map((room) => ({
      id: room.room_number,
      number: room.room_number,
      type: room.type_name,
      capacity: room.capacity,
      price: room.base_price,
      status: 'متاحة',
      operationalStatus: 'متاحة',
    })))
  }
  ok(res, await db.prepare('SELECT * FROM room_availability_today').all())
})

app.use('/api/reports', authenticate, authorize('manager'))
app.get('/api/reports/summary', async (req, res) => {
  ok(res, {
    reservations: (await db.prepare('SELECT COUNT(*) AS value FROM reservations').get()).value,
    guests: (await db.prepare('SELECT COUNT(*) AS value FROM guests').get()).value,
    rooms: (await db.prepare('SELECT COUNT(*) AS value FROM rooms').get()).value,
    revenue: (await db.prepare(`SELECT COALESCE(SUM(amount), 0) AS value FROM payments WHERE payment_status = 'completed'`).get()).value,
  })
})

app.use('/api', notFound)
app.use(errorHandler)

export default app
