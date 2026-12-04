// Runs against a real PostgreSQL database that has db/schema.sql and db/seed.sql loaded.
// Skipped automatically when DATABASE_URL is not set:
//   DATABASE_URL=postgres://bladeandco:bladeandco@localhost:5432/bladeandco npm test
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";

const url = process.env.DATABASE_URL;
const TAG = `it-${Date.now()}`;
const SLOT = "2030-01-07T08:00:00.000Z"; // Monday 10:00 in Beirut (UTC+2)
const DAY = { from: "2030-01-07", to: "2030-01-08" };

describe.skipIf(!url)("API with a real database", () => {
  const pool = new pg.Pool({ connectionString: url });
  const app = createApp(pool, "Asia/Beirut");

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

  async function cleanup() {
    await pool.query(`DELETE FROM appointments WHERE starts_at >= $1 AND starts_at < $2`, [DAY.from, DAY.to]);
    await pool.query(`DELETE FROM users WHERE email LIKE $1`, [`${TAG}%`]);
  }
  beforeAll(cleanup);
  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  const register = (n: string, password = "a-good-password") =>
    call("POST", "/api/auth/register", { body: { fullName: "Test Person", email: `${TAG}-${n}@bladeandco.test`, password } });
  const book = (cookie?: string, extra: object = {}) =>
    call("POST", "/api/appointments", { cookie, body: { serviceId: 1, barberId: 1, startsAt: SLOT, ...extra } });

  it("rejects a weak password with a message that says how to fix it", async () => {
    const res = await register("weak", "short");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/at least 8/);
  });

  it("registers, sets an HttpOnly cookie, and recognises the session", async () => {
    const res = await register("reg");
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(res.headers.get("set-cookie")).toMatch(/SameSite=Lax/i);

    const me = await (await call("GET", "/api/auth/me", { cookie: cookieOf(res) })).json();
    expect(me.user.email).toBe(`${TAG}-reg@bladeandco.test`);
    expect(me.user).not.toHaveProperty("password_hash");

    const dup = await register("reg");
    expect(dup.status).toBe(409);
  });

  it("logs in and out, and a logged-out cookie stops working", async () => {
    await register("login");
    const email = `${TAG}-login@bladeandco.test`;

    const bad = await call("POST", "/api/auth/login", { body: { email, password: "wrong-password" } });
    expect(bad.status).toBe(401);
    expect((await bad.json()).error).toBe("Incorrect email or password.");
    const unknown = await call("POST", "/api/auth/login", { body: { email: `${TAG}-nobody@bladeandco.test`, password: "x" } });
    expect((await unknown.json()).error).toBe("Incorrect email or password."); // same message: no account guessing

    const ok = await call("POST", "/api/auth/login", { body: { email: email.toUpperCase(), password: "a-good-password" } });
    expect(ok.status).toBe(200);
    const cookie = cookieOf(ok);

    await call("POST", "/api/auth/logout", { cookie });
    const me = await (await call("GET", "/api/auth/me", { cookie })).json();
    expect(me.user).toBeNull();
  });

  it("locks an account out after repeated wrong passwords", async () => {
    await register("limit");
    const body = { email: `${TAG}-limit@bladeandco.test`, password: "nope-nope" };
    for (let i = 0; i < 10; i++) expect((await call("POST", "/api/auth/login", { body })).status).toBe(401);
    expect((await call("POST", "/api/auth/login", { body })).status).toBe(429);
  });

  it("books as a signed-in customer without typing contact details, then cancels", async () => {
    const cookie = cookieOf(await register("book"));

    expect((await book()).status).toBe(400); // a guest must give name and phone

    const res = await book(cookie);
    expect(res.status).toBe(201);
    const { id } = await res.json();

    const mine = await (await call("GET", "/api/appointments/mine", { cookie })).json();
    expect(mine.appointments).toHaveLength(1);
    expect(mine.appointments[0]).toMatchObject({ id, status: "confirmed", serviceName: "Classic Cut" });

    // Someone else cannot see or cancel it
    const other = cookieOf(await register("other"));
    expect((await call("POST", `/api/appointments/${id}/cancel`, { cookie: other })).status).toBe(404);
    expect((await (await call("GET", "/api/appointments/mine", { cookie: other })).json()).appointments).toHaveLength(0);
    expect((await call("POST", `/api/appointments/${id}/cancel`)).status).toBe(401);

    // The owner can cancel once, and the slot becomes free again
    expect((await call("POST", `/api/appointments/${id}/cancel`, { cookie })).status).toBe(200);
    expect((await call("POST", `/api/appointments/${id}/cancel`, { cookie })).status).toBe(409);
    const slots = await (await call("GET", "/api/slots?barberId=1&serviceId=1&date=2030-01-07")).json();
    expect(slots.slots.map((s: { startsAt: string }) => s.startsAt)).toContain(SLOT);
  });

  it("still lets a guest book with name and phone, and blocks a double booking", async () => {
    const guest = { guestName: "Walk In", guestPhone: "+961 70 123456" };
    expect((await book(undefined, guest)).status).toBe(201);
    expect((await book(undefined, guest)).status).toBe(409);
  });

  it("refuses to show appointments to someone who is not logged in", async () => {
    expect((await call("GET", "/api/appointments/mine")).status).toBe(401);
  });
});
