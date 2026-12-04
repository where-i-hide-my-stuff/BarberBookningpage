# Blade & Co.

Barbershop booking website. Customers pick a service, barber, date and time slot. The database itself prevents double bookings.

## Stack
- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4 (theme tokens in `src/app/index.css`)
- UI: shadcn/ui-style components in `src/shared/ui` (Radix Slot, class-variance-authority)
- Data: TanStack Query (key factories, `queryOptions`), responses validated with Zod
- Forms: React Hook Form + Zod
- URL state: nuqs (the booking choices live in the URL, so Back, refresh and shared links work)
- Backend: Node, Hono, PostgreSQL (`server/`)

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

## Project structure

Feature-based, with imports flowing one way: `app` to `pages` to `features` to `entities` to `shared`.

```
src/
  app/        entry point, providers, layout, global CSS
  pages/      thin screens that compose features
  features/   booking/  (components, queries, schemas, URL state; public API in index.ts)
  entities/   service/, barber/  (schema + queries, reused by features and pages)
  shared/     ui/ (Button, Card, Input, Field), lib/ (format, router, cn), api/
server/       Hono API, slot logic and tests
db/           schema.sql, seed.sql
```

## Tests
```
npm test                 # booking flow: all four steps, validation, "slot just taken", shared links
cd server && npm test    # time-slot logic: hours, service length, busy times, past times, winter/summer time
```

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
