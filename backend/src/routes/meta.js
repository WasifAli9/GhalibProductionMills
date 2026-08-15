import { Router } from "express"
import { query } from "../db/pool.js"
import { requireAuth, requireHistory } from "../middleware/auth.js"

const router = Router()

router.get("/halls", requireAuth, async (_req, res) => {
  const result = await query("SELECT id, name FROM halls ORDER BY id")
  res.json({ halls: result.rows })
})

router.get("/users", requireAuth, requireHistory, async (_req, res) => {
  const result = await query(
    "SELECT id, name, username, role FROM users WHERE is_active = TRUE ORDER BY name",
  )
  res.json({ users: result.rows })
})

export default router
