# Dar Al-Diyafa Backend

Express.js backend for the Dar Al-Diyafa hotel application. It uses Turso/libSQL when Turso credentials are configured; otherwise it uses a local libSQL SQLite database. Tests explicitly use an isolated local database.

## Requirements

- Node.js 20 or newer
- npm
- A Turso database and auth token for production

## Setup

```powershell
cd backend
copy .env.example .env
npm install
npm run init-db
npm start
```

The API listens on `http://localhost:5000` by default. Local startup initializes the local SQLite schema and sample data. When `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are configured, startup connects to Turso and verifies the expected tables and views without applying schema or seed SQL.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` in `frontend/.env.local` if the API is not available at `http://localhost:5000/api`. The API client appends `/api` when given an origin or accepts an origin already ending in `/api`.

## Database

- Schema: `src/database/schema.sql`
- Seeds: `src/database/seeds.sql`
- Local SQLite file: `database/database.db`
- Initialization is idempotent and does not recreate existing records.
- Foreign keys are enabled and overlap booking protection is implemented as SQLite triggers.

## Main API Routes

- `GET/POST /api/room-types`
- `PUT/DELETE /api/room-types/:id`
- `GET/POST /api/guests`
- `PUT/DELETE /api/guests/:id`
- `GET/POST /api/rooms`
- `PUT/DELETE /api/rooms/:id`
- `GET/POST /api/employees`
- `PUT/DELETE /api/employees/:id`
- `GET/POST /api/services`
- `PUT/DELETE /api/services/:id`
- `GET/POST /api/reservations`
- `PUT/DELETE /api/reservations/:id`
- `GET/POST /api/payments`
- `PUT/DELETE /api/payments/:id`
- `GET /api/availability`
- `GET /api/reports/summary`
- `GET /api/health`
- `POST /api/auth/register` (fullName, username, password, role)
- `POST /api/auth/login` (username, password)
- `GET /api/auth/me` (Bearer token)

New installations start with no user accounts. Register employees from the frontend login screen. Manager registration requires a `MANAGER_REGISTRATION_KEY` configured by the operator in `backend/.env`; provide that key out of band to authorized administrators only. Never commit the `.env` file or share the key publicly. Registration creates only user accounts; it does not delete or reset hotel data.

Production startup requires `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, a non-default `JWT_SECRET` of at least 32 characters, and an explicit, non-wildcard `CORS_ORIGIN`. `CORS_ORIGIN` may contain comma-separated exact origins. If you have Turso credentials in your local `.env`, the local server will use that cloud database too; use blank Turso values for isolated local development. Do not set Turso credentials in any `VITE_` variable.

See the project-level deployment report and instructions in [`DEPLOYMENT.md`](../DEPLOYMENT.md).

All mutations use parameterized SQL. JSON responses use:

```json
{"success": true, "message": "Operation completed successfully", "data": {}, "meta": {}}
```

## Tests

```powershell
npm test
```
