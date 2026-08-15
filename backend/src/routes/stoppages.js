import { Router } from "express"
import { query } from "../db/pool.js"
import { requireAuth, requireHistory } from "../middleware/auth.js"

const router = Router()

router.get("/", requireAuth, requireHistory, async (req, res) => {
  const { from, to, millId, hallId, categoryId, reasonId, userId } = req.query
  const clauses = []
  const params = []

  function add(sql, value) {
    params.push(value)
    clauses.push(sql.replace(/\?/g, () => `$${params.length}`))
  }

  if (from) add("s.started_at >= ?", from)
  if (to) add("s.started_at < (?::timestamptz + INTERVAL '1 day')", to)
  if (millId) add("s.mill_id = ?", Number(millId))
  if (hallId) add("m.hall_id = ?", Number(hallId))
  if (categoryId) add("s.category_id = ?", Number(categoryId))
  if (reasonId) add("s.reason_id = ?", Number(reasonId))
  if (userId) {
    const id = Number(userId)
    params.push(id)
    const a = `$${params.length}`
    params.push(id)
    const b = `$${params.length}`
    clauses.push(`(s.created_by = ${a} OR s.updated_by = ${b})`)
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : ""
  const result = await query(
    `SELECT
       s.id,
       s.comment,
       s.started_at,
       s.ended_at,
       s.duration_seconds,
       m.id AS mill_id,
       m.code AS mill_code,
       m.name AS mill_name,
       h.id AS hall_id,
       h.name AS hall_name,
       c.id AS category_id,
       c.name AS category_name,
       r.id AS reason_id,
       r.name AS reason_name,
       stopper.id AS user_id,
       stopper.name AS user_name,
       stopper.role AS user_role,
       starter.id AS ended_by_id,
       starter.name AS ended_by_name,
       starter.role AS ended_by_role
     FROM stoppages s
     JOIN mills m ON m.id = s.mill_id
     LEFT JOIN halls h ON h.id = m.hall_id
     JOIN stoppage_categories c ON c.id = s.category_id
     JOIN stoppage_reasons r ON r.id = s.reason_id
     LEFT JOIN users stopper ON stopper.id = s.created_by
     LEFT JOIN users starter ON starter.id = s.updated_by
     ${where}
     ORDER BY s.started_at DESC
     LIMIT 500`,
    params,
  )

  res.json({
    stoppages: result.rows.map((row) => ({
      id: row.id,
      millId: row.mill_id,
      millCode: row.mill_code,
      millName: row.mill_name,
      hallId: row.hall_id,
      hallName: row.hall_name,
      categoryId: row.category_id,
      categoryName: row.category_name,
      reasonId: row.reason_id,
      reasonName: row.reason_name,
      comment: row.comment,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      durationSeconds: row.duration_seconds,
      open: !row.ended_at,
      userId: row.user_id,
      userName: row.user_name,
      userRole: row.user_role,
      endedById: row.ended_at ? row.ended_by_id : null,
      endedByName: row.ended_at ? row.ended_by_name : null,
      endedByRole: row.ended_at ? row.ended_by_role : null,
    })),
  })
})

export default router
