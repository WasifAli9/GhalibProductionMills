import dotenv from "dotenv"
import pg from "pg"

dotenv.config()

const connectionString = process.env.DATABASE_URL || ""
const host = process.env.PGHOST || ""
const needsSsl =
  process.env.PGSSL === "true" ||
  /supabase\.co|supabase\.com|neon\.tech|sslmode=require/i.test(connectionString) ||
  /supabase\.co|supabase\.com|neon\.tech/i.test(host)

/** Prefer discrete PG* vars when password has # @ ! etc (avoids broken URLs). */
function buildPoolConfig() {
  if (process.env.PGHOST && process.env.PGPASSWORD) {
    return {
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || "postgres",
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || "postgres",
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    }
  }

  return {
    connectionString: connectionString.replace(/[?&]sslmode=[^&]*/g, ""),
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  }
}

export const pool = new pg.Pool(buildPoolConfig())

export function query(text, params) {
  return pool.query(text, params)
}
