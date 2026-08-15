import { Router } from "express"
import { query } from "../db/pool.js"
import { requireAuth, requireAnalytics } from "../middleware/auth.js"

const router = Router()
router.use(requireAuth, requireAnalytics)

function dateFilters(req) {
  const clauses = []
  const params = []
  function add(sql, value) {
    params.push(value)
    clauses.push(sql.replace("?", `$${params.length}`))
  }
  if (req.query.from) add("s.started_at >= ?", req.query.from)
  if (req.query.to) add("s.started_at < (?::timestamptz + INTERVAL '1 day')", req.query.to)
  if (req.query.millId) add("s.mill_id = ?", Number(req.query.millId))
  if (req.query.hallId) add("m.hall_id = ?", Number(req.query.hallId))
  if (req.query.categoryId) add("s.category_id = ?", Number(req.query.categoryId))
  if (req.query.reasonId) add("s.reason_id = ?", Number(req.query.reasonId))
  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params }
}

const JOIN = `
  FROM stoppages s
  JOIN mills m ON m.id = s.mill_id
  JOIN stoppage_categories c ON c.id = s.category_id
  JOIN stoppage_reasons r ON r.id = s.reason_id
`

function durationExpr() {
  return "COALESCE(s.duration_seconds, EXTRACT(EPOCH FROM (COALESCE(s.ended_at, NOW()) - s.started_at))::INT)"
}

router.get("/summary", async (req, res) => {
  const { where, params } = dateFilters(req)
  const result = await query(
    `SELECT
       COUNT(*)::INT AS occurrences,
       COALESCE(SUM(${durationExpr()}), 0)::INT AS total_seconds,
       COALESCE(AVG(${durationExpr()}), 0)::INT AS avg_seconds
     ${JOIN}
     ${where}`,
    params,
  )
  res.json(result.rows[0])
})

router.get("/by-mill", async (req, res) => {
  const { where, params } = dateFilters(req)
  const result = await query(
    `SELECT
       m.id AS mill_id,
       m.code AS mill_code,
       COUNT(*)::INT AS occurrences,
       COALESCE(SUM(${durationExpr()}), 0)::INT AS total_seconds
     ${JOIN}
     ${where}
     GROUP BY m.id, m.code
     ORDER BY total_seconds DESC`,
    params,
  )
  res.json({ mills: result.rows })
})

router.get("/by-category", async (req, res) => {
  const { where, params } = dateFilters(req)
  const result = await query(
    `SELECT
       c.id AS category_id,
       c.name AS category_name,
       COUNT(*)::INT AS occurrences,
       COALESCE(SUM(${durationExpr()}), 0)::INT AS total_seconds
     ${JOIN}
     ${where}
     GROUP BY c.id, c.name
     ORDER BY total_seconds DESC`,
    params,
  )
  res.json({ categories: result.rows })
})

router.get("/top-reasons", async (req, res) => {
  const { where, params } = dateFilters(req)
  const result = await query(
    `SELECT
       r.id AS reason_id,
       r.name AS reason_name,
       c.name AS category_name,
       COUNT(*)::INT AS occurrences,
       COALESCE(SUM(${durationExpr()}), 0)::INT AS total_seconds,
       COALESCE(AVG(${durationExpr()}), 0)::INT AS avg_seconds
     ${JOIN}
     ${where}
     GROUP BY r.id, r.name, c.name
     ORDER BY occurrences DESC, total_seconds DESC
     LIMIT 10`,
    params,
  )
  res.json({ reasons: result.rows })
})

router.get("/trends", async (req, res) => {
  const bucket = ["day", "week", "month"].includes(req.query.bucket)
    ? req.query.bucket
    : "day"
  const trunc = bucket === "week" ? "week" : bucket === "month" ? "month" : "day"
  const { where, params } = dateFilters(req)
  const result = await query(
    `SELECT
       date_trunc('${trunc}', s.started_at) AS bucket,
       COUNT(*)::INT AS occurrences,
       COALESCE(SUM(${durationExpr()}), 0)::INT AS total_seconds
     ${JOIN}
     ${where}
     GROUP BY 1
     ORDER BY 1`,
    params,
  )
  res.json({
    bucket,
    points: result.rows.map((row) => ({
      bucket: row.bucket,
      occurrences: row.occurrences,
      totalSeconds: row.total_seconds,
    })),
  })
})

export default router
