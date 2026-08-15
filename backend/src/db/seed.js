import path from "node:path"
import { fileURLToPath } from "node:url"
import bcrypt from "bcryptjs"
import { pool } from "./pool.js"
import { MAINTENANCE_REASONS, PRODUCTION_REASONS } from "./reasons.js"

const HALLS = ["Hall No. 1", "Hall No. 2", "Hall No. 3", "Hall No. 4"]

const MILLS = [
  { code: "S1", name: "Mill S1", hall: "Hall No. 1", sort: 1 },
  { code: "S18", name: "Mill S18", hall: "Hall No. 1", sort: 2 },
  { code: "S3", name: "Mill S3", hall: "Hall No. 1", sort: 3 },
  { code: "S16", name: "Mill S16", hall: "Hall No. 1", sort: 4 },
  { code: "S21", name: "Mill S21", hall: "Hall No. 2", sort: 5 },
  { code: "S11", name: "Mill S11", hall: "Hall No. 2", sort: 6 },
  { code: "S20", name: "Mill S20", hall: "Hall No. 2", sort: 7 },
  { code: "S9", name: "Mill S9", hall: "Hall No. 3", sort: 8 },
  { code: "S22", name: "Mill S22", hall: "Hall No. 3", sort: 9 },
  { code: "S4", name: "Mill S4", hall: "Hall No. 3", sort: 10 },
  { code: "S7", name: "Mill S7", hall: "Hall No. 4", sort: 11 },
  { code: "M3", name: "Mill M3", hall: "Hall No. 4", sort: 12 },
]

const USERS = [
  { name: "Production Officer 1", username: "officer1", role: "officer", password: "officer123" },
  { name: "Production Officer 2", username: "officer2", role: "officer", password: "officer123" },
  { name: "Production Officer 3", username: "officer3", role: "officer", password: "officer123" },
  { name: "Production Officer 4", username: "officer4", role: "officer", password: "officer123" },
  { name: "Production Engineer", username: "engineer", role: "engineer", password: "engineer123" },
  { name: "Management Viewer", username: "management", role: "management", password: "manage123" },
]

export async function seed() {
  const client = await pool.connect()
  try {
    await client.query("BEGIN")

    for (const name of HALLS) {
      await client.query(
        "INSERT INTO halls (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
        [name],
      )
    }

    const halls = await client.query("SELECT id, name FROM halls")
    const hallId = Object.fromEntries(halls.rows.map((h) => [h.name, h.id]))

    for (const mill of MILLS) {
      await client.query(
        `INSERT INTO mills (code, name, hall_id, sort_order)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, hall_id = EXCLUDED.hall_id, sort_order = EXCLUDED.sort_order`,
        [mill.code, mill.name, hallId[mill.hall], mill.sort],
      )
    }

    for (const name of ["Production", "Maintenance", "Other"]) {
      await client.query(
        "INSERT INTO stoppage_categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
        [name],
      )
    }

    const cats = await client.query("SELECT id, name FROM stoppage_categories")
    const catId = Object.fromEntries(cats.rows.map((c) => [c.name, c.id]))

    async function insertReasons(categoryName, names) {
      for (const name of names) {
        await client.query(
          `INSERT INTO stoppage_reasons (category_id, name)
           VALUES ($1, $2)
           ON CONFLICT (category_id, name) DO NOTHING`,
          [catId[categoryName], name],
        )
      }
    }

    await insertReasons("Production", PRODUCTION_REASONS)
    await insertReasons("Maintenance", MAINTENANCE_REASONS)
    await insertReasons("Other", ["Other"])

    for (const user of USERS) {
      const hash = await bcrypt.hash(user.password, 10)
      await client.query(
        `INSERT INTO users (name, username, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (username) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role`,
        [user.name, user.username, hash, user.role],
      )
    }

    const millS22 = await client.query("SELECT id FROM mills WHERE code = 'S22'")
    const millS7 = await client.query("SELECT id FROM mills WHERE code = 'S7'")
    const millM3 = await client.query("SELECT id FROM mills WHERE code = 'M3'")
    const officer = await client.query("SELECT id FROM users WHERE username = 'officer1'")
    const rod = await client.query(
      `SELECT r.id, r.category_id FROM stoppage_reasons r
       JOIN stoppage_categories c ON c.id = r.category_id
       WHERE r.name = 'Rod Change' AND c.name = 'Production'`,
    )
    const bearing = await client.query(
      `SELECT r.id, r.category_id FROM stoppage_reasons r
       JOIN stoppage_categories c ON c.id = r.category_id
       WHERE r.name = 'Bearing Change' AND c.name = 'Maintenance'`,
    )
    const lunch = await client.query(
      `SELECT r.id, r.category_id FROM stoppage_reasons r
       JOIN stoppage_categories c ON c.id = r.category_id
       WHERE r.name = 'Lunch Break' AND c.name = 'Production'`,
    )

    const existingStops = await client.query("SELECT COUNT(*)::INT AS n FROM stoppages")
    if (existingStops.rows[0].n === 0 && millS22.rows[0] && officer.rows[0]) {
      async function closedStop(millId, reason, hoursAgo, durationMin, comment) {
        await client.query(
          `INSERT INTO stoppages
            (mill_id, category_id, reason_id, comment, started_at, ended_at, duration_seconds, created_by, updated_by)
           VALUES (
             $1, $2, $3, $4,
             NOW() - ($5::text || ' hours')::interval,
             NOW() - ($5::text || ' hours')::interval + ($6::text || ' minutes')::interval,
             $6::int * 60,
             $7, $7
           )`,
          [millId, reason.category_id, reason.id, comment, String(hoursAgo), String(durationMin), officer.rows[0].id],
        )
      }
      if (rod.rows[0]) await closedStop(millS22.rows[0].id, rod.rows[0], 20, 45, "Rod change on S22")
      if (bearing.rows[0] && millS7.rows[0]) {
        await closedStop(millS7.rows[0].id, bearing.rows[0], 8, 90, "Bearing damaged on drive side")
      }
      if (lunch.rows[0] && millM3.rows[0]) {
        await closedStop(millM3.rows[0].id, lunch.rows[0], 4, 30, null)
      }
    }

    await client.query("COMMIT")
    console.log("Seed complete")
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  seed()
    .then(async () => {
      await pool.end()
    })
    .catch(async (err) => {
      console.error(err)
      await pool.end()
      process.exit(1)
    })
}
