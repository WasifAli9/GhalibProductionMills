import { Link, useLocation } from "react-router-dom"
import "./Breadcrumbs.css"

const ROUTE_LABELS = {
  "/": "Dashboard",
  "/history": "History",
  "/analytics": "Analytics",
  "/reasons": "Reasons",
  "/mills": "Mills",
  "/login": "Login",
}

export default function Breadcrumbs({ items }) {
  const location = useLocation()

  const crumbs =
    items ||
    (() => {
      const path = location.pathname === "/" ? "/" : location.pathname.replace(/\/$/, "")
      if (path === "/") {
        return [{ label: "Dashboard", to: null }]
      }
      return [
        { label: "Dashboard", to: "/" },
        { label: ROUTE_LABELS[path] || path.replace("/", ""), to: null },
      ]
    })()

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1
          return (
            <li key={`${crumb.label}-${index}`}>
              {index > 0 ? <span className="breadcrumb-sep" aria-hidden="true">/</span> : null}
              {isLast || !crumb.to ? (
                <span className="breadcrumb-current" aria-current={isLast ? "page" : undefined}>
                  {crumb.label}
                </span>
              ) : (
                <Link to={crumb.to} className="breadcrumb-link">
                  {crumb.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
