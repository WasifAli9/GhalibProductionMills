import { useEffect, useState } from "react"
import { api, formatDuration, formatTime } from "../api/client"
import PageLayout, { RequireRole } from "../components/layout/PageLayout"
import StoppageDetailModal from "../components/StoppageDetailModal"
import { EmptyState, ErrorState, LoadingState } from "../components/ui/StateViews"
import { formatUserLabel } from "../utils/userLabel"
import "../components/ui/ui.css"
import "../components/StoppageDetailModal.css"
import "./Pages.css"

const emptyFilters = {
  from: "",
  to: "",
  millId: "",
  hallId: "",
  categoryId: "",
  reasonId: "",
  userId: "",
}

export default function HistoryPage() {
  const [filters, setFilters] = useState(emptyFilters)
  const [rows, setRows] = useState([])
  const [mills, setMills] = useState([])
  const [halls, setHalls] = useState([])
  const [categories, setCategories] = useState([])
  const [users, setUsers] = useState([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    Promise.all([api.mills(), api.halls(), api.reasons(), api.users()])
      .then(([m, h, r, u]) => {
        setMills(m.mills)
        setHalls(h.halls)
        setCategories(r.categories)
        setUsers(u.users)
      })
      .catch((err) => setError(err.message))
  }, [])

  async function load(next = filters) {
    setRefreshing(true)
    try {
      const data = await api.stoppages(next)
      setRows(data.stoppages)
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

  const reasons = categories.flatMap((c) => c.reasons || [])

  function setField(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <RequireRole allow="canHistory">
      <PageLayout title="Stoppage History" subtitle="Tap a record to see the full stop → start timeline.">
        <form
          className="filter-grid"
          onSubmit={(e) => {
            e.preventDefault()
            load()
          }}
        >
          <label>
            From
            <input type="date" value={filters.from} onChange={(e) => setField("from", e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={filters.to} onChange={(e) => setField("to", e.target.value)} />
          </label>
          <label>
            Hall
            <select value={filters.hallId} onChange={(e) => setField("hallId", e.target.value)}>
              <option value="">All halls</option>
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mill
            <select value={filters.millId} onChange={(e) => setField("millId", e.target.value)}>
              <option value="">All mills</option>
              {mills.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select value={filters.categoryId} onChange={(e) => setField("categoryId", e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reason
            <select value={filters.reasonId} onChange={(e) => setField("reasonId", e.target.value)}>
              <option value="">All reasons</option>
              {reasons.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            User
            <select value={filters.userId} onChange={(e) => setField("userId", e.target.value)}>
              <option value="">All users</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <div className="filter-actions">
            <button className="nav-btn active" type="submit" disabled={refreshing}>
              {refreshing ? "Applying…" : "Apply"}
            </button>
            <button
              className="nav-btn ghost"
              type="button"
              disabled={refreshing}
              onClick={() => {
                setFilters(emptyFilters)
                load(emptyFilters)
              }}
            >
              Reset
            </button>
          </div>
        </form>

        {error ? <ErrorState message={error} onRetry={() => load()} /> : null}
        {loading ? <LoadingState label="Loading stoppage history…" /> : null}

        {!loading && !error ? (
          <div className="history-card-list">
            {rows.length === 0 ? (
              <EmptyState title="No stoppages found" message="Try adjusting your filters." />
            ) : (
              rows.map((row) => {
                const duration = formatDuration(
                  row.durationSeconds ??
                    (row.startedAt
                      ? Math.floor((Date.now() - new Date(row.startedAt).getTime()) / 1000)
                      : null),
                )
                return (
                  <button key={row.id} type="button" className="history-card" onClick={() => setSelected(row)}>
                    <div className="history-card-top">
                      <span className="history-card-mill">
                        {row.millCode}
                        {row.hallName ? ` · ${row.hallName}` : ""}
                      </span>
                      <span className={`history-card-badge ${row.open ? "open" : "closed"}`}>
                        {row.open ? "Still stopped" : "Resolved"}
                      </span>
                    </div>
                    <p className="history-card-reason">
                      {[row.categoryName, row.reasonName].filter(Boolean).join(" · ") || "—"}
                    </p>
                    <div className="history-card-timeline">
                      <div>
                        <strong>Stopped:</strong> {formatTime(row.startedAt)} —{" "}
                        {formatUserLabel(row.userName, row.userRole)}
                      </div>
                      <div>
                        <strong>Started again:</strong>{" "}
                        {row.open
                          ? "Not yet"
                          : `${formatTime(row.endedAt)} — ${formatUserLabel(row.endedByName, row.endedByRole)}`}
                      </div>
                    </div>
                    <div className="history-card-foot">
                      <span>Downtime {duration}</span>
                      <span className="tap-hint">View details →</span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        ) : null}

        {selected ? <StoppageDetailModal stoppage={selected} onClose={() => setSelected(null)} /> : null}
      </PageLayout>
    </RequireRole>
  )
}
