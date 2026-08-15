import { useEffect, useMemo, useState } from "react"
import { io } from "socket.io-client"
import { api } from "../api/client"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import AppNav from "./AppNav"
import Breadcrumbs from "./Breadcrumbs"
import MachineCard from "./MachineCard"
import OffReasonModal from "./OffReasonModal"
import { EmptyState, ErrorState, LoadingState } from "./ui/StateViews"
import "../styles/layout.css"
import "./Dashboard.css"

export default function Dashboard() {
  const { canControl } = useAuth()
  const { showToast } = useToast()
  const [mills, setMills] = useState([])
  const [filter, setFilter] = useState("all")
  const [hallFilter, setHallFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [offTarget, setOffTarget] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [lastSync, setLastSync] = useState(null)

  async function loadMills() {
    try {
      const data = await api.mills()
      setMills(data.mills)
      setLastSync(new Date())
      setError("")
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const lastSyncLabel = lastSync
    ? lastSync.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : "—"

  useEffect(() => {
    loadMills()
    const socket = io(api.url, { transports: ["websocket", "polling"] })
    socket.on("mills:updated", () => {
      loadMills()
    })
    const poll = window.setInterval(loadMills, 8000)
    return () => {
      socket.close()
      window.clearInterval(poll)
    }
  }, [])

  const halls = useMemo(
    () => [...new Set(mills.map((m) => m.hallName).filter(Boolean))],
    [mills],
  )

  const stats = useMemo(() => {
    const running = mills.filter((m) => m.status === "RUNNING").length
    return { total: mills.length, running, stopped: mills.length - running }
  }, [mills])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return mills.filter((m) => {
      if (filter === "on" && m.status !== "RUNNING") return false
      if (filter === "off" && m.status !== "STOPPED") return false
      if (hallFilter !== "all" && m.hallName !== hallFilter) return false
      if (query) {
        const haystack = [m.code, m.name, m.hallName].filter(Boolean).join(" ").toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  }, [mills, filter, hallFilter, search])

  async function handleToggle(mill) {
    if (!canControl) return
    if (mill.status === "RUNNING") {
      setOffTarget(mill)
      return
    }
    try {
      await api.startMill(mill.id)
      await loadMills()
      showToast(`${mill.code} is running`)
    } catch (err) {
      showToast(err.message, "warn")
    }
  }

  async function confirmOff({ categoryId, reasonId, comment }) {
    if (!offTarget) return
    try {
      await api.stopMill(offTarget.id, { categoryId, reasonId, comment })
      showToast(`${offTarget.code} stopped`, "warn")
      setOffTarget(null)
      await loadMills()
    } catch (err) {
      showToast(err.message, "warn")
    }
  }

  return (
    <div className="dash">
      <AppNav />
      <Breadcrumbs />

      <section className="dash-hero">
        <div className="dash-hero-copy">
          <p className="eyebrow">Live Mill Overview</p>
          <h1 className="dash-title-desktop">{canControl ? "Control Your Mills" : "Monitor Mill Status"}</h1>
          <h1 className="dash-title-mobile">{canControl ? "Mills" : "Monitor"}</h1>
          <p className="sub">
            {canControl
              ? "Stop a mill only with a category, reason, and optional comment."
              : "View live status and stoppage reasons. Officers and engineers can start or stop mills."}
          </p>
        </div>

        <div className="dash-hero-side">
          <div className="dash-top-meta">
            <div className="live-indicator" role="status" aria-live="polite">
              <div className="live-indicator-row">
                <span className="live-dot" aria-hidden="true" />
                <strong>LIVE</strong>
              </div>
              <p>Last sync: {lastSyncLabel}</p>
            </div>
            <div className="mini-stats" aria-label="Mill counts">
              <span className="mini-stat on">{stats.running} run</span>
              <span className="mini-stat off">{stats.stopped} stop</span>
            </div>
          </div>

          <div className="stat-strip">
            <div className="stat">
              <span>Total</span>
              <strong>{stats.total}</strong>
            </div>
            <div className="stat on">
              <span>Running</span>
              <strong>{stats.running}</strong>
            </div>
            <div className="stat off">
              <span>Stopped</span>
              <strong>{stats.stopped}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="mill-controls" aria-label="Mill filters">
        <div className="mill-control-group mill-control-view">
          <span className="mill-control-label">View</span>
          <div className="mill-segment">
            {[
              ["all", `All (${stats.total})`],
              ["on", "Running"],
              ["off", "Stopped"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={filter === key ? "mill-segment-btn active" : "mill-segment-btn"}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mill-control-row">
          <div className="mill-control-group mill-control-search">
            <label className="mill-control-label" htmlFor="mill-search">
              Search
            </label>
            <input
              id="mill-search"
              type="search"
              className="mill-search"
              placeholder="Search mills"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="mill-control-group mill-control-hall">
            <label className="mill-control-label" htmlFor="hall-filter">
              Hall
            </label>
            <select
              id="hall-filter"
              className="mill-select"
              value={hallFilter}
              onChange={(e) => setHallFilter(e.target.value)}
            >
              <option value="all">All Halls</option>
              {halls.map((hall) => (
                <option key={hall} value={hall}>
                  {hall}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error ? <ErrorState message={error} onRetry={loadMills} /> : null}
      {loading ? <LoadingState label="Loading mills…" /> : null}

      {!loading && !error && visible.length === 0 ? (
        <EmptyState title="No Mills Match Your Filters" message="Try a different view, hall, or search term." />
      ) : null}

      <section className="machine-grid">
        {!loading &&
          visible.map((machine, index) => (
            <MachineCard
              key={machine.id}
              machine={machine}
              canControl={canControl}
              index={index}
              onToggle={handleToggle}
            />
          ))}
      </section>

      {offTarget ? (
        <OffReasonModal
          machine={offTarget}
          onClose={() => setOffTarget(null)}
          onConfirm={confirmOff}
        />
      ) : null}
    </div>
  )
}
