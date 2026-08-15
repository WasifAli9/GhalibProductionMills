function mapUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    avatarUrl: row.avatar_url || null,
  }
}

export { mapUser }
