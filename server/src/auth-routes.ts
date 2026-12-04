import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Pool } from "pg";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createLimiter,
  createSession,
  deleteExpiredSessions,
  deleteSession,
  hashPassword,
  toSessionUser,
  userFromRequest,
  verifyPassword,
} from "./auth";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));

const registerBody = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100),
  email,
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{7,20}$/, "Enter a phone number like +961 70 123 456.")
    .optional(),
  password: z.string().min(8, "Too short. Use at least 8 characters.").max(200),
});

const loginBody = z.object({ email, password: z.string().min(1).max(200) });

// Compared against when the email is unknown, so a missing account takes as long as a wrong password.
const dummyHash = hashPassword("not-a-real-password");

export function authRoutes(pool: Pool, options: { secureCookies: boolean }) {
  const app = new Hono();
  const limiter = createLimiter(10, 15 * 60_000);

  async function startSession(c: Parameters<typeof setCookie>[0], userId: number) {
    const token = await createSession(pool, userId);
    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true, // not readable by page scripts
      sameSite: "Lax", // not sent on cross-site POSTs
      secure: options.secureCookies,
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });
  }

  async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<unknown> {
    try {
      return await c.req.json();
    } catch {
      return null;
    }
  }

  app.post("/register", async (c) => {
    const parsed = registerBody.safeParse(await readJson(c));
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid details", details: parsed.error.issues }, 400);
    }
    const { fullName, email, phone, password } = parsed.data;
    try {
      const { rows } = await pool.query(
        `INSERT INTO users (full_name, email, phone, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id, full_name, email, phone, role`,
        [fullName, email, phone ?? null, await hashPassword(password)],
      );
      await startSession(c, rows[0].id);
      return c.json({ user: toSessionUser(rows[0]) }, 201);
    } catch (err) {
      if ((err as { code?: string }).code === "23505") {
        return c.json({ error: "An account with that email already exists. Try logging in." }, 409);
      }
      throw err;
    }
  });

  app.post("/login", async (c) => {
    const parsed = loginBody.safeParse(await readJson(c));
    if (!parsed.success) return c.json({ error: "Enter your email and password." }, 400);
    const { email, password } = parsed.data;

    if (limiter.blocked(email)) {
      return c.json({ error: "Too many attempts. Wait a few minutes, then try again." }, 429);
    }

    const { rows } = await pool.query(
      `SELECT id, full_name, email, phone, role, password_hash FROM users WHERE email = $1`,
      [email],
    );
    const user = rows[0];
    const ok = await verifyPassword(password, user ? user.password_hash : await dummyHash);
    if (!user || !ok) {
      limiter.fail(email);
      return c.json({ error: "Incorrect email or password." }, 401);
    }

    limiter.clear(email);
    await deleteExpiredSessions(pool);
    await startSession(c, user.id);
    return c.json({ user: toSessionUser(user) });
  });

  app.post("/logout", async (c) => {
    const token = getCookie(c, SESSION_COOKIE);
    if (token) await deleteSession(pool, token);
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return c.json({ ok: true });
  });

  // 200 with user: null when signed out, so the browser console stays free of 401 noise.
  app.get("/me", async (c) => c.json({ user: await userFromRequest(pool, c) }));

  return app;
}
