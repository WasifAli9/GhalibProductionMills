import "./ui.css"

export function LoadingState({ label = "Loading…" }) {
  return (
    <div className="ui-state" role="status" aria-live="polite">
      <span className="ui-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function EmptyState({ title = "Nothing Here Yet", message }) {
  return (
    <div className="ui-state compact">
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="ui-alert error">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  )
}
