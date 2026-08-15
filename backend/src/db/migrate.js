import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { pool } from "./pool.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8")
  await pool.query(sql)
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  migrate()
    .then(async () => {
      console.log("Migrations applied")
      await pool.end()
    })
    .catch(async (err) => {
      console.error(err)
      await pool.end()
      process.exit(1)
    })
}
