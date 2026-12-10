import 'dotenv/config'

const isProduction = process.env.NODE_ENV === 'production'
const configuredJwtSecret = process.env.JWT_SECRET
const corsOrigins = (process.env.CORS_ORIGIN || (isProduction ? '' : 'http://localhost:5173'))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const useTurso = Boolean(process.env.TURSO_DATABASE_URL && process.env.DB_PATH !== ':memory:')

if (isProduction && (
  !configuredJwtSecret
  || configuredJwtSecret.length < 32
  || configuredJwtSecret === 'change-this-secret-in-production'
  || !corsOrigins.length
  || corsOrigins.includes('*')
  || !useTurso
  || !process.env.TURSO_AUTH_TOKEN
)) {
  throw new Error('Production requires Turso credentials, a strong JWT_SECRET, and explicit non-wildcard CORS_ORIGIN values')
}

export const config = {
  port: Number(process.env.PORT || 5000),
  databaseUrl: useTurso ? process.env.TURSO_DATABASE_URL : null,
  databaseAuthToken: useTurso ? process.env.TURSO_AUTH_TOKEN : null,
  dbPath: process.env.DB_PATH || './database/database.db',
  corsOrigins,
  jwtSecret: configuredJwtSecret || 'development-only-jwt-secret',
  managerRegistrationKey: process.env.MANAGER_REGISTRATION_KEY || '',
}
