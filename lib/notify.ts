import { unscopedPrisma } from "@/lib/prisma"

// Titles of notices that tell someone a request came back to them. Home counts the unread ones,
// so the actions and Home must use these constants rather than their own strings.
export const SENT_BACK = {
  leave: { type: "leave", title: "Leave rejected" },
  timesheet: { type: "timesheet", title: "Timesheet sent back" },
} as const

type Notice = {
  orgId: string
  employeeId: string // the person who should be told
  title: string
  body: string
  type: string
  link?: string
}

// Only links inside this app are allowed. "//host" and "https://..." are refused.
export function safeLink(link?: string | null): string | null {
  if (!link) return null
  if (!link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return null
  return link.slice(0, 300)
}

// Best effort: a failed notification must never break the action that triggered it.
export async function notifyEmployee(n: Notice) {
  try {
    const emp = await unscopedPrisma.employee.findFirst({
      where: { id: n.employeeId, orgId: n.orgId },
      select: { userId: true },
    })
    if (!emp) return
    await unscopedPrisma.notification.create({
      data: {
        orgId: n.orgId,
        userId: emp.userId,
        title: n.title.slice(0, 120),
        body: n.body.slice(0, 500),
        type: n.type,
        link: safeLink(n.link),
      },
    })
  } catch {
    // ignore
  }
}