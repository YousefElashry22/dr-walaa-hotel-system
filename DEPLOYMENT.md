# Dar Al-Diyafa deployment report

## Architecture reviewed

- Frontend: React 18, Vite 6, React Router 6 and Axios, in `frontend/`.
- Backend: Node.js 20+, Express 4, JWT authentication and bcrypt password hashes, in `backend/`.
- Database before this change: local SQLite accessed synchronously through `better-sqlite3`; schema and seed scripts were run at API startup.
- Database after this change: the official `@libsql/client` is used for Turso and local SQLite. Configured Turso credentials select Turso even in development; tests explicitly use an isolated local database. The API retains its existing `/api` paths and JSON shapes, with asynchronous queries and transactional reservation writes.
- Existing authorization remains JWT-based: employee and manager roles; employee and payment records are manager-only. JWTs remain in browser localStorage as before.
- Tables and views required at startup: `employees`, `guests`, `payments`, `reservation_services`, `reservations`, `room_types`, `rooms`, `services`, `users`, `payment_summary`, `reservation_details`, and `room_availability_today`.

## Issues addressed

- Removed production dependence on native `better-sqlite3`, which can complicate Render builds, and added Turso’s libSQL client.
- Prevented production startup from executing schema or seed scripts against the populated database. Startup now performs read-only object checks and fails clearly if an expected table or view is missing.
- Converted all SQL route handlers to asynchronous operations and preserved reservation atomicity with libSQL transactions and overlap checks.
- Made production secrets and exact CORS origins mandatory; the Turso token is only read by the backend.
- Removed the production frontend's localhost fallback, documented `VITE_API_URL`, and added Vercel SPA rewrites.
- Added request/status/duration logging without request bodies, passwords, tokens, or query strings.
- Added Render service configuration and environment-variable templates.
- Removed the unused Zod dependency after the production dependency audit identified a high-severity issue in its installed version.

## API reference

All successful responses retain the existing envelope:

```json
{"success":true,"message":"Operation completed successfully","data":{},"meta":{}}
```

Health and authentication:

- `GET /api/health` — verifies the database connection.
- `POST /api/auth/register` — create an employee account; manager registration additionally requires `managerRegistrationKey`.
- `POST /api/auth/login` — exchange username/password for an 8-hour JWT.
- `GET /api/auth/me` — current user; requires `Authorization: Bearer <token>`.

All hotel data routes require that bearer token unless noted. Mutating manager-only routes require a manager role.

- Room types: `GET/POST /api/room-types`; `PUT/DELETE /api/room-types/:id`.
- Guests: `GET/POST /api/guests`; `PUT/DELETE /api/guests/:id`.
- Rooms: `GET/POST /api/rooms`; `PUT/DELETE /api/rooms/:id`.
- Employees (manager): `GET/POST /api/employees`; `PUT/DELETE /api/employees/:id`.
- Services: `GET/POST /api/services`; `PUT/DELETE /api/services/:id`.
- Reservations: `GET/POST /api/reservations`; `PUT/DELETE /api/reservations/:id`.
- Payments (manager): `GET/POST /api/payments`; `PUT/DELETE /api/payments/:id`.
- Availability: `GET /api/availability`, optionally with `checkIn`, `checkOut`, and `excludeReservationId`.
- Reports (manager): `GET /api/reports/summary`.

Existing request field names and Arabic display values are unchanged; consult the frontend forms and route handlers for each endpoint’s required fields. List endpoints retain `search`, `page`, `limit`, `sort`, and `order` where previously supported.

## Render deployment

1. Push this project to a Git provider and create a Render **Web Service** from that repository.
2. Set the service root directory to `backend` (or use the included `render.yaml` Blueprint configuration).
3. Use build command `npm install` and start command `npm start`. Render supplies `PORT`.
4. Configure these service environment variables in Render:
   - `NODE_ENV=production`
   - `TURSO_DATABASE_URL` — the existing database URL.
   - `TURSO_AUTH_TOKEN` — a newly generated Turso token.
   - `JWT_SECRET` — a unique random secret with at least 32 characters.
   - `CORS_ORIGIN` — the exact Vercel site origin, e.g. `https://myproject.vercel.app` (no path or trailing slash).
   - `MANAGER_REGISTRATION_KEY` — a strong, private key for manager registration.
5. Deploy and verify `https://myproject-api.onrender.com/api/health` returns HTTP 200 and `data.database` is `connected`. Startup also checks the required tables/views, but does not mutate them.

Do not run `npm run init-db` against the Turso database. It is intended for local development only.

## Vercel deployment

1. Import the repository into Vercel and set the project root directory to `frontend`.
2. Use build command `npm run build` and output directory `dist`.
3. Set `VITE_API_URL=https://myproject-api.onrender.com` in the Vercel project environment for Production (and Preview if desired).
4. Deploy and test login plus a protected read-only page. The included `frontend/vercel.json` supports SPA deep links.

The deployment hostnames in this guide are expected values, not verified live services. Update the origins and frontend API URL if the actual assigned deployment domains differ.

## Local development and tests

Backend: `cd backend; npm install; copy .env.example .env; npm run init-db; npm start`.

Frontend: `cd frontend; npm install; copy .env.example .env.local; npm run dev`.

Tests use a unique temporary local database and explicitly disable Turso credentials; they do not depend on or mutate the cloud database. Do not put backend secrets in frontend environment variables. `.env` files are ignored by Git; commit only the `.env.example` templates.

## Verification report and remaining work

- Backend automated integration tests: 17 passed.
- Local backend startup and `/api/health` smoke test against a fresh temporary SQLite database: passed.
- Frontend production build: passed; Vite reports the existing large JavaScript chunk warning (~804 kB).
- Production dependency audit: `npm audit --omit=dev` reports zero vulnerabilities. The full audit still reports three development-tool advisories (Vitest/tinypool); npm's suggested fix requires a Vitest major-version upgrade, so it was not applied without compatibility testing.
- The configured Turso connection and required table/view check succeeded once during a non-mutating startup probe. No DDL, seed scripts, or business-data writes were run against Turso. A live Render/Vercel deployment and complete cloud end-to-end test remain unverified and require platform account access.
- Before production, confirm the imported database includes the required foreign-key constraints, indexes, and reservation booking triggers. Startup validates table/view names only; it intentionally does not alter or reset the existing database.
- Rotate the Turso auth token that was already configured in the workspace before deployment.
