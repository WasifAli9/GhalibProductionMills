import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { AuthProvider, useAuth } from "./context/AuthContext"
import { ThemeProvider } from "./context/ThemeContext"
import { ToastProvider } from "./context/ToastContext"
import Dashboard from "./components/Dashboard"
import Login from "./components/Login"
import AnalyticsPage from "./pages/AnalyticsPage"
import HistoryPage from "./pages/HistoryPage"
import MillsConfigPage from "./pages/MillsConfigPage"
import ReasonsPage from "./pages/ReasonsPage"
import "./styles/layout.css"
import "./App.css"

function AuthGate({ children }) {
  const { ready } = useAuth()
  if (!ready) {
    return (
      <div className="auth-loading">
        <div className="auth-loading-inner">
          <span className="ui-spinner" aria-hidden="true" />
          <p>Loading…</p>
        </div>
      </div>
    )
  }
  return children
}

function RequireAuth({ children }) {
  const { isLoggedIn } = useAuth()
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return children
}

function GuestOnly({ children }) {
  const { isLoggedIn } = useAuth()
  if (isLoggedIn) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthGate>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <GuestOnly>
                      <Login />
                    </GuestOnly>
                  }
                />
                <Route
                  path="/"
                  element={
                    <RequireAuth>
                      <Dashboard />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <RequireAuth>
                      <HistoryPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <RequireAuth>
                      <AnalyticsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/reasons"
                  element={
                    <RequireAuth>
                      <ReasonsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/mills"
                  element={
                    <RequireAuth>
                      <MillsConfigPage />
                    </RequireAuth>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AuthGate>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
