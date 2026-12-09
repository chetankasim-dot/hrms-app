// Pure helpers for audit log values. Kept apart from lib/audit.ts so they can be unit tested.

type Scalar = string | number | boolean | null | Date
export type AuditValue = Scalar | AuditValue[] | { [key: string]: AuditValue }
export type AuditFields = Record<string, AuditValue | undefined>

// Field names that must never reach the audit log, at any depth
const SECRET_KEY = /password|hash|token|secret|session|cookie/i
const MAX_STRING = 500
const MAX_JSON_CHARS = 4000
const MAX_DEPTH = 4

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

function clean(value: unknown, depth: number): Json | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value.toISOString()
  if (typeof value === "string") return value.length > MAX_STRING ? value.slice(0, MAX_STRING) + "…" : value
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  if (typeof value === "boolean") return value
  if (depth >= MAX_DEPTH) return "[nested]"
  if (Array.isArray(value)) return value.slice(0, 50).map((v) => clean(v, depth + 1) ?? null)
  if (typeof value === "object") {
    const out: Record<string, Json> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEY.test(k)) continue
      const c = clean(v, depth + 1)
      if (c !== undefined) out[k] = c
    }
    return out
  }
  return undefined // functions, symbols, bigint
}

/**
 * Makes a value safe to store: drops secret-looking fields, shortens long text,
 * turns dates into ISO strings and caps the total size.
 * Returns undefined when there is nothing to store.
 */
export function cleanAuditValue(
  fields: AuditFields | null | undefined
): { [key: string]: Json } | undefined {
  if (!fields) return undefined
  const cleaned = clean(fields, 0)
  if (!cleaned || typeof cleaned !== "object" || Array.isArray(cleaned)) return undefined
  if (Object.keys(cleaned).length === 0) return undefined
  if (JSON.stringify(cleaned).length > MAX_JSON_CHARS) {
    return { truncated: true, fields: Object.keys(cleaned).slice(0, 50) }
  }
  return cleaned
}

/** Copies only the named fields of a record, so callers never pass a whole row by accident. */
export function pickFields<T extends Record<string, unknown>, K extends keyof T & string>(
  record: T,
  fields: readonly K[]
): AuditFields {
  const out: AuditFields = {}
  for (const f of fields) out[f] = record[f] as AuditValue | undefined
  return out
}

function same(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  if (a instanceof Date || b instanceof Date) {
    const x = a instanceof Date ? a.toISOString() : a
    const y = b instanceof Date ? b.toISOString() : b
    return x === y
  }
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    return JSON.stringify(a) === JSON.stringify(b)
  }
  return a === b
}

/**
 * Compares two versions of a record and returns only the fields that changed.
 * Missing and null count as the same. Returns null when nothing changed.
 */
export function changedFields(
  before: AuditFields,
  after: AuditFields
): { before: AuditFields; after: AuditFields } | null {
  const b: AuditFields = {}
  const a: AuditFields = {}
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const x = before[key] ?? null
    const y = after[key] ?? null
    if (!same(x, y)) {
      b[key] = x
      a[key] = y
    }
  }
  return Object.keys(a).length === 0 ? null : { before: b, after: a }
}
