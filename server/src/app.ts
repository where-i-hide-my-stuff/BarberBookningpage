import { Hono } from "hono";
import { z } from "zod";
import type { Pool } from "pg";
import { adminRoutes } from "./admin-routes";
import { userFromRequest } from "./auth";
import { authRoutes } from "./auth-routes";
import { addDays, computeSlots, localDateOf, weekdayOf, zonedToUtc } from "./slots";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const slotsQuery = z.object({
  barberId: z.coerce.number().int().positive(),
  serviceId: z.coerce.number().int().positive(),
  date: dateSchema,
});

const bookingBody = z.object({
  serviceId: z.number().int().positive(),
  barberId: z.number().int().positive(),
  startsAt: z.string().datetime(),
  // Required only when nobody is signed in
  guestName: z.string().trim().min(2).max(100).optional(),
  guestPhone: z.string().trim().regex(/^[+0-9\s-]{7,20}$/, "Enter a valid phone number").optional(),
  notes: z.string().trim().max(500).optional(),
});

export function createApp(pool: Pool, tz: string, options: { secureCookies?: boolean } = {}) {
  const app = new Hono();
  app.route("/api/auth", authRoutes(pool, { secureCookies: options.secureCookies ?? false }));
  app.route("/api/admin", adminRoutes(pool, tz));

  /** Free slots for one barber, one service, one date. null = barber/service pair not valid. */
  async function loadSlots(barberId: number, serviceId: number, date: string) {
    const svc = await pool.query(
      `SELECT s.duration_minutes
         FROM services s
         JOIN barber_services bs ON bs.service_id = s.id
         JOIN barbers b ON b.id = bs.barber_id
        WHERE s.id = $1 AND b.id = $2 AND s.is_active AND b.is_active`,
      [serviceId, barberId],
    );
    if (svc.rowCount === 0) return null;
    const durationMin: number = svc.rows[0].duration_minutes;

    const wh = await pool.query(
      `SELECT to_char(start_time, 'HH24:MI') AS start, to_char(end_time, 'HH24:MI') AS "end"
         FROM working_hours
        WHERE barber_id = $1 AND day_of_week = $2
        ORDER BY start_time`,
      [barberId, weekdayOf(date)],
    );

    const dayStart = zonedToUtc(date, "00:00", tz);
    const dayEnd = zonedToUtc(addDays(date, 1), "00:00", tz);
    const busyRows = await pool.query(
      `SELECT starts_at, ends_at
         FROM appointments
        WHERE barber_id = $1 AND status <> 'cancelled'
          AND starts_at < $3 AND ends_at > $2`,
      [barberId, dayStart, dayEnd],
    );

    const slots = computeSlots({
      date,
      windows: wh.rows,
      durationMin,
      busy: busyRows.rows.map((r) => ({ start: r.starts_at, end: r.ends_at })),
      tz,
    });
    return { durationMin, slots };
  }

  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/services", async (c) => {
    const { rows } = await pool.query(
      `SELECT id, name, description, price, duration_minutes
         FROM services WHERE is_active ORDER BY price`,
    );
    return c.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        price: Number(r.price),
        durationMinutes: r.duration_minutes,
      })),
    );
  });

  app.get("/api/barbers", async (c) => {
    const serviceId = Number(c.req.query("serviceId"));
    const filter = Number.isInteger(serviceId) && serviceId > 0;
    const { rows } = await pool.query(
      `SELECT b.id, b.name, b.bio, b.photo_url
         FROM barbers b
        WHERE b.is_active
          AND ($1::int IS NULL OR EXISTS (
                SELECT 1 FROM barber_services bs
                 WHERE bs.barber_id = b.id AND bs.service_id = $1))
        ORDER BY b.name`,
      [filter ? serviceId : null],
    );
    return c.json(
      rows.map((r) => ({ id: r.id, name: r.name, bio: r.bio, photoUrl: r.photo_url })),
    );
  });

  app.get("/api/slots", async (c) => {
    const parsed = slotsQuery.safeParse(c.req.query());
    if (!parsed.success) return c.json({ error: "Invalid query", details: parsed.error.issues }, 400);
    const { barberId, serviceId, date } = parsed.data;
    const result = await loadSlots(barberId, serviceId, date);
    if (!result) return c.json({ error: "This barber does not offer that service" }, 404);
    return c.json({ timezone: tz, durationMinutes: result.durationMin, slots: result.slots });
  });

  app.post("/api/appointments", async (c) => {
    let json: unknown;
    try {
      json = await c.req.json();
    } catch {
      return c.json({ error: "Body must be JSON" }, 400);
    }
    const parsed = bookingBody.safeParse(json);
    if (!parsed.success) return c.json({ error: "Invalid booking", details: parsed.error.issues }, 400);
    const b = parsed.data;

    const user = await userFromRequest(pool, c);
    if (!user && (!b.guestName || !b.guestPhone)) {
      return c.json({ error: "Enter your name and phone number, or log in." }, 400);
    }

    // Only accept times the server itself would offer, never arbitrary ones.
    const startsAt = new Date(b.startsAt);
    const available = await loadSlots(b.barberId, b.serviceId, localDateOf(startsAt, tz));
    if (!available) return c.json({ error: "This barber does not offer that service" }, 404);
    const slot = available.slots.find((s) => s.startsAt === startsAt.toISOString());
    if (!slot) return c.json({ error: "That time is no longer available" }, 409);

    try {
      const { rows } = await pool.query(
        `INSERT INTO appointments
           (customer_id, barber_id, service_id, guest_name, guest_phone, notes, starts_at, ends_at, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'confirmed')
         RETURNING id`,
        [
          user?.id ?? null,
          b.barberId,
          b.serviceId,
          user ? null : b.guestName,
          user ? null : b.guestPhone,
          b.notes ?? null,
          slot.startsAt,
          slot.endsAt,
        ],
      );
      return c.json({ id: rows[0].id, startsAt: slot.startsAt, endsAt: slot.endsAt }, 201);
    } catch (err) {
      // 23P01 = exclusion_violation: someone booked the same slot a moment earlier.
      if ((err as { code?: string }).code === "23P01") {
        return c.json({ error: "That time was just taken" }, 409);
      }
      throw err;
    }
  });

  // ---------- the signed-in customer's own appointments ----------

  app.get("/api/appointments/mine", async (c) => {
    const user = await userFromRequest(pool, c);
    if (!user) return c.json({ error: "Log in to see your appointments." }, 401);
    const { rows } = await pool.query(
      `SELECT a.id, a.starts_at, a.ends_at, a.status,
              s.name AS service_name, s.price, b.name AS barber_name
         FROM appointments a
         JOIN services s ON s.id = a.service_id
         JOIN barbers b ON b.id = a.barber_id
        WHERE a.customer_id = $1
        ORDER BY a.starts_at DESC`,
      [user.id],
    );
    return c.json({
      timezone: tz,
      appointments: rows.map((r) => ({
        id: r.id,
        startsAt: r.starts_at.toISOString(),
        endsAt: r.ends_at.toISOString(),
        status: r.status,
        serviceName: r.service_name,
        price: Number(r.price),
        barberName: r.barber_name,
      })),
    });
  });

  app.post("/api/appointments/:id/cancel", async (c) => {
    const user = await userFromRequest(pool, c);
    if (!user) return c.json({ error: "Log in to manage your appointments." }, 401);
    const id = Number(c.req.param("id"));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Appointment not found." }, 404);

    // Scoped to the owner, so someone else's id looks exactly like a missing one.
    const found = await pool.query(
      `SELECT status, starts_at FROM appointments WHERE id = $1 AND customer_id = $2`,
      [id, user.id],
    );
    const appt = found.rows[0];
    if (!appt) return c.json({ error: "Appointment not found." }, 404);
    if (appt.status === "cancelled") return c.json({ error: "That appointment is already cancelled." }, 409);
    if (appt.status === "completed" || appt.starts_at <= new Date()) {
      return c.json({ error: "Past appointments can’t be cancelled." }, 409);
    }

    await pool.query(`UPDATE appointments SET status = 'cancelled' WHERE id = $1`, [id]);
    return c.json({ id, status: "cancelled" });
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "Something went wrong" }, 500);
  });

  return app;
}
