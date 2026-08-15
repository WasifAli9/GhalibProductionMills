import { Router } from "express"
import bcrypt from "bcryptjs"
import { query } from "../db/pool.js"
import { mapUser } from "../lib/users.js"
import { requireAuth, signToken } from "../middleware/auth.js"

const router = Router()
const MAX_AVATAR_CHARS = 600_000

router.post("/login", async (req, res) => {
  const username = String(req.body?.username || "").trim()
  const password = String(req.body?.password || "")
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" })
  }

  const result = await query(
    "SELECT id, name, username, password_hash, role, avatar_url, is_active FROM users WHERE username = $1",
    [username],
  )
  const user = result.rows[0]
  if (!user || !user.is_active) {
    return res.status(401).json({ error: "Invalid username or password" })
  }

  const ok = await bcrypt.compare(password, user.password_hash)
  if (!ok) {
    return res.status(401).json({ error: "Invalid username or password" })
  }

  const safe = mapUser(user)
  res.json({ token: signToken(safe), user: safe })
})

router.get("/me", requireAuth, async (req, res) => {
  const result = await query(
    "SELECT id, name, username, role, avatar_url, is_active FROM users WHERE id = $1",
    [req.user.id],
  )
  const user = result.rows[0]
  if (!user || !user.is_active) {
    return res.status(401).json({ error: "Account is not active" })
  }
  res.json({ user: mapUser(user) })
})

router.patch("/profile", requireAuth, async (req, res) => {
  const name = req.body?.name != null ? String(req.body.name).trim() : null
  const hasAvatar = Object.prototype.hasOwnProperty.call(req.body, "avatarUrl")
  const avatarUrl = hasAvatar
    ? req.body.avatarUrl === null || req.body.avatarUrl === ""
      ? null
      : String(req.body.avatarUrl)
    : undefined

  if (name === "") {
    return res.status(400).json({ error: "Name cannot be empty" })
  }
  if (avatarUrl && avatarUrl.length > MAX_AVATAR_CHARS) {
    return res.status(400).json({ error: "Profile picture is too large" })
  }

  const sets = []
  const params = [req.user.id]
  if (name) {
    params.push(name)
    sets.push(`name = $${params.length}`)
  }
  if (hasAvatar) {
    params.push(avatarUrl)
    sets.push(`avatar_url = $${params.length}`)
  }
  if (sets.length === 0) {
    return res.status(400).json({ error: "Nothing to update" })
  }

  const result = await query(
    `UPDATE users SET ${sets.join(", ")}
     WHERE id = $1
     RETURNING id, name, username, role, avatar_url, is_active`,
    params,
  )
  res.json({ user: mapUser(result.rows[0]) })
})

router.patch("/password", requireAuth, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "")
  const newPassword = String(req.body?.newPassword || "")

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Current and new password are required" })
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters" })
  }

  const result = await query("SELECT password_hash FROM users WHERE id = $1", [req.user.id])
  const row = result.rows[0]
  if (!row) return res.status(404).json({ error: "User not found" })

  const ok = await bcrypt.compare(currentPassword, row.password_hash)
  if (!ok) {
    return res.status(401).json({ error: "Current password is incorrect" })
  }

  const hash = await bcrypt.hash(newPassword, 10)
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [req.user.id, hash])
  res.json({ ok: true })
})

export default router
