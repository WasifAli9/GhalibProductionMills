import { useTheme } from "../../context/ThemeContext"
import {
  categoryPieColor,
  formatChartHours,
  formatTrendLabel,
  RoundedTopBar,
  useChartTheme,
} from "./chartUtils"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { EmptyState } from "../ui/StateViews"
import "../ui/ui.css"
import "./TrendChart.css"

function ChartEmpty({ message = "No data for the selected period." }) {
  return (
    <div className="chart-empty">
      <EmptyState title="No Chart Data" message={message} />
    </div>
  )
}

function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label || payload[0]?.name}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color || entry.payload?.fill }}>
          {entry.name}: {formatter ? formatter(entry.value) : entry.value}
        </p>
      ))}
    </div>
  )
}

export default function TrendChart({ title, subtitle, data, dataKey, nameKey, bucket, formatter }) {
  const { isDark } = useTheme()
  const colors = useChartTheme(isDark)
  const fmt = formatter || formatChartHours

  const rows = data.map((row) => ({
    ...row,
    label: row.label || formatTrendLabel(row.bucket, bucket),
  }))

  const hasData = rows.some((row) => Number(row[dataKey]) > 0)

  return (
    <article className="trend-chart-card">
      <header className="trend-chart-head">
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>
      <div className="trend-chart-body">
        {!hasData ? (
          <ChartEmpty />
        ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={rows} barCategoryGap="28%" margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid stroke={colors.grid} strokeDasharray="4 6" vertical={false} />
            <XAxis
              dataKey={nameKey || "label"}
              axisLine={false}
              tickLine={false}
              tick={{ fill: colors.axis, fontSize: 12 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: colors.axis, fontSize: 12 }}
              tickFormatter={(v) => fmt(v)}
              width={48}
            />
            <Tooltip
              cursor={{ fill: isDark ? "rgba(34, 211, 238, 0.06)" : "rgba(6, 182, 212, 0.08)" }}
              content={<ChartTooltip formatter={fmt} />}
            />
            <Bar dataKey={dataKey} name="Downtime" fill={colors.bar} shape={<RoundedTopBar />} maxBarSize={42} minPointSize={3} />
          </BarChart>
        </ResponsiveContainer>
        )}
      </div>
    </article>
  )
}

export function CategoryBarChart({ title, subtitle, data }) {
  const { isDark } = useTheme()
  const colors = useChartTheme(isDark)

  const rows = (data || []).map((row) => ({
    ...row,
    name: row.category_name,
    value: Number(row.total_seconds) || 0,
    fill: categoryPieColor(row.category_name, colors.pie),
  }))

  const total = rows.reduce((sum, row) => sum + row.value, 0)

  return (
    <article className="trend-chart-card">
      <header className="trend-chart-head">
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>
      <div className="trend-chart-body pie-chart-body">
        {total <= 0 ? (
          <ChartEmpty message="No category downtime recorded yet." />
        ) : (
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={rows}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="48%"
              innerRadius={0}
              outerRadius={96}
              paddingAngle={3}
              stroke={isDark ? "#0f172a" : "#ffffff"}
              strokeWidth={3}
            >
              {rows.map((row) => (
                <Cell key={row.name} fill={row.fill} />
              ))}
            </Pie>
            <Tooltip
              content={
                <ChartTooltip
                  formatter={(value) => {
                    const pct = total > 0 ? Math.round((Number(value) / total) * 100) : 0
                    return `${formatChartHours(value)} (${pct}%)`
                  }}
                />
              }
            />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              formatter={(value) => <span className="pie-legend-label">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
        )}
      </div>
    </article>
  )
}

export function MillBarChart({ title, subtitle, data }) {
  const { isDark } = useTheme()
  const colors = useChartTheme(isDark)
  const hasData = (data || []).some((row) => Number(row.total_seconds) > 0)

  return (
    <article className="trend-chart-card">
      <header className="trend-chart-head">
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </header>
      <div className="trend-chart-body">
        {!hasData ? (
          <ChartEmpty message="No mill downtime recorded yet." />
        ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} barCategoryGap="24%" margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid stroke={colors.grid} strokeDasharray="4 6" vertical={false} />
            <XAxis
              dataKey="mill_code"
              axisLine={false}
              tickLine={false}
              tick={{ fill: colors.axis, fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: colors.axis, fontSize: 12 }}
              tickFormatter={formatChartHours}
              width={48}
            />
            <Tooltip cursor={{ fill: isDark ? "rgba(34, 211, 238, 0.06)" : "rgba(6, 182, 212, 0.08)" }} content={<ChartTooltip formatter={formatChartHours} />} />
            <Bar dataKey="total_seconds" name="Downtime" fill={colors.barAlt} shape={<RoundedTopBar />} maxBarSize={36} minPointSize={3} />
          </BarChart>
        </ResponsiveContainer>
        )}
      </div>
    </article>
  )
}
