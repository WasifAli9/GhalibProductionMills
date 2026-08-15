import { useEffect, useState } from "react"
import { api } from "../api/client"
import { useToast } from "../context/ToastContext"
import PageLayout, { RequireRole } from "../components/layout/PageLayout"
import { ErrorState, LoadingState } from "../components/ui/StateViews"
import "../components/ui/ui.css"
import "./Pages.css"

export default function MillsConfigPage() {
  const { showToast } = useToast()
  const [mills, setMills] = useState([])
  const [halls, setHalls] = useState([])
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [hallId, setHallId] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  async function load() {
    const [m, h] = await Promise.all([api.mills(), api.halls()])
    setMills(m.mills)
    setHalls(h.halls)
    if (!hallId && h.halls[0]) setHallId(String(h.halls[0].id))
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function addMill(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.createMill({
        code,
        name: name || `Mill ${code.toUpperCase()}`,
        hallId: hallId ? Number(hallId) : null,
      })
      setCode("")
      setName("")
      await load()
      showToast(`Mill ${code.toUpperCase()} added`)
      setError("")
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <RequireRole allow="canConfig">
      <PageLayout title="Mills" subtitle="Add mills without a code change. Designed to grow from 12 to 15+.">
        <form className="filter-grid" onSubmit={addMill}>
          <label>
            Code
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="S25" required />
          </label>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Mill S25" />
          </label>
          <label>
            Hall
            <select value={hallId} onChange={(e) => setHallId(e.target.value)}>
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
          <div className="filter-actions">
            <button className="nav-btn active" type="submit" disabled={saving}>
              {saving ? "Adding…" : "Add mill"}
            </button>
          </div>
        </form>

        {error ? <ErrorState message={error} onRetry={load} /> : null}
        {loading ? <LoadingState label="Loading mills…" /> : null}

        {!loading && !error ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Hall</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {mills.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="table-empty">
                      No mills configured yet.
                    </td>
                  </tr>
                ) : (
                  mills.map((m) => (
                    <tr key={m.id}>
                      <td>{m.code}</td>
                      <td>{m.name}</td>
                      <td>{m.hallName || "—"}</td>
                      <td>{m.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </PageLayout>
    </RequireRole>
  )
}
