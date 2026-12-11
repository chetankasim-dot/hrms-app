import "server-only"
import type { Prisma } from "@prisma/client"
import { unscopedPrisma } from "@/lib/prisma"
import { AUDIT_ACTIONS } from "@/lib/audit"
import { PAGE_SIZE, type AuditFilters } from "@/lib/audit-query"

export const KNOWN_ACTIONS: string[] = Object.values(AUDIT_ACTIONS)

export type AuditRow = {
  id: string
  at: string // ISO time
  action: string
  entity: string
  who: string
  before: unknown
  after: unknown
}

// One page of the log for one workspace, newest first. orgId always comes from the signed-in
// admin, never from the address bar. One extra row is read to know whether an older page exists.
export async function getAuditPage(orgId: string, f: AuditFilters) {
  const created: Prisma.DateTimeFilter = {}
  if (f.from) created.gte = f.from
  if (f.to) created.lt = f.to
  if (f.before) created.lt = f.before && f.to && f.to < f.before ? f.to : f.before

  const where: Prisma.AuditLogWhereInput = {
    orgId,
    ...(f.action ? { action: f.action } : {}),
    ...(f.userId ? { userId: f.userId } : {}),
    ...(Object.keys(created).length ? { createdAt: created } : {}),
  }

  const rows = await unscopedPrisma.auditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE + 1,
    include: { user: { select: { name: true, email: true } } },
  })

  const hasMore = rows.length > PAGE_SIZE
  const page = rows.slice(0, PAGE_SIZE)
  const out: AuditRow[] = page.map((r) => ({
    id: r.id,
    at: r.createdAt.toISOString(),
    action: r.action,
    entity: r.entity,
    who: r.user.name || r.user.email,
    before: r.before,
    after: r.after,
  }))
  const oldest = page.length ? page[page.length - 1].createdAt.getTime() : null
  return { rows: out, hasMore, olderCursor: hasMore && oldest ? String(oldest) : null }
}

// People who appear in the log, for the "who" filter
export async function getAuditPeople(orgId: string) {
  const users = await unscopedPrisma.user.findMany({
    where: { orgId, auditLogs: { some: {} } },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
    take: 200,
  })
  return users.map((u) => ({ id: u.id, label: u.name || u.email }))
}