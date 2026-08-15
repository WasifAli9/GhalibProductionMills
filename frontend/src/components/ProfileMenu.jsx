import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import "./ProfileMenu.css"

function initials(name, username) {
  const source = name || username || "?"
  return source
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function roleLabel(role) {
  if (role === "officer") return "Production Officer"
  if (role === "engineer") return "Production Engineer"
  if (role === "management") return "Management"
  return role
}

function compressImage(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
      const w = Math.max(1, Math.round(img.width * scale))
      const h = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement("canvas")
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext("2d")
      ctx.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL("image/jpeg", 0.82))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Could not read image"))
    }
    img.src = url
  })
}

export default function ProfileMenu() {
  const { user, logout, updateProfile, changePassword } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(user?.name || "")
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || null)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    setName(user?.name || "")
    setAvatarPreview(user?.avatarUrl || null)
  }, [user])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    function onKey(e) {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  async function onPickPhoto(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file")
      return
    }
    if (file.size > 5_000_000) {
      setError("Image must be under 5 MB")
      return
    }
    setError("")
    try {
      const dataUrl = await compressImage(file)
      setAvatarPreview(dataUrl)
    } catch {
      setError("Could not process that image")
    }
  }

  async function saveProfile(e) {
    e.preventDefault()
    setSavingProfile(true)
    setError("")
    setMessage("")
    try {
      const payload = { name: name.trim() }
      if (avatarPreview !== user?.avatarUrl) payload.avatarUrl = avatarPreview
      await updateProfile(payload)
      setMessage("Profile updated")
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  async function savePassword(e) {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match")
      return
    }
    setSavingPassword(true)
    setError("")
    setMessage("")
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setMessage("Password changed")
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingPassword(false)
    }
  }

  function removePhoto() {
    setAvatarPreview(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  function closeProfile() {
    setOpen(false)
    setError("")
    setMessage("")
  }

  const screen = open ? (
    <div className="profile-screen" role="dialog" aria-modal="true" aria-label="Profile settings">
      <div className="profile-screen-bg" aria-hidden="true" />
      <div className="profile-screen-inner">
        <header className="profile-screen-header">
          <div>
            <nav className="profile-crumb" aria-label="Breadcrumb">
              <button
                type="button"
                className="profile-crumb-link"
                onClick={() => {
                  closeProfile()
                  navigate("/")
                }}
              >
                Dashboard
              </button>
              <span className="profile-crumb-sep">/</span>
              <span className="profile-crumb-current">Profile Settings</span>
            </nav>
            <h2>Profile Settings</h2>
            <p className="profile-screen-sub">Update your photo, display name, and password.</p>
          </div>
          <button type="button" className="profile-close" onClick={closeProfile} aria-label="Close profile">
            ✕
          </button>
        </header>

        <section className="profile-hero">
          <button
            type="button"
            className="profile-avatar-btn"
            onClick={() => fileRef.current?.click()}
            aria-label="Change profile photo"
          >
            <span className="profile-avatar xl">
              {avatarPreview ? <img src={avatarPreview} alt="" /> : initials(name, user?.username)}
            </span>
            <span className="profile-avatar-hint">Change</span>
          </button>
          <div className="profile-hero-meta">
            <strong>{user?.name}</strong>
            <p>@{user?.username}</p>
            <span className="profile-role-chip">{roleLabel(user?.role)}</span>
          </div>
        </section>

        {message ? <p className="profile-msg ok">{message}</p> : null}
        {error ? <p className="profile-msg err">{error}</p> : null}

        <div className="profile-grid">
          <form className="profile-card" onSubmit={saveProfile}>
            <header className="profile-card-head">
              <h3>Edit Profile</h3>
              <p>How your name and photo appear across the desk.</p>
            </header>

            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickPhoto} />
            <div className="profile-photo-actions">
              <button type="button" className="panel-btn" onClick={() => fileRef.current?.click()}>
                Upload Photo
              </button>
              {avatarPreview ? (
                <button type="button" className="panel-btn ghost" onClick={removePhoto}>
                  Remove Photo
                </button>
              ) : null}
            </div>

            <label>
              Display Name
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </label>

            <button type="submit" className="panel-btn primary" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save Profile"}
            </button>
          </form>

          <form className="profile-card" onSubmit={savePassword}>
            <header className="profile-card-head">
              <h3>Change Password</h3>
              <p>Use a strong password you do not reuse elsewhere.</p>
            </header>

            <label>
              Current Password
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
            <label>
              New Password
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </label>
            <label>
              Confirm New Password
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </label>

            <button
              type="submit"
              className="panel-btn primary"
              disabled={savingPassword || !currentPassword || !newPassword}
            >
              {savingPassword ? "Updating…" : "Update Password"}
            </button>
          </form>
        </div>

        <section className="profile-danger">
          <div>
            <h3>Sign Out</h3>
            <p>End your session on this device.</p>
          </div>
          <button
            type="button"
            className="profile-logout"
            onClick={() => {
              closeProfile()
              logout()
            }}
          >
            Logout
          </button>
        </section>
      </div>
    </div>
  ) : null

  return (
    <div className="profile-menu">
      <button
        type="button"
        className={`profile-trigger ${open ? "open" : ""}`}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span className="profile-avatar">
          {avatarPreview ? <img src={avatarPreview} alt="" /> : initials(user?.name, user?.username)}
        </span>
        <span className="profile-trigger-text">
          <strong>Profile</strong>
          <span>@{user?.username}</span>
        </span>
      </button>

      {screen ? createPortal(screen, document.body) : null}
    </div>
  )
}
