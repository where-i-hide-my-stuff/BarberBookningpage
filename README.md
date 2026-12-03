# Blade & Co.

Barbershop booking website. Customers pick a service, barber, date and time slot; the database prevents double bookings.

## Stack
- React 19 + TypeScript + Vite
- Tailwind CSS v4 (theme tokens in `src/index.css`)
- PostgreSQL (schema in `db/schema.sql`)

## Run the site
```
npm install
npm run dev
```

## Set up the database
```
createdb bladeandco
psql -d bladeandco -f db/schema.sql
psql -d bladeandco -f db/seed.sql
```

## Data model
```
users 1 ---- 0..1 barbers
users 1 ---- * appointments
barbers 1 ---- * appointments
services 1 ---- * appointments
barbers * ---- * services   (barber_services)
barbers 1 ---- * working_hours
appointments 1 ---- 0..1 reviews
barbers 1 ---- * gallery_items
```

## Next steps
Booking flow, API layer, auth, admin pages. See `docs/THEME.md` for the design rules.
