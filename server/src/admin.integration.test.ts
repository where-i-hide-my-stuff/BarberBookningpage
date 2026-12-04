// Needs a real database with db/schema.sql and db/seed.sql loaded (skipped without DATABASE_URL).
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { hashPassword } from "./auth";

const url = process.env.DATABASE_URL;
const TAG = `adm-${Date.now()}`;
const SLOT = "2030-01-07T08:00:00.000Z"; // Monday 10:00 in Beirut
const DAY = { from: "2030-01-07", to: "2030-01-08" };

describe.skipIf(!url)("Admin API with a real database", () => {
  const pool = new pg.Pool({ connectionString: url });
  const app = createApp(pool, "Asia/Beirut");
  let admin = "";
  let customer = "";

  async function call(method: string, path: string, opts: { body?: unknown; cookie?: string } = {}) {
    return app.request(path, {
      method,
      headers: {
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(opts.cookie ? { Cookie: opts.cookie } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  }
  const cookieOf = (res: Response) => res.headers.get("set-cookie")?.split(";")[0] ?? "";
  const json = async (res: Response) => res.json();

  async function cleanup() {
    await pool.query(`DELETE FROM appointments WHERE starts_at >= $1 AND starts_at < $2`, [DAY.from, DAY.to]);
    await pool.query(`DELETE FROM barbers WHERE name LIKE $1`, [`${TAG}%`]);
    await pool.query(`DELETE FROM services WHERE name LIKE $1`, [`${TAG}%`]);
    await pool.query(`DELETE FROM users WHERE email LIKE $1`, [`${TAG}%`]);
  }

  beforeAll(async () => {
    await cleanup();
    // The first admin is created out of band (npm run create-admin), never through the website.
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ('Boss', $1, $2, 'admin')`,
      [`${TAG}-admin@bladeandco.test`, await hashPassword("admin-password-123")],
    );
    admin = cookieOf(
      await call("POST", "/api/auth/login", { body: { email: `${TAG}-admin@bladeandco.test`, password: "admin-password-123" } }),
    );
    customer = cookieOf(
      await call("POST", "/api/auth/register", {
        body: { fullName: "Plain Customer", email: `${TAG}-cust@bladeandco.test`, password: "customer-password" },
      }),
    );
  });
  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  it("keeps everyone but admins out", async () => {
    const endpoints: [string, string][] = [
      ["GET", "/api/admin/appointments?date=2030-01-07"],
      ["GET", "/api/admin/services"],
      ["GET", "/api/admin/barbers"],
      ["POST", "/api/admin/services"],
      ["PATCH", "/api/admin/barbers/1"],
      ["POST", "/api/admin/appointments/1/status"],
    ];
    for (const [method, path] of endpoints) {
      const body = method === "GET" ? undefined : {};
      expect((await call(method, path, { body })).status, `anonymous ${method} ${path}`).toBe(401);
      expect((await call(method, path, { body, cookie: customer })).status, `customer ${method} ${path}`).toBe(403);
    }
    expect((await call("GET", "/api/admin/services", { cookie: admin })).status).toBe(200);
  });

  it("lists a day's appointments with contact details, and handles status changes", async () => {
    const guest = { serviceId: 1, barberId: 1, startsAt: SLOT, guestName: "Walk In", guestPhone: "+961 70 123456" };
    const first = await json(await call("POST", "/api/appointments", { body: guest }));
    const signedIn = await call("POST", "/api/appointments", {
      cookie: customer,
      body: { serviceId: 1, barberId: 1, startsAt: "2030-01-07T09:00:00.000Z" },
    });
    expect(signedIn.status).toBe(201);

    const list = await json(await call("GET", "/api/admin/appointments?date=2030-01-07", { cookie: admin }));
    expect(list.appointments).toHaveLength(2);
    expect(list.appointments[0]).toMatchObject({ customerName: "Walk In", customerPhone: "+961 70 123456", hasAccount: false });
    expect(list.appointments[1]).toMatchObject({ customerName: "Plain Customer", hasAccount: true });
    expect((await call("GET", "/api/admin/appointments?date=nope", { cookie: admin })).status).toBe(400);
    expect((await json(await call("GET", "/api/admin/appointments?date=2030-01-08", { cookie: admin }))).appointments).toHaveLength(0);

    // Complete one, cancel the other
    const done = await call("POST", `/api/admin/appointments/${first.id}/status`, { cookie: admin, body: { status: "completed" } });
    expect(await json(done)).toMatchObject({ status: "completed" });
    expect((await call("POST", `/api/admin/appointments/${first.id}/status`, { cookie: admin, body: { status: "weird" } })).status).toBe(400);
    expect((await call("POST", "/api/admin/appointments/999999/status", { cookie: admin, body: { status: "completed" } })).status).toBe(404);

    // Cancel, let someone else take the slot, then restoring the first must be refused (no double booking)
    await call("POST", `/api/admin/appointments/${first.id}/status`, { cookie: admin, body: { status: "cancelled" } });
    expect((await call("POST", "/api/appointments", { body: { ...guest, guestName: "Second" } })).status).toBe(201);
    const restore = await call("POST", `/api/admin/appointments/${first.id}/status`, { cookie: admin, body: { status: "confirmed" } });
    expect(restore.status).toBe(409);
  });

  it("creates and edits services, and hidden ones disappear from the public menu", async () => {
    expect((await call("POST", "/api/admin/services", { cookie: admin, body: { name: `${TAG} Bad`, price: -1, durationMinutes: 30 } })).status).toBe(400);

    const created = await call("POST", "/api/admin/services", {
      cookie: admin,
      body: { name: `${TAG} Hot Towel Shave`, description: "Straight razor.", price: 30, durationMinutes: 40 },
    });
    expect(created.status).toBe(201);
    const svc = await json(created);
    const publicNames = async () => (await json(await call("GET", "/api/services"))).map((s: { name: string }) => s.name);
    expect(await publicNames()).toContain(`${TAG} Hot Towel Shave`);

    const patched = await json(await call("PATCH", `/api/admin/services/${svc.id}`, { cookie: admin, body: { price: 35 } }));
    expect(patched).toMatchObject({ price: 35, durationMinutes: 40, isActive: true });

    await call("PATCH", `/api/admin/services/${svc.id}`, { cookie: admin, body: { isActive: false } });
    expect(await publicNames()).not.toContain(`${TAG} Hot Towel Shave`);
    const all = await json(await call("GET", "/api/admin/services", { cookie: admin }));
    expect(all.find((s: { id: number }) => s.id === svc.id)).toMatchObject({ isActive: false });
    expect((await call("PATCH", "/api/admin/services/999999", { cookie: admin, body: { price: 1 } })).status).toBe(404);
    expect((await call("PATCH", `/api/admin/services/${svc.id}`, { cookie: admin, body: {} })).status).toBe(400);
  });

  it("creates a barber whose hours and services drive what customers can book", async () => {
    const svc = await json(
      await call("POST", "/api/admin/services", { cookie: admin, body: { name: `${TAG} Cut`, price: 20, durationMinutes: 30 } }),
    );

    // Overlapping hours and unknown services are refused, and nothing half-saved is left behind
    const before = (await json(await call("GET", "/api/admin/barbers", { cookie: admin }))).length;
    const overlap = await call("POST", "/api/admin/barbers", {
      cookie: admin,
      body: { name: `${TAG} Overlap`, workingHours: [{ dayOfWeek: 1, start: "10:00", end: "12:00" }, { dayOfWeek: 1, start: "11:00", end: "13:00" }] },
    });
    expect(overlap.status).toBe(400);
    const unknown = await call("POST", "/api/admin/barbers", { cookie: admin, body: { name: `${TAG} Ghost`, serviceIds: [999999] } });
    expect(unknown.status).toBe(400);
    expect((await json(await call("GET", "/api/admin/barbers", { cookie: admin }))).length).toBe(before);

    const created = await call("POST", "/api/admin/barbers", {
      cookie: admin,
      body: { name: `${TAG} Sami`, bio: "New hire.", serviceIds: [svc.id], workingHours: [{ dayOfWeek: 1, start: "10:00", end: "12:00" }] },
    });
    expect(created.status).toBe(201);
    const barber = await json(created);
    expect(barber).toMatchObject({ name: `${TAG} Sami`, serviceIds: [svc.id], isActive: true });

    const slotCount = async () =>
      (await json(await call("GET", `/api/slots?barberId=${barber.id}&serviceId=${svc.id}&date=2030-01-07`))).slots.length;
    expect(await slotCount()).toBe(4); // 10:00 to 12:00, half-hour slots

    await call("PATCH", `/api/admin/barbers/${barber.id}`, {
      cookie: admin,
      body: { workingHours: [{ dayOfWeek: 1, start: "10:00", end: "11:00" }] },
    });
    expect(await slotCount()).toBe(2);

    // Hiding the barber removes them from the public list; the record stays
    const publicIds = async () => (await json(await call("GET", `/api/barbers?serviceId=${svc.id}`))).map((b: { id: number }) => b.id);
    expect(await publicIds()).toContain(barber.id);
    await call("PATCH", `/api/admin/barbers/${barber.id}`, { cookie: admin, body: { isActive: false } });
    expect(await publicIds()).not.toContain(barber.id);
    expect((await json(await call("GET", "/api/admin/barbers", { cookie: admin }))).some((b: { id: number }) => b.id === barber.id)).toBe(true);
    expect((await call("PATCH", "/api/admin/barbers/999999", { cookie: admin, body: { name: "Nobody" } })).status).toBe(404);
  });
});
