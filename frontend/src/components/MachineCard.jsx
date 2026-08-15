import { useEffect, useMemo, useState } from "react"
import { formatTime } from "../api/client"
import { formatUserLabel } from "../utils/userLabel"
import "./MachineCard.css"

function stoppedForLabel(startedAt) {
  if (!startedAt) return null
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `Stopped for ${h}h ${m}m`
  if (m > 0) return `Stopped for ${m} min`
  return "Stopped just now"
}

export default function MachineCard({ machine, canControl, index, onToggle }) {
  const isOn = machine.status === "RUNNING"
  const reasonLabel = [machine.categoryName, machine.reasonName].filter(Boolean).join(" · ")
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    if (isOn || !machine.stoppageStartedAt) return undefined
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [isOn, machine.stoppageStartedAt])

  const stoppedFor = useMemo(() => {
    if (isOn || !machine.stoppageStartedAt) return null
    return stoppedForLabel(machine.stoppageStartedAt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOn, machine.stoppageStartedAt, now])

  async function copyStoppageInfo() {
    const parts = [machine.code, "STOPPED", reasonLabel, stoppedFor, machine.comment].filter(Boolean)
    try {
      await navigator.clipboard.writeText(parts.join(" · "))
    } catch {
      // ignore clipboard failures
    }
  }

  const statusPill = (
    <div className={`status-pill ${isOn ? "on" : "off"}`}>
      <span className={`status-dot ${isOn ? "on" : "off"}`} aria-hidden="true" />
      {isOn ? "RUNNING" : "STOPPED"}
    </div>
  )

  return (
    <article
      className={`machine-card ${isOn ? "is-on" : "is-off"}`}
      style={{ animationDelay: `${0.05 * index}s` }}
    >
      <div className="machine-top">
        <div className="machine-heading">
          <div className="machine-title-row">
            <p className="machine-code">{machine.code}</p>
            <div className="status-pill-slot mobile-only">{statusPill}</div>
          </div>
          <h3>{machine.name}</h3>
          <p className="machine-loc">
            {machine.hallName || "Unassigned Hall"}
            <span className="machine-loc-time">
              {" "}
              · {formatTime(machine.updatedAt || machine.stoppageStartedAt)}
            </span>
          </p>
        </div>
        <div className="status-block desktop-only">
          {statusPill}
          {!isOn && reasonLabel ? <p className="status-reason">{reasonLabel}</p> : null}
        </div>
      </div>

      <div className="machine-visual desktop-only" aria-hidden="true">
        <div className="ring ring-1" />
        <div className="ring ring-2" />
        <div className={`core ${isOn ? "core-on" : "core-off"}`}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
            <path d="M13 2L4 14h7l-1 8 10-14h-7l1-6z" fill="currentColor" />
          </svg>
        </div>
      </div>

      <div className="machine-detail-row mobile-only">
        <p className="machine-detail-reason">
          {isOn ? "Running normally" : reasonLabel || "No reason recorded"}
        </p>
        {isOn ? (
          <div className="stop-duration-pill detail-pill">
            <span>Started by {formatUserLabel(machine.updatedBy, machine.updatedByRole)}</span>
          </div>
        ) : stoppedFor ? (
          <button type="button" className="stop-duration-pill detail-pill" onClick={copyStoppageInfo}>
            <span>{stoppedFor}</span>
          </button>
        ) : (
          <div className="stop-duration-pill detail-pill">
            <span>Just stopped</span>
          </div>
        )}
      </div>

      {!isOn && stoppedFor ? (
        <div className="stop-duration-pill desktop-only">
          <span>{stoppedFor}</span>
          <button type="button" className="stop-copy-btn" onClick={copyStoppageInfo} aria-label="Copy stoppage details">
            ⧉
          </button>
        </div>
      ) : null}

      <div className="machine-meta desktop-only">
        <div>
          <span>Updated</span>
          <strong>{formatTime(machine.updatedAt || machine.stoppageStartedAt)}</strong>
        </div>
        <div>
          <span>{isOn ? "Started by" : "Stopped by"}</span>
          <strong>{formatUserLabel(machine.updatedBy, machine.updatedByRole)}</strong>
        </div>
      </div>

      {!isOn && machine.comment ? (
        <div className="reason-box">
          <span className="desktop-only">Comment</span>
          <p>{machine.comment}</p>
        </div>
      ) : isOn ? (
        <div className="reason-box muted desktop-only">
          <span>Status Note</span>
          <p>Running Normally</p>
        </div>
      ) : !reasonLabel ? (
        <div className="reason-box muted off-empty desktop-only">
          <span>Status Note</span>
          <p>No Reason Recorded</p>
        </div>
      ) : null}

      {!isOn && !machine.comment ? (
        <p className="machine-stopped-by mobile-only">
          Stopped by {formatUserLabel(machine.updatedBy, machine.updatedByRole)}
        </p>
      ) : null}

      {canControl ? (
        <button
          type="button"
          className={isOn ? "ctrl-btn off" : "ctrl-btn on"}
          onClick={() => onToggle(machine)}
        >
          {isOn ? "Stop Mill" : "Start Mill"}
        </button>
      ) : null}
    </article>
  )
}
