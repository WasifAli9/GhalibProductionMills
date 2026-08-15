import jwt from "jsonwebtoken"

const CONTROL_ROLES = new Set(["officer", "engineer"])
const ANALYTICS_ROLES = new Set(["engineer", "management"])
const CONFIG_ROLES = new Set(["engineer"])
const HISTORY_ROLES = new Set(["engineer", "management", "officer"])

export function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "12h" },
  )
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : null
  if (!token) {
    req.user = null
    return next()
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    req.user = null
  }
  next()
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ""
  const token = header.startsWith("Bearer ") ? header.slice(7) : null
  if (!token) {
    return res.status(401).json({ error: "Login required" })
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" })
  }
}

export function requireRole(roles) {
  const allowed = new Set(roles)
  return (req, res, next) => {
    if (!req.user || !allowed.has(req.user.role)) {
      return res.status(403).json({ error: "Not permitted for this role" })
    }
    next()
  }
}

export const requireControl = requireRole([...CONTROL_ROLES])
export const requireAnalytics = requireRole([...ANALYTICS_ROLES])
export const requireConfig = requireRole([...CONFIG_ROLES])
export const requireHistory = requireRole([...HISTORY_ROLES])
