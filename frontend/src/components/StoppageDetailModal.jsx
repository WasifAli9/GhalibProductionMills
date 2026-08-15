import { formatDuration, formatTime } from "../api/client"
import { formatUserLabel } from "../utils/userLabel"
import "./StoppageDetailModal.css"

export default function StoppageDetailModal({ stoppage, onClose }) {
  if (!stoppage) return null

  const duration = formatDuration(
    stoppage.durationSeconds ??
      (stoppage.startedAt
        ? Math.floor((Date.now() - new Date(stoppage.startedAt).getTime()) / 1000)
        : null),
  )
  const reason = [stoppage.categoryName, stoppage.reasonName].filter(Boolean).join(" · ") || "—"

  return (
    <div className="stoppage-detail-backdrop" onClick={onClose} role="presentation">
      <div className="stoppage-detail-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="stoppage-detail-header">
          <div>
            <p className="eyebrow">Stoppage Detail</p>
            <h3>
              {stoppage.millCode} · {stoppage.millName || "Mill"}
            </h3>
            <p className="hint">{stoppage.hallName || "Unassigned hall"}</p>
          </div>
          <button type="button" className="stoppage-detail-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <div className={`stoppage-status-pill ${stoppage.open ? "open" : "closed"}`}>
          {stoppage.open ? "Still stopped" : "Resolved — mill running again"}
        </div>

        <ol className="stoppage-timeline">
          <li className="stoppage-step stop">
            <span className="stoppage-dot" aria-hidden="true" />
            <div>
              <p className="step-label">1. Mill stopped</p>
              <p className="step-time">{formatTime(stoppage.startedAt)}</p>
              <p className="step-meta">
                By <strong>{formatUserLabel(stoppage.userName, stoppage.userRole)}</strong>
              </p>
              <p className="step-meta">
                Reason: <strong>{reason}</strong>
              </p>
              {stoppage.comment ? <p className="step-comment">“{stoppage.comment}”</p> : null}
            </div>
          </li>

          <li className={`stoppage-step start ${stoppage.open ? "pending" : ""}`}>
            <span className="stoppage-dot" aria-hidden="true" />
            <div>
              <p className="step-label">2. Mill started again</p>
              {stoppage.open ? (
                <p className="step-meta muted">Not started yet — stoppage is still open</p>
              ) : (
                <>
                  <p className="step-time">{formatTime(stoppage.endedAt)}</p>
                  <p className="step-meta">
                    By <strong>{formatUserLabel(stoppage.endedByName, stoppage.endedByRole)}</strong>
                  </p>
                </>
              )}
            </div>
          </li>
        </ol>

        <div className="stoppage-detail-summary">
          <div>
            <span>Duration</span>
            <strong>{duration}</strong>
          </div>
          <div>
            <span>Status</span>
            <strong>{stoppage.open ? "Open" : "Closed"}</strong>
          </div>
        </div>

        <button type="button" className="nav-btn active stoppage-detail-done" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}
