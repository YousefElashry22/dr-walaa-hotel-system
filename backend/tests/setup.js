import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'

const testDatabasePath = path.join(os.tmpdir(), `dar-al-diyafa-${process.pid}-${Date.now()}.db`)
process.env.DB_PATH = testDatabasePath
process.env.TURSO_DATABASE_URL = ''
process.env.TURSO_AUTH_TOKEN = ''
process.env.JWT_SECRET = 'test-only-jwt-secret-for-isolated-tests'
process.env.MANAGER_REGISTRATION_KEY = 'test-only-manager-registration-key'

process.on('exit', () => {
  for (const suffix of ['', '-shm', '-wal']) {
    try {
      fs.rmSync(`${testDatabasePath}${suffix}`, { force: true })
    } catch (error) {
      console.error(`Unable to remove test database file ${testDatabasePath}${suffix}`, error)
    }
  }
})
