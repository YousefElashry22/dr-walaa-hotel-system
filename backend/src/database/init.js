import fs from 'node:fs'
import { config } from '../config/environment.js'
import { openDatabase, schemaPath } from '../config/database.js'

export async function initializeDatabase() {
  const db = await openDatabase(config)
  if (!config.databaseUrl) {
    await db.executeMultiple(fs.readFileSync(schemaPath(), 'utf8'))
    const seedsPath = new URL('./seeds.sql', import.meta.url)
    await db.executeMultiple(fs.readFileSync(seedsPath, 'utf8'))
  }
  const expectedObjects = [
    'employees', 'guests', 'payments', 'reservation_services', 'reservations',
    'room_types', 'rooms', 'services', 'users', 'payment_summary',
    'reservation_details', 'room_availability_today',
  ]
  const placeholders = expectedObjects.map(() => '?').join(', ')
  const result = await db.prepare(
    `SELECT name FROM sqlite_master WHERE name IN (${placeholders})`,
  ).all(...expectedObjects)
  const existingObjects = new Set(result.map((row) => row.name))
  const missingObjects = expectedObjects.filter((name) => !existingObjects.has(name))
  if (missingObjects.length) {
    await db.close()
    throw new Error(`Database is missing required tables or views: ${missingObjects.join(', ')}`)
  }
  return db
}

if (process.argv[1]?.endsWith('init.js')) {
  initializeDatabase().then(() => {
    console.log(config.databaseUrl ? 'Connected to Turso database' : `Database initialized at ${config.dbPath}`)
  }).catch((error) => {
    console.error('Database initialization failed', error)
    process.exitCode = 1
  })
}
