import { useEffect, useState } from "react"
import { api } from "../api/client"
import { useToast } from "../context/ToastContext"
import PageLayout, { RequireRole, SimpleModal } from "../components/layout/PageLayout"
import { ErrorState, LoadingState } from "../components/ui/StateViews"
import "../components/ui/ui.css"
import "./Pages.css"

export default function ReasonsPage() {
  const { showToast } = useToast()
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState("")
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [editName, setEditName] = useState("")

  async function load() {
    const data = await api.reasons()
    setCategories(data.categories)
    if (!categoryId && data.categories[0]) setCategoryId(String(data.categories[0].id))
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function addReason(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await api.createReason({ categoryId: Number(categoryId), name })
      setName("")
      await load()
      showToast("Reason added")
      setError("")
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveRename() {
    if (!editTarget || !editName.trim() || editName.trim() === editTarget.name) {
      setEditTarget(null)
      return
    }
    setSaving(true)
    try {
      await api.updateReason(editTarget.id, { name: editName.trim() })
      setEditTarget(null)
      await load()
      showToast("Reason updated")
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggle(reason) {
    try {
      if (reason.isActive) await api.deactivateReason(reason.id)
      else await api.updateReason(reason.id, { isActive: true })
      await load()
      showToast(reason.isActive ? "Reason deactivated" : "Reason activated")
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <RequireRole allow="canConfig">
      <PageLayout title="Stoppage Reasons" subtitle="Add, rename, or deactivate reasons. History keeps deactivated reasons.">
        <form className="filter-grid" onSubmit={addReason}>
          <label>
            Category
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            New reason
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter reason" required />
          </label>
          <div className="filter-actions">
            <button className="nav-btn active" type="submit" disabled={saving}>
              {saving && !editTarget ? "Adding…" : "Add reason"}
            </button>
          </div>
        </form>

        {error ? <ErrorState message={error} onRetry={load} /> : null}
        {loading ? <LoadingState label="Loading reasons…" /> : null}

        {!loading && !error
          ? categories.map((cat) => (
              <div className="table-wrap" key={cat.id}>
                <h2>{cat.name}</h2>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reason</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(cat.reasons || []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="table-empty">
                          No reasons in this category yet.
                        </td>
                      </tr>
                    ) : (
                      (cat.reasons || []).map((r) => (
                        <tr key={r.id}>
                          <td>{r.name}</td>
                          <td>{r.isActive ? "Active" : "Inactive"}</td>
                          <td className="row-actions">
                            <button
                              type="button"
                              className="nav-btn ghost"
                              onClick={() => {
                                setEditTarget(r)
                                setEditName(r.name)
                              }}
                            >
                              Edit
                            </button>
                            <button type="button" className="nav-btn" onClick={() => toggle(r)}>
                              {r.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ))
          : null}

        {editTarget ? (
          <SimpleModal
            title="Rename Reason"
            description="Update the reason label shown to officers when stopping a mill."
            label="Reason name"
            value={editName}
            onChange={setEditName}
            onClose={() => setEditTarget(null)}
            onSubmit={saveRename}
            loading={saving}
          />
        ) : null}
      </PageLayout>
    </RequireRole>
  )
}
