import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { Pool } from "pg";

// ---------- passwords (scrypt from Node's standard library, no native add-ons) ----------

const KEY_LENGTH = 64;
const PARAMS = { N: 16384, r: 8, p: 1 };

function scryptAsync(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/** Format: scrypt$N$r$p$saltHex$hashHex, so the cost can be raised later without breaking old hashes. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, PARAMS);
  return ["scrypt", PARAMS.N, PARAMS.r, PARAMS.p, salt.toString("hex"), key.toString("hex")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, saltHex, keyHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const options = { N: Number(n), r: Number(r), p: Number(p) };
  if (!Object.values(options).every(Number.isInteger)) return false;
  try {
    const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), options);
    const expected = Buffer.from(keyHex, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

// ---------- sessions ----------

export const SESSION_COOKIE = "session";
export const SESSION_DAYS = 30;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type SessionUser = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
};

export function toSessionUser(row: {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
}): SessionUser {
  return { id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, role: row.role };
}

export async function createSession(pool: Pool, userId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, NOW() + make_interval(days => $3))`,
    [sha256(token), userId, SESSION_DAYS],
  );
  return token;
}

export async function findSessionUser(pool: Pool, token: string): Promise<SessionUser | null> {
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [sha256(token)],
  );
  return rows[0] ? toSessionUser(rows[0]) : null;
}

export const deleteSession = (pool: Pool, token: string) =>
  pool.query(`DELETE FROM sessions WHERE token_hash = $1`, [sha256(token)]);

export const deleteExpiredSessions = (pool: Pool) => pool.query(`DELETE FROM sessions WHERE expires_at <= NOW()`);

/** The signed-in user for this request, or null. */
export async function userFromRequest(pool: Pool, c: Context): Promise<SessionUser | null> {
  const token = getCookie(c, SESSION_COOKIE);
  return token ? findSessionUser(pool, token) : null;
}

// ---------- brute-force protection ----------

/** Counts failures per key inside a time window. In memory, so it resets when the server restarts. */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return {
    blocked(key: string) {
      const hit = hits.get(key);
      if (!hit) return false;
      if (hit.resetAt <= Date.now()) {
        hits.delete(key);
        return false;
      }
      return hit.count >= max;
    },
    fail(key: string) {
      const hit = hits.get(key);
      if (!hit || hit.resetAt <= Date.now()) hits.set(key, { count: 1, resetAt: Date.now() + windowMs });
      else hit.count += 1;
    },
    clear(key: string) {
      hits.delete(key);
    },
  };
}
