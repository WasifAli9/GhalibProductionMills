import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import ThemeToggle from "./ThemeToggle"
import "./Login.css"

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: `${(i * 7.3) % 100}%`,
        delay: `${(i % 7) * 0.35}s`,
        size: 4 + (i % 5) * 3,
        duration: `${8 + (i % 5)}s`,
      })),
    [],
  )

  function fillDemo(role) {
    setError("")
    if (role === "officer") {
      setUsername("officer1")
      setPassword("officer123")
    } else if (role === "engineer") {
      setUsername("engineer")
      setPassword("engineer123")
    } else {
      setUsername("management")
      setPassword("manage123")
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate("/")
    } catch (err) {
      setError(err.message || "Invalid username or password")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <ThemeToggle className="login" />
      <div className="login-atmosphere" aria-hidden="true">
        <span className="orb orb-a" />
        <span className="orb orb-b" />
        <span className="orb orb-c" />
        <div className="particle-field">
          {particles.map((p) => (
            <span
              key={p.id}
              className="particle"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
        <div className="grid-floor" />
      </div>

      <section className="login-hero">
        <div className="brand-lockup">
          <img src="/logo.jpg" alt="Ghalib International" className="brand-logo" />
          <p className="brand-name">
            <span className="brand-ghalib">Ghalib</span>
            <span className="brand-intl">International</span>
          </p>
        </div>
        <h1>
          Staff Access
          <span> For Mill Control.</span>
        </h1>
        <p className="hero-copy">
          Sign in to view live mill status. Officers stop and start mills.
          Engineers manage reasons. Management reviews history and analytics.
        </p>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit}>
          <div className="login-card-glow" aria-hidden="true" />
          <header>
            <h2>Staff Login</h2>
            <p>Sign in with your assigned role</p>
          </header>

          <label>
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="officer1"
              autoComplete="username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </label>

          {error ? <p className="login-error">{error}</p> : null}

          <button className="btn-primary login-submit" type="submit" disabled={loading}>
            {loading ? <span className="btn-spinner" /> : null}
            {loading ? "Signing in…" : "Login"}
          </button>

          <div className="demo-row">
            <span>Quick demo</span>
            <div>
              <button type="button" className="chip" onClick={() => fillDemo("officer")}>
                Officer
              </button>
              <button type="button" className="chip" onClick={() => fillDemo("engineer")}>
                Engineer
              </button>
              <button type="button" className="chip" onClick={() => fillDemo("management")}>
                Management
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}
