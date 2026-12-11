export const PAGE_SIZE = 50

export type AuditFilters = {
  action: string | null
  userId: string | null
  from: Date | null // start of the first day, UTC
  to: Date | null // start of the day AFTER the last day, UTC
  before: Date | null // paging: only rows older than this moment
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

function parseDay(s: string | undefined): Date | null {
  const v = (s ?? "").trim()
  if (!DAY.test(v)) return null
  const d = new Date(`${v}T00:00:00Z`)
  return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d
}

// Reads the address-bar values. Anything invalid is ignored, never an error.
// "to" is inclusive: the whole last day is included.
export function parseAuditFilters(
  q: { action?: string; user?: string; from?: string; to?: string; before?: string },
  knownActions: string[]
): AuditFilters {
  const action = q.action && knownActions.includes(q.action) ? q.action : null
  const userId = q.user && q.user.length <= 100 ? q.user : null
  const from = parseDay(q.from)
  const toDay = parseDay(q.to)
  const to = toDay ? new Date(toDay.getTime() + 86_400_000) : null
  const beforeMs = q.before ? Number(q.before) : NaN
  const before = Number.isFinite(beforeMs) && beforeMs > 0 ? new Date(beforeMs) : null
  return { action, userId, from, to, before }
}

// One line describing what changed, from the stored before and after values.
// Values that were never stored (personal details) simply do not appear.
export function describeChange(before: unknown, after: unknown): string {
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
  const b = isObj(before) ? before : {}
  const a = isObj(after) ? after : {}
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])]
  const show = (v: unknown) => {
    if (v === undefined || v === null || v === "") return "empty"
    const s = typeof v === "string" ? v : JSON.stringify(v)
    return s.length > 60 ? s.slice(0, 57) + "..." : s
  }
  const parts = keys.slice(0, 6).map((k) => {
    if (k in b && k in a) return `${k}: ${show(b[k])} to ${show(a[k])}`
    return `${k}: ${show(a[k] ?? b[k])}`
  })
  const more = keys.length > 6 ? ` (+${keys.length - 6} more)` : ""
  return parts.join("; ") + more
}

// "leave_type.created" -> "Leave type created"
export function actionLabel(action: string): string {
  const s = action.replace(/[._]/g, " ")
  return s.charAt(0).toUpperCase() + s.slice(1)
}