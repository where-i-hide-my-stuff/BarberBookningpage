import { serve } from "@hono/node-server";
import pg from "pg";
import { createApp } from "./app";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set. Copy server/.env.example and export it.");
  process.exit(1);
}

const tz = process.env.SHOP_TIMEZONE ?? "Asia/Beirut";
const port = Number(process.env.PORT ?? 3001);
const pool = new pg.Pool({ connectionString: databaseUrl });

serve({ fetch: createApp(pool, tz, { secureCookies: process.env.NODE_ENV === "production" }).fetch, port }, () => {
  console.log(`Blade & Co. API listening on http://localhost:${port}`);
});
