export function RoundedTopBar(props) {
  const { x = 0, y = 0, width = 0, height = 0, fill = "#22d3ee" } = props
  if (!height || height <= 0) return null
  const r = Math.min(10, width / 2, height / 2)
  const left = x
  const right = x + width
  const bottom = y + height
  const top = y

  return (
    <path
      d={`M ${left} ${bottom} L ${left} ${top + r} Q ${left} ${top} ${left + r} ${top} L ${right - r} ${top} Q ${right} ${top} ${right} ${top + r} L ${right} ${bottom} Z`}
      fill={fill}
    />
  )
}

export function formatChartHours(seconds) {
  if (seconds == null) return "0h"
  const h = Number(seconds) / 3600
  if (h >= 1) return `${Math.round(h)}h`
  const m = Math.round(Number(seconds) / 60)
  return m > 0 ? `${m}m` : "0"
}

export function formatTrendLabel(iso, bucket) {
  if (!iso) return ""
  const d = new Date(iso)
  if (bucket === "month") {
    return d.toLocaleDateString(undefined, { month: "short", year: "2-digit" })
  }
  if (bucket === "week") {
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" })
  }
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" })
}

export function useChartTheme(isDark) {
  return {
    bar: isDark ? "#22d3ee" : "#06b6d4",
    barAlt: isDark ? "#14b8a6" : "#0d9488",
    grid: isDark ? "rgba(148, 163, 184, 0.15)" : "rgba(17, 94, 89, 0.12)",
    axis: isDark ? "#94a3b8" : "#64748b",
    tooltipBg: isDark ? "#1e293b" : "#ffffff",
    tooltipBorder: isDark ? "rgba(148, 163, 184, 0.2)" : "rgba(13, 148, 136, 0.15)",
    tooltipText: isDark ? "#f1f5f9" : "#0f172a",
    pie: {
      production: isDark ? "#67e8f9" : "#22d3ee",
      maintenance: isDark ? "#a78bfa" : "#8b5cf6",
      other: isDark ? "#f9a8d4" : "#ec4899",
    },
  }
}

export function categoryPieColor(name, pieColors) {
  const key = String(name || "").toLowerCase()
  if (key.includes("production")) return pieColors.production
  if (key.includes("maintenance")) return pieColors.maintenance
  return pieColors.other
}
