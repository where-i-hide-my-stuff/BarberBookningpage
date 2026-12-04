-- Blade & Co. database schema (PostgreSQL 14+)
-- Run: psql -d bladeandco -f db/schema.sql

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE user_role AS ENUM ('customer', 'admin');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    phone         VARCHAR(30),
    password_hash VARCHAR(255) NOT NULL,
    role          user_role NOT NULL DEFAULT 'customer',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Login sessions. Only a SHA-256 hash of the cookie token is stored, so a leaked
-- database does not leak usable sessions.
CREATE TABLE sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE barbers (
    id        SERIAL PRIMARY KEY,
    user_id   INT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    name      VARCHAR(100) NOT NULL,
    bio       TEXT,
    photo_url VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE services (
    id               SERIAL PRIMARY KEY,
    name             VARCHAR(100) NOT NULL,
    description      TEXT,
    price            NUMERIC(8,2) NOT NULL CHECK (price >= 0),
    duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
    is_active        BOOLEAN NOT NULL DEFAULT TRUE
);

-- Which barber offers which service (many-to-many)
CREATE TABLE barber_services (
    barber_id  INT NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
    service_id INT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    PRIMARY KEY (barber_id, service_id)
);

-- Weekly availability. day_of_week: 0 = Sunday ... 6 = Saturday
CREATE TABLE working_hours (
    id          SERIAL PRIMARY KEY,
    barber_id   INT NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time  TIME NOT NULL,
    end_time    TIME NOT NULL,
    CHECK (end_time > start_time)
);

CREATE TABLE appointments (
    id          SERIAL PRIMARY KEY,
    customer_id INT REFERENCES users(id),          -- NULL for guest bookings
    guest_name  VARCHAR(100),
    guest_phone VARCHAR(30),
    barber_id   INT NOT NULL REFERENCES barbers(id),
    service_id  INT NOT NULL REFERENCES services(id),
    starts_at   TIMESTAMPTZ NOT NULL,
    ends_at     TIMESTAMPTZ NOT NULL,
    status      appointment_status NOT NULL DEFAULT 'pending',
    notes       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at),
    CHECK (customer_id IS NOT NULL OR (guest_name IS NOT NULL AND guest_phone IS NOT NULL)),
    -- The database itself refuses double bookings for the same barber.
    -- Cancelled appointments do not block the slot.
    CONSTRAINT no_double_booking EXCLUDE USING gist (
        barber_id WITH =,
        tstzrange(starts_at, ends_at) WITH &&
    ) WHERE (status <> 'cancelled')
);

-- One review per appointment, only after it exists
CREATE TABLE reviews (
    id             SERIAL PRIMARY KEY,
    appointment_id INT NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    rating         SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment        TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gallery_items (
    id         SERIAL PRIMARY KEY,
    barber_id  INT REFERENCES barbers(id) ON DELETE SET NULL,
    image_url  VARCHAR(255) NOT NULL,
    caption    VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_appointments_customer ON appointments(customer_id);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_appointments_barber_time ON appointments(barber_id, starts_at);
CREATE INDEX idx_working_hours_barber ON working_hours(barber_id);
