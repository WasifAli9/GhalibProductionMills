import { useEffect, useRef } from "react"
import { useAuth } from "../../context/AuthContext"
import AppNav from "../AppNav"
import Breadcrumbs from "../Breadcrumbs"
import { EmptyState } from "../ui/StateViews"
import "../../styles/layout.css"

export default function PageLayout({ title, subtitle, children, actions, breadcrumbs }) {
  return (
    <div className="dash">
      <AppNav />
      <Breadcrumbs items={breadcrumbs} />
      {(title || subtitle || actions) && (
        <section className="page-head">
          <div>
            {title ? <h1>{title}</h1> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {actions ? <div className="page-head-actions">{actions}</div> : null}
        </section>
      )}
      <div className="page-content">{children}</div>
    </div>
  )
}

export function RequireRole({ allow, children }) {
  const auth = useAuth()
  if (!auth[allow]) {
    return (
      <PageLayout title="Access Denied" subtitle="Your account does not have permission for this page.">
        <div className="access-denied">
          <EmptyState
            title="Permission Required"
            message="Contact an engineer or management admin if you need access to this section."
          />
        </div>
      </PageLayout>
    )
  }
  return children
}

export function SimpleModal({ title, description, label, value, onChange, onClose, onSubmit, submitLabel = "Save", loading }) {
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  return (
    <div className="simple-modal-backdrop" onClick={onClose}>
      <form
        className="simple-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <h3>{title}</h3>
        {description ? <p>{description}</p> : null}
        <label>
          {label}
          <input ref={inputRef} value={value} onChange={(e) => onChange(e.target.value)} required />
        </label>
        <div className="simple-modal-actions">
          <button type="button" className="nav-btn ghost" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="nav-btn active" disabled={loading}>
            {loading ? "Saving…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  )
}
