import { createContext, useCallback, useContext, useMemo, useState } from "react"
import "../components/ui/ui.css"

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = "ok") => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <div className="toast-stack" role="status" aria-live="polite">
          <div className={`toast-item ${toast.type}`}>{toast.message}</div>
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast must be used within ToastProvider")
  return ctx
}
