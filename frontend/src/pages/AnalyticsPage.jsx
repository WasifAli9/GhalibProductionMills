import { useEffect, useMemo, useState } from "react"
import { api, formatDuration } from "../api/client"
import PageLayout, { RequireRole } from "../components/layout/PageLayout"
import TrendChart, { CategoryBarChart, MillBarChart } from "../components/charts/TrendChart"
import { ErrorState, LoadingState } from "../components/ui/StateViews"
import "../components/charts/TrendChart.css"
import "../components/ui/ui.css"
import "./Pages.css"

export default function AnalyticsPage() {
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [millId, setMillId] = useState("")
  const [bucket, setBucket] = useState("week")
  const [mills, setMills] = useState([])
  const [summary, setSummary] = useState(null)
  const [byMill, setByMill] = useState([])
  const [byCategory, setByCategory] = useState([])
  const [topReasons, setTopReasons] = useState([])
  const [trends, setTrends] = useState([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const params = useMemo(() => ({ from, to, millId, bucket }), [from, to, millId, bucket])

  const trendSubtitle =
    bucket === "day"
      ? "Stoppage downtime by day"
      : bucket === "month"
        ? "Stoppage downtime by month"
        : "Stoppage downtime by week"

  useEffect(() => {
    api.mills().then((d) => setMills(d.mills)).catch(() => {})
  }, [])

  async function load(next = params) {
    setRefreshing(true)
    try {
      const [s, m, c, t, tr] = await Promise.all([
        api.analytics.summary(next),
        api.analytics.byMill(next),
        api.analytics.byCategory(next),
        api.analytics.topReasons(next),
        api.analytics.trends(next),
      ])
      setSummary(s)
      setByMill(m.mills || [])
      setByCategory(c.categories || [])
      setTopReasons(t.reasons || [])
      setTrends(tr.points || [])
      setError("")
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <RequireRole allow="canAnalytics">
      <PageLayout title="Stoppage Analytics" subtitle="Occurrences, downtime, mill comparison, and top reasons.">
        <form
          className="filter-grid"
          onSubmit={(e) => {
            e.preventDefault()
            load()
          }}
        >
          <label>
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label>
            Mill
            <select value={millId} onChange={(e) => setMillId(e.target.value)}>
              <option value="">All mills</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code}
                </option>
              ))}
            </select>
          </label>
          <label>
            Trend
            <select value={bucket} onChange={(e) => setBucket(e.target.value)}>
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </select>
          </label>
          <div className="filter-actions">
            <button className="nav-btn active" type="submit" disabled={refreshing}>
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </form>

        {error ? <ErrorState message={error} onRetry={() => load()} /> : null}
        {loading ? <LoadingState label="Loading analytics…" /> : null}

        {!loading && !error ? (
          <>
            <div className="stat-strip analytics-stats">
              <div className="stat">
                <span>Occurrences</span>
                <strong>{summary?.occurrences ?? 0}</strong>
              </div>
              <div className="stat on">
                <span>Total downtime</span>
                <strong>{formatDuration(summary?.total_seconds)}</strong>
              </div>
              <div className="stat">
                <span>Average</span>
                <strong>{formatDuration(summary?.avg_seconds)}</strong>
              </div>
            </div>

            <div className="chart-grid">
              <CategoryBarChart
                title="Production Vs Maintenance"
                subtitle="Total downtime by category"
                data={byCategory}
              />
              <MillBarChart
                title="Mill-Wise Downtime"
                subtitle="Compare downtime across mills"
                data={byMill}
              />
              <div className="chart-grid-wide">
                <TrendChart
                  title="Activity Trends"
                  subtitle={trendSubtitle}
                  data={trends}
                  dataKey="totalSeconds"
                  bucket={bucket}
                />
              </div>
            </div>

            <div className="table-wrap">
              <h2>Top 10 Stoppage Reasons</h2>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reason</th>
                    <th>Category</th>
                    <th>Occurrences</th>
                    <th>Total downtime</th>
                    <th>Average</th>
                  </tr>
                </thead>
                <tbody>
                  {topReasons.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="table-empty">
                        No stoppage data for the selected filters.
                      </td>
                    </tr>
                  ) : (
                    topReasons.map((r) => (
                      <tr key={r.reason_id}>
                        <td>{r.reason_name}</td>
                        <td>{r.category_name}</td>
                        <td>{r.occurrences}</td>
                        <td>{formatDuration(r.total_seconds)}</td>
                        <td>{formatDuration(r.avg_seconds)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </PageLayout>
    </RequireRole>
  )
}
