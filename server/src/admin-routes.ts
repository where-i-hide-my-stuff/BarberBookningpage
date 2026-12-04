import { Hono } from "hono";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { userFromRequest } from "./auth";
import { addDays, zonedToUtc } from "./slots";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM");

const statusBody = z.object({ status: z.enum(["confirmed", "completed", "cancelled"]) });

const serviceBody = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(100),
  description: z.string().trim().max(500).nullish(),
  price: z.number().min(0).max(10_000),
  durationMinutes: z.number().int().min(5).max(480),
  isActive: z.boolean().optional(),
});

const hoursItem = z
  .object({ dayOfWeek: z.number().int().min(0).max(6), start: time, end: time })
  .refine((h) => h.end > h.start, "Closing time must be after opening time.");

const barberBody = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(100),
  bio: z.string().trim().max(500).nullish(),
  isActive: z.boolean().optional(),
  serviceIds: z.array(z.number().int().positive()).optional(),
  workingHours: z.array(hoursItem).optional(),
});

const dateParam = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

/** Two windows on the same day must not overlap. */
function hasOverlap(hours: z.infer<typeof hoursItem>[]) {
  const sorted = [...hours].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.start.localeCompare(b.start));
  return sorted.some((h, i) => i > 0 && sorted[i - 1].dayOfWeek === h.dayOfWeek && sorted[i - 1].end > h.start);
}

/** Build "col = $n" pairs for only the fields that were sent. */
function updates(fields: Record<string, unknown>, firstParam: number) {
  const entries = Object.entries(fields).filter(([, v]) => v !== undefined);
  return {
    sql: entries.map(([col], i) => `${col} = $${firstParam + i}`).join(", "),
    values: entries.map(([, v]) => v),
  };
}

export function adminRoutes(pool: Pool, tz: string) {
  const app = new Hono();

  // Everything under /api/admin needs a signed-in admin.
  app.use("*", async (c, next) => {
    const user = await userFromRequest(pool, c);
    if (!user) return c.json({ error: "Log in to continue." }, 401);
    if (user.role !== "admin") return c.json({ error: "This area is for admins only." }, 403);
    await next();
  });

  const body = async (c: { req: { json: () => Promise<unknown> } }) => c.req.json().catch(() => null);
  const bad = (error: z.ZodError) => ({ error: error.issues[0]?.message ?? "Invalid details", details: error.issues });

  // ---------- appointments ----------

  app.get("/appointments", async (c) => {
    const date = dateParam.safeParse(c.req.query("date"));
    if (!date.success) return c.json(bad(date.error), 400);
    const from = zonedToUtc(date.data, "00:00", tz);
    const to = zonedToUtc(addDays(date.data, 1), "00:00", tz);
    const { rows } = await pool.query(
      `SELECT a.id, a.starts_at, a.ends_at, a.status, a.notes,
              s.name AS service_name, b.name AS barber_name,
              COALESCE(u.full_name, a.guest_name) AS customer_name,
              COALESCE(u.phone, a.guest_phone) AS customer_phone,
              (a.customer_id IS NOT NULL) AS has_account
         FROM appointments a
         JOIN services s ON s.id = a.service_id
         JOIN barbers b ON b.id = a.barber_id
         LEFT JOIN users u ON u.id = a.customer_id
        WHERE a.starts_at >= $1 AND a.starts_at < $2
        ORDER BY a.starts_at, b.name`,
      [from, to],
    );
    return c.json({
      timezone: tz,
      appointments: rows.map((r) => ({
        id: r.id,
        startsAt: r.starts_at.toISOString(),
        endsAt: r.ends_at.toISOString(),
        status: r.status,
        notes: r.notes,
        serviceName: r.service_name,
        barberName: r.barber_name,
        customerName: r.customer_name,
        customerPhone: r.customer_phone,
        hasAccount: r.has_account,
      })),
    });
  });

  app.post("/appointments/:id/status", async (c) => {
    const id = Number(c.req.param("id"));
    const parsed = statusBody.safeParse(await body(c));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Appointment not found." }, 404);
    if (!parsed.success) return c.json(bad(parsed.error), 400);
    try {
      const { rows } = await pool.query(`UPDATE appointments SET status = $2 WHERE id = $1 RETURNING id, status`, [
        id,
        parsed.data.status,
      ]);
      if (!rows[0]) return c.json({ error: "Appointment not found." }, 404);
      return c.json(rows[0]);
    } catch (err) {
      // Re-confirming a cancelled booking whose time was taken in the meantime
      if ((err as { code?: string }).code === "23P01") {
        return c.json({ error: "That time now overlaps another booking, so it can’t be restored." }, 409);
      }
      throw err;
    }
  });

  // ---------- services ----------

  const serviceOut = (r: Record<string, unknown>) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    price: Number(r.price),
    durationMinutes: r.duration_minutes,
    isActive: r.is_active,
  });

  app.get("/services", async (c) => {
    const { rows } = await pool.query(`SELECT * FROM services ORDER BY is_active DESC, name`);
    return c.json(rows.map(serviceOut));
  });

  app.post("/services", async (c) => {
    const parsed = serviceBody.safeParse(await body(c));
    if (!parsed.success) return c.json(bad(parsed.error), 400);
    const s = parsed.data;
    const { rows } = await pool.query(
      `INSERT INTO services (name, description, price, duration_minutes, is_active)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [s.name, s.description ?? null, s.price, s.durationMinutes, s.isActive ?? true],
    );
    return c.json(serviceOut(rows[0]), 201);
  });

  app.patch("/services/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const parsed = serviceBody.partial().safeParse(await body(c));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Service not found." }, 404);
    if (!parsed.success) return c.json(bad(parsed.error), 400);
    const s = parsed.data;
    const { sql, values } = updates(
      { name: s.name, description: s.description, price: s.price, duration_minutes: s.durationMinutes, is_active: s.isActive },
      2,
    );
    if (!sql) return c.json({ error: "Nothing to change." }, 400);
    const { rows } = await pool.query(`UPDATE services SET ${sql} WHERE id = $1 RETURNING *`, [id, ...values]);
    if (!rows[0]) return c.json({ error: "Service not found." }, 404);
    return c.json(serviceOut(rows[0]));
  });

  // ---------- barbers (with their services and weekly hours) ----------

  async function loadBarbers(barberId?: number) {
    const barbers = await pool.query(
      `SELECT id, name, bio, is_active FROM barbers WHERE ($1::int IS NULL OR id = $1) ORDER BY is_active DESC, name`,
      [barberId ?? null],
    );
    const links = await pool.query(`SELECT barber_id, service_id FROM barber_services ORDER BY service_id`);
    const hours = await pool.query(
      `SELECT barber_id, day_of_week, to_char(start_time, 'HH24:MI') AS start, to_char(end_time, 'HH24:MI') AS "end"
         FROM working_hours ORDER BY day_of_week, start_time`,
    );
    return barbers.rows.map((b) => ({
      id: b.id,
      name: b.name,
      bio: b.bio,
      isActive: b.is_active,
      serviceIds: links.rows.filter((l) => l.barber_id === b.id).map((l) => l.service_id),
      workingHours: hours.rows
        .filter((h) => h.barber_id === b.id)
        .map((h) => ({ dayOfWeek: h.day_of_week, start: h.start, end: h.end })),
    }));
  }

  async function saveRelations(client: PoolClient, barberId: number, b: z.infer<typeof barberBody> | Partial<z.infer<typeof barberBody>>) {
    if (b.serviceIds) {
      await client.query(`DELETE FROM barber_services WHERE barber_id = $1`, [barberId]);
      for (const serviceId of new Set(b.serviceIds)) {
        await client.query(`INSERT INTO barber_services (barber_id, service_id) VALUES ($1, $2)`, [barberId, serviceId]);
      }
    }
    if (b.workingHours) {
      await client.query(`DELETE FROM working_hours WHERE barber_id = $1`, [barberId]);
      for (const h of b.workingHours) {
        await client.query(
          `INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time) VALUES ($1, $2, $3, $4)`,
          [barberId, h.dayOfWeek, h.start, h.end],
        );
      }
    }
  }

  /** Run `work` in one transaction so a barber is never left half-updated. */
  async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  const unknownService = (err: unknown) => (err as { code?: string }).code === "23503";

  app.get("/barbers", async (c) => c.json(await loadBarbers()));

  app.post("/barbers", async (c) => {
    const parsed = barberBody.safeParse(await body(c));
    if (!parsed.success) return c.json(bad(parsed.error), 400);
    const b = parsed.data;
    if (b.workingHours && hasOverlap(b.workingHours)) return c.json({ error: "Working hours overlap on one day." }, 400);
    try {
      const id = await inTransaction(async (client) => {
        const { rows } = await client.query(
          `INSERT INTO barbers (name, bio, is_active) VALUES ($1, $2, $3) RETURNING id`,
          [b.name, b.bio ?? null, b.isActive ?? true],
        );
        await saveRelations(client, rows[0].id, b);
        return rows[0].id as number;
      });
      return c.json((await loadBarbers(id))[0], 201);
    } catch (err) {
      if (unknownService(err)) return c.json({ error: "One of the chosen services does not exist." }, 400);
      throw err;
    }
  });

  app.patch("/barbers/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const parsed = barberBody.partial().safeParse(await body(c));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: "Barber not found." }, 404);
    if (!parsed.success) return c.json(bad(parsed.error), 400);
    const b = parsed.data;
    if (b.workingHours && hasOverlap(b.workingHours)) return c.json({ error: "Working hours overlap on one day." }, 400);
    try {
      const found = await inTransaction(async (client) => {
        const { sql, values } = updates({ name: b.name, bio: b.bio, is_active: b.isActive }, 2);
        const exists = sql
          ? await client.query(`UPDATE barbers SET ${sql} WHERE id = $1 RETURNING id`, [id, ...values])
          : await client.query(`SELECT id FROM barbers WHERE id = $1`, [id]);
        if (!exists.rows[0]) return false;
        await saveRelations(client, id, b);
        return true;
      });
      if (!found) return c.json({ error: "Barber not found." }, 404);
      return c.json((await loadBarbers(id))[0]);
    } catch (err) {
      if (unknownService(err)) return c.json({ error: "One of the chosen services does not exist." }, 400);
      throw err;
    }
  });

  return app;
}
