import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { api, getToken, setToken } from "../api/client"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setReady(true)
      return
    }
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => {
        setToken(null)
        setUser(null)
      })
      .finally(() => setReady(true))
  }, [])

  const value = useMemo(() => {
    const role = user?.role
    return {
      user,
      ready,
      isLoggedIn: Boolean(user),
      canControl: role === "officer" || role === "engineer",
      canHistory: role === "officer" || role === "engineer" || role === "management",
      canAnalytics: role === "engineer" || role === "management",
      canConfig: role === "engineer",
      async login(username, password) {
        const data = await api.login(username, password)
        setToken(data.token)
        setUser(data.user)
        return data.user
      },
      async updateProfile(payload) {
        const data = await api.updateProfile(payload)
        setUser(data.user)
        return data.user
      },
      async changePassword(currentPassword, newPassword) {
        await api.changePassword({ currentPassword, newPassword })
      },
      logout() {
        setToken(null)
        setUser(null)
      },
    }
  }, [user, ready])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
