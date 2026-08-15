import dotenv from "dotenv"
import pg from "pg"

dotenv.config()

const connectionString = process.env.DATABASE_URL || ""
const needsSsl =
  process.env.PGSSL === "true" ||
  /supabase\.co|neon\.tech|sslmode=require/i.test(connectionString) ||
  Boolean(process.env.PGHOST)

/** Prefer discrete PG* vars when password has # @ ! etc (avoids broken URLs). */
function buildPoolConfig() {
  if (process.env.PGHOST && process.env.PGPASSWORD) {
    return {
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || "postgres",
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || "postgres",
      ssl: needsSsl || /supabase\.com|supabase\.co/i.test(process.env.PGHOST)
        ? { rejectUnauthorized: false }
        : undefined,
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
