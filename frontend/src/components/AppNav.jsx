import { NavLink } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import ProfileMenu from "./ProfileMenu"
import ThemeToggle from "./ThemeToggle"
import "./AppNav.css"

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: "dashboard" },
  { to: "/history", label: "History", icon: "history", need: "canHistory" },
  { to: "/analytics", label: "Analytics", icon: "analytics", need: "canAnalytics" },
  { to: "/reasons", label: "Reasons", icon: "reasons", need: "canConfig" },
  { to: "/mills", label: "Mills", icon: "mills", need: "canConfig" },
]

function NavIcon({ name }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" }
  if (name === "dashboard") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <circle cx="12" cy="12" r="3" {...common} />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...common} />
      </svg>
    )
  }
  if (name === "history") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M12 8v5l3 2M21 12a9 9 0 11-9-9" {...common} />
      </svg>
    )
  }
  if (name === "analytics") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M4 19V5M4 19h16M8 17V11M12 17V7M16 17v-4" {...common} />
      </svg>
    )
  }
  if (name === "reasons") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" {...common} />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h10" {...common} />
    </svg>
  )
}

export default function AppNav() {
  const auth = useAuth()
  const { isLoggedIn } = auth

  const links = NAV_ITEMS.filter((item) => !item.need || auth[item.need])

  const pills = (
    <nav className="nav-pills" aria-label="Main">
      {links.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) => (isActive ? "nav-pill active" : "nav-pill")}
        >
          <NavIcon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  )

  return (
    <>
      <header className="app-nav">
        <NavLink to="/" className="nav-brand">
          <img src="/logo.jpg" alt="" className="nav-logo" />
          <div className="nav-brand-text">
            <strong className="brand-ghalib">Ghalib</strong>
            <span className="brand-intl">International</span>
          </div>
        </NavLink>

        <div className="nav-pills-desktop">{pills}</div>

        <div className="nav-end">
          <ThemeToggle />
          {isLoggedIn ? (
            <ProfileMenu />
          ) : (
            <NavLink to="/login" className="nav-login">
              Login
            </NavLink>
          )}
        </div>
      </header>

      <div className="nav-pills-mobile">{pills}</div>
    </>
  )
}
