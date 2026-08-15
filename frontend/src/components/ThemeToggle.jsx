import { useTheme } from "../context/ThemeContext"
import "./ThemeToggle.css"

export default function ThemeToggle({ className = "" }) {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? "Light Mode" : "Dark Mode"

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={label}
      data-tooltip={label}
    >
      <span aria-hidden="true">{isDark ? "☀" : "☾"}</span>
    </button>
  )
}
