import { Router } from "express"
import { query } from "../db/pool.js"
import { requireAuth, requireConfig } from "../middleware/auth.js"

const router = Router()

router.get("/", async (_req, res) => {
  const cats = await query(
    "SELECT id, name, is_active FROM stoppage_categories ORDER BY id",
  )
  const reasons = await query(
    `SELECT id, category_id, name, is_active
     FROM stoppage_reasons
     ORDER BY name`,
  )
  const grouped = cats.rows.map((cat) => ({
    id: cat.id,
    name: cat.name,
    isActive: cat.is_active,
    reasons: reasons.rows
      .filter((r) => r.category_id === cat.id)
      .map((r) => ({
        id: r.id,
        name: r.name,
        isActive: r.is_active,
        categoryId: r.category_id,
      })),
  }))
  res.json({ categories: grouped })
})

router.post("/", requireAuth, requireConfig, async (req, res) => {
  const name = String(req.body?.name || "").trim()
  const categoryId = Number(req.body?.categoryId)
  if (!name || !categoryId) {
    return res.status(400).json({ error: "Category and reason name are required" })
  }
  try {
    const result = await query(
      `INSERT INTO stoppage_reasons (category_id, name)
       VALUES ($1, $2)
       RETURNING id, category_id, name, is_active`,
      [categoryId, name],
    )
    res.status(201).json({ reason: result.rows[0] })
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "This reason already exists in the category" })
    }
    throw err
  }
})

router.patch("/:id", requireAuth, requireConfig, async (req, res) => {
  const id = Number(req.params.id)
  const name = req.body?.name != null ? String(req.body.name).trim() : null
  const isActive = req.body?.isActive
  if (name === "" ) {
    return res.status(400).json({ error: "Reason name cannot be empty" })
  }
  const result = await query(
    `UPDATE stoppage_reasons
     SET name = COALESCE($2, name),
         is_active = COALESCE($3, is_active)
     WHERE id = $1
     RETURNING id, category_id, name, is_active`,
    [id, name, typeof isActive === "boolean" ? isActive : null],
  )
  if (!result.rows[0]) return res.status(404).json({ error: "Reason not found" })
  res.json({ reason: result.rows[0] })
})

router.patch("/:id/deactivate", requireAuth, requireConfig, async (req, res) => {
  const result = await query(
    `UPDATE stoppage_reasons SET is_active = FALSE WHERE id = $1
     RETURNING id, category_id, name, is_active`,
    [req.params.id],
  )
  if (!result.rows[0]) return res.status(404).json({ error: "Reason not found" })
  res.json({ reason: result.rows[0] })
})

export default router
