import { useEffect, useMemo, useState } from "react"
import { api } from "../api/client"
import "./OffReasonModal.css"

export default function OffReasonModal({ machine, onClose, onConfirm }) {
  const [categories, setCategories] = useState([])
  const [categoryId, setCategoryId] = useState("")
  const [reasonId, setReasonId] = useState("")
  const [comment, setComment] = useState("")
  const [shake, setShake] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    api.reasons().then((data) => {
      const active = (data.categories || []).map((c) => ({
        ...c,
        reasons: (c.reasons || []).filter((r) => r.isActive),
      }))
      setCategories(active)
    })
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(categoryId)),
    [categories, categoryId],
  )
  const reasons = selectedCategory?.reasons || []
  const selectedReason = reasons.find((r) => String(r.id) === String(reasonId))
  const isOther = selectedCategory?.name === "Other" || selectedReason?.name === "Other"

  async function submit(e) {
    e.preventDefault()
    if (!categoryId || !reasonId || (isOther && !comment.trim())) {
      setShake(true)
      setError(
        isOther && !comment.trim()
          ? "Comment is required for Other"
          : "Select a category and reason",
      )
      window.setTimeout(() => setShake(false), 450)
      return
    }
    setSaving(true)
    setError("")
    try {
      await onConfirm({
        categoryId: Number(categoryId),
        reasonId: Number(reasonId),
        comment: comment.trim(),
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <form
        className={`off-modal ${shake ? "shake" : ""}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <div className="off-modal-accent" />
        <header>
          <p className="eyebrow">Stop Mill Required</p>
          <h3>
            {machine.code} · {machine.name}
          </h3>
          <p className="hint">Choose Production, Maintenance, or Other, then a specific reason.</p>
        </header>

        <label>
          Category
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value)
              setReasonId("")
            }}
            required
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Reason
          <select
            value={reasonId}
            onChange={(e) => setReasonId(e.target.value)}
            required
            disabled={!categoryId}
          >
            <option value="">Select reason</option>
            {reasons.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Comment {isOther ? "(required)" : "(optional)"}
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Extra operational detail…"
            rows={3}
          />
        </label>

        {error ? <p className="login-error">{error}</p> : null}

        <div className="modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-danger" disabled={saving}>
            {saving ? "Saving…" : "Confirm stop"}
          </button>
        </div>
      </form>
    </div>
  )
}
