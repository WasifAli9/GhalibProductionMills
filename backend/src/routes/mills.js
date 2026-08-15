import { Router } from "express"
import { pool, query } from "../db/pool.js"
import { mapMill, MILL_SELECT } from "../lib/mills.js"
import { emitMillsUpdated } from "../lib/realtime.js"
import { requireAuth, requireConfig, requireControl } from "../middleware/auth.js"

const router = Router()

router.get("/", requireAuth, async (_req, res) => {
  const result = await query(
    `${MILL_SELECT} WHERE m.is_active = TRUE ORDER BY m.sort_order, m.code`,
  )
  res.json({ mills: result.rows.map(mapMill) })
})

router.get("/:id", requireAuth, async (req, res) => {
  const result = await query(`${MILL_SELECT} WHERE m.id = $1`, [req.params.id])
  if (!result.rows[0]) return res.status(404).json({ error: "Mill not found" })
  res.json({ mill: mapMill(result.rows[0]) })
})

router.post("/", requireAuth, requireConfig, async (req, res) => {
  const code = String(req.body?.code || "").trim().toUpperCase()
  const name = String(req.body?.name || "").trim() || `Mill ${code}`
  const hallId = req.body?.hallId ? Number(req.body.hallId) : null
  if (!code) return res.status(400).json({ error: "Mill code is required" })

  const sort = await query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM mills")
  try {
    const inserted = await query(
      `INSERT INTO mills (code, name, hall_id, sort_order)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [code, name, hallId, sort.rows[0].next],
    )
    const mill = await query(`${MILL_SELECT} WHERE m.id = $1`, [inserted.rows[0].id])
    emitMillsUpdated({ millId: inserted.rows[0].id, action: "CREATED" })
    res.status(201).json({ mill: mapMill(mill.rows[0]) })
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "A mill with this code already exists" })
    }
    throw err
  }
})

router.post("/:id/stop", requireAuth, requireControl, async (req, res) => {
  const millId = Number(req.params.id)
  const categoryId = Number(req.body?.categoryId)
  const reasonId = Number(req.body?.reasonId)
  const comment = String(req.body?.comment || "").trim()

  if (!categoryId || !reasonId) {
    return res.status(400).json({ error: "Category and reason are required" })
  }

  const millRes = await query("SELECT id, status, current_stoppage_id FROM mills WHERE id = $1 AND is_active = TRUE", [millId])
  const mill = millRes.rows[0]
  if (!mill) return res.status(404).json({ error: "Mill not found" })
  if (mill.status === "STOPPED") {
    return res.status(409).json({ error: "Mill is already stopped" })
  }

  const reasonRes = await query(
    `SELECT r.id, r.name, r.is_active, c.id AS category_id, c.name AS category_name
     FROM stoppage_reasons r
     JOIN stoppage_categories c ON c.id = r.category_id
     WHERE r.id = $1`,
    [reasonId],
  )
  const reason = reasonRes.rows[0]
  if (!reason || !reason.is_active) {
    return res.status(400).json({ error: "Invalid or inactive reason" })
  }
  if (reason.category_id !== categoryId) {
    return res.status(400).json({ error: "Reason does not belong to the selected category" })
  }
  if (reason.category_name === "Other" && !comment) {
    return res.status(400).json({ error: "Comment is required when reason is Other" })
  }

  const cx = await pool.connect()
  try {
    await cx.query("BEGIN")
    const stoppage = await cx.query(
      `INSERT INTO stoppages (mill_id, category_id, reason_id, comment, created_by, updated_by)
       VALUES ($1, $2, $3, $4, $5, $5)
       RETURNING id, started_at`,
      [millId, categoryId, reasonId, comment || null, req.user.id],
    )
    await cx.query(
      `UPDATE mills
       SET status = 'STOPPED', current_stoppage_id = $2, updated_at = NOW()
       WHERE id = $1`,
      [millId, stoppage.rows[0].id],
    )
    await cx.query(
      `INSERT INTO status_events (mill_id, action, stoppage_id, user_id)
       VALUES ($1, 'STOP', $2, $3)`,
      [millId, stoppage.rows[0].id, req.user.id],
    )
    await cx.query("COMMIT")
  } catch (err) {
    await cx.query("ROLLBACK")
    throw err
  } finally {
    cx.release()
  }

  const updated = await query(`${MILL_SELECT} WHERE m.id = $1`, [millId])
  emitMillsUpdated({ millId, action: "STOP" })
  res.json({ mill: mapMill(updated.rows[0]) })
})

router.post("/:id/start", requireAuth, requireControl, async (req, res) => {
  const millId = Number(req.params.id)
  const millRes = await query(
    "SELECT id, status, current_stoppage_id FROM mills WHERE id = $1 AND is_active = TRUE",
    [millId],
  )
  const mill = millRes.rows[0]
  if (!mill) return res.status(404).json({ error: "Mill not found" })
  if (mill.status === "RUNNING") {
    return res.status(409).json({ error: "Mill is already running" })
  }

  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    if (mill.current_stoppage_id) {
      await client.query(
        `UPDATE stoppages
         SET ended_at = NOW(),
             duration_seconds = EXTRACT(EPOCH FROM (NOW() - started_at))::INT,
             updated_by = $2
         WHERE id = $1 AND ended_at IS NULL`,
        [mill.current_stoppage_id, req.user.id],
      )
    }
    await client.query(
      `UPDATE mills
       SET status = 'RUNNING', current_stoppage_id = NULL, updated_at = NOW()
       WHERE id = $1`,
      [millId],
    )
    await client.query(
      `INSERT INTO status_events (mill_id, action, stoppage_id, user_id)
       VALUES ($1, 'START', $2, $3)`,
      [millId, mill.current_stoppage_id, req.user.id],
    )
    await client.query("COMMIT")
  } catch (err) {
    await client.query("ROLLBACK")
    throw err
  } finally {
    client.release()
  }

  const updated = await query(`${MILL_SELECT} WHERE m.id = $1`, [millId])
  emitMillsUpdated({ millId, action: "START" })
  res.json({ mill: mapMill(updated.rows[0]) })
})

export default router
