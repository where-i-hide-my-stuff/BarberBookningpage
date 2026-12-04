// Creates an admin account, or promotes an existing account to admin.
//
//   ADMIN_PASSWORD='a-long-password' npm run create-admin -- you@example.com "Your Name"
//
// The password comes from the environment so it does not end up in your shell history as an argument.
import pg from "pg";
import { hashPassword } from "./auth";

const [email, ...nameParts] = process.argv.slice(2);
const fullName = nameParts.join(" ").trim() || "Admin";
const password = process.env.ADMIN_PASSWORD;
const databaseUrl = process.env.DATABASE_URL;

if (!email || !email.includes("@") || !databaseUrl) {
  console.error('Usage: DATABASE_URL=... ADMIN_PASSWORD=... npm run create-admin -- you@example.com "Your Name"');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: databaseUrl });
try {
  const normalized = email.trim().toLowerCase();
  const existing = await pool.query(`SELECT id FROM users WHERE email = $1`, [normalized]);

  if (existing.rows[0]) {
    await pool.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [existing.rows[0].id]);
    console.log(`${normalized} already had an account and is now an admin. Their password was not changed.`);
  } else {
    if (!password || password.length < 12) {
      console.error("Set ADMIN_PASSWORD to at least 12 characters for a new admin account.");
      process.exit(1);
    }
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')`,
      [fullName, normalized, await hashPassword(password)],
    );
    console.log(`Admin account created for ${normalized}.`);
  }
} finally {
  await pool.end();
}
