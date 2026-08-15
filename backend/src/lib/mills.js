export const MILL_SELECT = `
  SELECT
    m.id,
    m.code,
    m.name,
    m.status,
    m.sort_order,
    m.is_active,
    m.updated_at,
    m.current_stoppage_id,
    h.id AS hall_id,
    h.name AS hall_name,
    s.comment AS stoppage_comment,
    s.started_at AS stoppage_started_at,
    s.created_by AS stoppage_created_by,
    r.id AS reason_id,
    r.name AS reason_name,
    c.id AS category_id,
    c.name AS category_name,
    actor.id AS actor_id,
    actor.name AS actor_name,
    actor.role AS actor_role,
    last_event.action AS last_action
  FROM mills m
  LEFT JOIN halls h ON h.id = m.hall_id
  LEFT JOIN stoppages s ON s.id = m.current_stoppage_id
  LEFT JOIN stoppage_reasons r ON r.id = s.reason_id
  LEFT JOIN stoppage_categories c ON c.id = s.category_id
  LEFT JOIN LATERAL (
    SELECT se.user_id, se.action
    FROM status_events se
    WHERE se.mill_id = m.id
    ORDER BY se.created_at DESC, se.id DESC
    LIMIT 1
  ) last_event ON TRUE
  LEFT JOIN users actor ON actor.id = last_event.user_id
`

export function mapMill(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    hallId: row.hall_id,
    hallName: row.hall_name,
    status: row.status,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    updatedAt: row.updated_at,
    currentStoppageId: row.current_stoppage_id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    reasonId: row.reason_id,
    reasonName: row.reason_name,
    comment: row.stoppage_comment,
    stoppageStartedAt: row.stoppage_started_at,
    updatedBy: row.actor_name || null,
    updatedByRole: row.actor_role || null,
    lastAction: row.last_action || null,
  }
}
