const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5006"

export function getToken() {
  return localStorage.getItem("mill_token")
}

export function setToken(token) {
  if (token) localStorage.setItem("mill_token", token)
  else localStorage.removeItem("mill_token")
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) }
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json"
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(data.error || "Request failed")
    error.status = res.status
    throw error
  }
  return data
}

export const api = {
  url: API_URL,
  login: (username, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  updateProfile: (payload) =>
    request("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  changePassword: (payload) =>
    request("/api/auth/password", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  me: () => request("/api/auth/me"),
  mills: () => request("/api/mills"),
  startMill: (id) => request(`/api/mills/${id}/start`, { method: "POST" }),
  stopMill: (id, payload) =>
    request(`/api/mills/${id}/stop`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createMill: (payload) =>
    request("/api/mills", { method: "POST", body: JSON.stringify(payload) }),
  reasons: () => request("/api/reasons"),
  createReason: (payload) =>
    request("/api/reasons", { method: "POST", body: JSON.stringify(payload) }),
  updateReason: (id, payload) =>
    request(`/api/reasons/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deactivateReason: (id) =>
    request(`/api/reasons/${id}/deactivate`, { method: "PATCH" }),
  stoppages: (params = {}) => {
    const q = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== "" && v != null) q.set(k, v)
    })
    const qs = q.toString()
    return request(`/api/stoppages${qs ? `?${qs}` : ""}`)
  },
  halls: () => request("/api/halls"),
  users: () => request("/api/users"),
  analytics: {
    summary: (params) => analytics("/api/analytics/summary", params),
    byMill: (params) => analytics("/api/analytics/by-mill", params),
    byCategory: (params) => analytics("/api/analytics/by-category", params),
    topReasons: (params) => analytics("/api/analytics/top-reasons", params),
    trends: (params) => analytics("/api/analytics/trends", params),
  },
}

function analytics(path, params = {}) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v != null) q.set(k, v)
  })
  const qs = q.toString()
  return request(`${path}${qs ? `?${qs}` : ""}`)
}

export function formatDuration(seconds) {
  if (seconds == null) return "—"
  const s = Math.max(0, Number(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h && m) return `${h}h ${m}m`
  if (h) return `${h}h`
  if (m) return `${m}m`
  return `${s}s`
}

export function formatTime(iso) {
  if (!iso) return "—"
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
