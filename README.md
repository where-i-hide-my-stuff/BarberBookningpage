# Blade & Co.

Barbershop booking website. Customers pick a service, barber, date and time slot. The database itself prevents double bookings.

## Stack
- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4 (theme tokens in `src/app/index.css`)
- UI: shadcn/ui-style components in `src/shared/ui` (Radix Slot, class-variance-authority)
- Data: TanStack Query (key factories, `queryOptions`), responses validated with Zod
- Forms: React Hook Form + Zod
- URL state: nuqs (the booking choices live in the URL, so Back, refresh and shared links work)
- Backend: Node, Hono, PostgreSQL (`server/`)
- Accounts: scrypt password hashing and database-backed session cookies (no extra auth library)

## Run it locally

You need Node 20+ and Docker (or your own PostgreSQL 14+).

```
# 1. Database (schema and sample data load automatically)
docker compose up -d

# 2. API (terminal 1)
cd server
npm install
export DATABASE_URL=postgres://bladeandco:bladeandco@localhost:5432/bladeandco
npm run dev

# 3. Website (terminal 2, from the project root)
npm install
npm run dev
```

Open the site, click "Book Now", and make a booking. Create an account to book in one click and manage your appointments.

If you set up the database before accounts existed, recreate it so the new `sessions` table is added: `docker compose down -v`, then `docker compose up -d`.

Without Docker: create a database, then run `db/schema.sql` and `db/seed.sql` with `psql -f`.

## Project structure

Feature-based, with imports flowing one way: `app` to `pages` to `features` to `entities` to `shared`.

```
src/
  app/        entry point, providers, layout, global CSS
  pages/      thin screens that compose features
  features/   booking/, auth/, my-appointments/, admin/  (components, queries, schemas; public API in index.ts)
  entities/   service/, barber/, user/  (schema + queries, reused by features and pages)
  shared/     ui/ (Button, Card, Input, Field), lib/ (format, router, cn), api/
server/       Hono API, slot logic and tests
db/           schema.sql, seed.sql
```

## Admin dashboard

Create the first admin once, from the server folder (the password comes from the environment, so it stays out of your shell history as an argument):

```
cd server
ADMIN_PASSWORD='a-long-passphrase-12+' npm run create-admin -- you@example.com "Your Name"
```
Running it for an email that already has an account promotes that account and leaves its password alone. Then log in and open `/admin`.

- **Appointments:** pick a day, see every booking with the customer's name and phone, mark completed, cancel (two clicks) or restore. A cancelled booking cannot be restored if someone has since taken its time.
- **Services:** add, edit, and hide services. Hidden ones disappear from the website but old bookings keep them.
- **Barbers:** add, edit, and hide barbers; choose which services each offers and set weekly hours. Changing hours changes the times customers can book right away.

Admin routes live under `/api/admin` and reject anonymous visitors (401) and ordinary customers (403).

## Tests
```
npm test                 # booking flow, login and register forms, my appointments, admin dashboard
cd server && npm test    # slot logic, password hashing, login limiter
```
The server also has integration tests that run against a real database. They are skipped unless `DATABASE_URL` is set (and the schema and seed are loaded):
```
cd server
DATABASE_URL=postgres://bladeandco:bladeandco@localhost:5432/bladeandco npm test
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/services` | Active services with price and duration |
| GET | `/api/barbers?serviceId=` | Barbers who offer a service |
| GET | `/api/slots?barberId=&serviceId=&date=YYYY-MM-DD` | Free time slots for that day |
| POST | `/api/appointments` | Book a slot (guests give name and phone; signed-in customers do not) |
| POST | `/api/auth/register` | Create an account and sign in |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | The signed-in user, or `{"user": null}` |
| GET | `/api/appointments/mine` | The signed-in customer's appointments |
| * | `/api/admin/...` | Admin only: appointments by day and status, services, barbers with hours |
| POST | `/api/appointments/:id/cancel` | Cancel one of your own future appointments |

The server only accepts start times it would itself offer, and the `no_double_booking` constraint in `db/schema.sql` rejects overlapping bookings even if two people book at the same instant. The shop timezone is set with `SHOP_TIMEZONE` (default `Asia/Beirut`).

## Pages

| Path | Page |
|---|---|
| `/` | Home with the service list |
| `/book` | 4-step booking flow (state is kept in the URL) |
| `/login`, `/register` | Account forms; `?next=` returns you to where you were |
| `/appointments` | Upcoming and past appointments, with cancel |
| `/admin` | Admin dashboard (admins only) |

## Security notes
- Passwords are hashed with scrypt and a random salt per user; the plain password is never stored or logged.
- The session cookie is `HttpOnly` and `SameSite=Lax`, and it is `Secure` when `NODE_ENV=production`. The database stores only a SHA-256 hash of the token, so a leaked database does not leak usable sessions. Sessions last 30 days and end on logout.
- Login gives the same message for an unknown email and a wrong password, and locks an email for 15 minutes after 10 failed attempts (kept in memory, so it resets on server restart).
- A customer can only see and cancel their own appointments; someone else's id looks like a missing one.
- Production still needs HTTPS in front of the API.

## Data model
```
users 1 ---- 0..1 barbers
users 1 ---- * appointments        (guest bookings have no user yet)
barbers 1 ---- * appointments
services 1 ---- * appointments
barbers * ---- * services          (barber_services)
barbers 1 ---- * working_hours
appointments 1 ---- 0..1 reviews
barbers 1 ---- * gallery_items
```

## Roadmap
- [x] Theme, database, home page
- [x] API and booking flow
- [x] Login, register, "My Appointments" (view and cancel)
- [x] Admin dashboard
- [ ] Services, Barbers and Gallery pages, reviews
- [ ] Confirmation by WhatsApp or email

Design rules are in `docs/THEME.md`.
