export function roleLabel(role) {
  if (role === "officer") return "Officer"
  if (role === "engineer") return "Engineer"
  if (role === "management") return "Management"
  return role || ""
}

/** e.g. "Ali · Engineer" */
export function formatUserLabel(name, role) {
  if (!name) return "—"
  const label = roleLabel(role)
  return label ? `${name} · ${label}` : name
}
