# Blade & Co.

Barbershop booking website. Customers pick a service, barber, date and time slot. The database itself prevents double bookings.

## Stack
- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4 (theme tokens in `src/index.css`)
- Backend: Node, Hono, PostgreSQL (`server/`)
- Validation: Zod on both sides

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

Open the site, click "Book now", and make a booking.

Without Docker: create a database, then run `db/schema.sql` and `db/seed.sql` with `psql -f`.

## Tests
```
cd server && npm test
```
Covers the time-slot logic: working hours, service length, existing bookings, past times, and winter/summer time.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/services` | Active services with price and duration |
| GET | `/api/barbers?serviceId=` | Barbers who offer a service |
| GET | `/api/slots?barberId=&serviceId=&date=YYYY-MM-DD` | Free time slots for that day |
| POST | `/api/appointments` | Book a slot (guest name and phone) |

The server only accepts start times it would itself offer, and the `no_double_booking` constraint in `db/schema.sql` rejects overlapping bookings even if two people book at the same instant. The shop timezone is set with `SHOP_TIMEZONE` (default `Asia/Beirut`).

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
- [ ] Login, register, "My Appointments" (view and cancel)
- [ ] Admin dashboard
- [ ] Services, Barbers and Gallery pages, reviews
- [ ] Confirmation by WhatsApp or email

Design rules are in `docs/THEME.md`.
