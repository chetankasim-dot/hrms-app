import Link from "next/link"
import { requirePageRole } from "@/lib/access"
import { getOrgSettings } from "@/lib/settings"
import { formatTime } from "@/lib/dates"
import { actionLabel, describeChange, parseAuditFilters } from "@/lib/audit-query"
import { KNOWN_ACTIONS, getAuditPage, getAuditPeople } from "@/server/audit-log"
import { AuditFilters } from "@/components/settings/audit-filters"

export const metadata = { title: "Audit log" }

type Search = { action?: string; user?: string; from?: string; to?: string; before?: string }

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>
  searchParams: Promise<Search>
}) {
  const { orgSlug } = await params
  const sp = await searchParams
  const actor = await requirePageRole(orgSlug, ["SUPER_ADMIN", "HR_ADMIN"])

  const filters = parseAuditFilters(sp, KNOWN_ACTIONS)
  const [{ timezone }, page, people] = await Promise.all([
    getOrgSettings(actor.orgId),
    getAuditPage(actor.orgId, filters),
    getAuditPeople(actor.orgId),
  ])

  const base = `/${orgSlug}/settings/audit`
  // Keep the filters when moving to older rows
  const keep = new URLSearchParams()
  if (sp.action) keep.set("action", sp.action)
  if (sp.user) keep.set("user", sp.user)
  if (sp.from) keep.set("from", sp.from)
  if (sp.to) keep.set("to", sp.to)
  const olderQs = new URLSearchParams(keep)
  if (page.olderCursor) olderQs.set("before", page.olderCursor)

  const when = (iso: string) => {
    const d = new Date(iso)
    const day = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: timezone })
    return `${day}, ${formatTime(d, timezone)}`
  }

  return (
    <div className="max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href={`/${orgSlug}/settings`} className="text-sm text-gray-500 hover:text-ink">
          ← Settings
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium">Audit log</span>
      </div>

      <p className="text-sm text-muted">
        Who changed what, newest first. The log is read-only. Personal details record that they changed, never the values.
      </p>

      <AuditFilters
        base={base}
        actions={KNOWN_ACTIONS.map((a) => ({ value: a, label: actionLabel(a) }))}
        people={people.map((p) => ({ value: p.id, label: p.label }))}
        initial={{ action: sp.action ?? "", user: sp.user ?? "", from: sp.from ?? "", to: sp.to ?? "" }}
      />

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-medium">When</th>
              <th className="px-4 py-2 font-medium">Who</th>
              <th className="px-4 py-2 font-medium">Action</th>
              <th className="px-4 py-2 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {page.rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted">
                  No entries match.
                </td>
              </tr>
            )}
            {page.rows.map((r) => (
              <tr key={r.id} className="border-b border-line align-top last:border-0">
                <td className="whitespace-nowrap px-4 py-3 text-muted">{when(r.at)}</td>
                <td className="px-4 py-3 font-medium text-ink">{r.who}</td>
                <td className="px-4 py-3">
                  {actionLabel(r.action)}
                  <span className="block text-xs text-muted">{r.entity}</span>
                </td>
                <td className="px-4 py-3 text-muted">{describeChange(r.before, r.after) || "No details"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between text-sm">
        {sp.before ? (
          <Link href={keep.toString() ? `${base}?${keep.toString()}` : base} className="font-medium text-brand underline">
            ← Newest
          </Link>
        ) : (
          <span />
        )}
        {page.hasMore && page.olderCursor && (
          <Link href={`${base}?${olderQs.toString()}`} className="font-medium text-brand underline">
            Older →
          </Link>
        )}
      </div>
    </div>
  )
}