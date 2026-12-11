"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

type Option = { value: string; label: string }

const input = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-ink"

// A plain GET form made with the address bar: every filter is a query value, so the page
// can be bookmarked and the Older and Newer links keep the filters.
export function AuditFilters({
  base,
  actions,
  people,
  initial,
}: {
  base: string
  actions: Option[]
  people: Option[]
  initial: { action: string; user: string; from: string; to: string }
}) {
  const router = useRouter()
  const [f, setF] = useState(initial)

  function apply(e: React.FormEvent) {
    e.preventDefault()
    const p = new URLSearchParams()
    if (f.action) p.set("action", f.action)
    if (f.user) p.set("user", f.user)
    if (f.from) p.set("from", f.from)
    if (f.to) p.set("to", f.to)
    const qs = p.toString()
    router.push(qs ? `${base}?${qs}` : base)
  }

  return (
    <form onSubmit={apply} className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-4">
      <label className="text-xs text-muted">
        Action
        <select className={input} value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })}>
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-muted">
        Person
        <select className={input} value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })}>
          <option value="">Everyone</option>
          {people.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-muted">
        From
        <input type="date" className={input} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
      </label>
      <label className="text-xs text-muted">
        To
        <input type="date" className={input} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
      </label>
      <div className="flex gap-2 sm:col-span-4">
        <button
          type="submit"
          className="h-9 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Apply filters
        </button>
        <Link href={base} className="inline-flex h-9 items-center px-3 text-sm text-muted">
          Clear
        </Link>
      </div>
    </form>
  )
}