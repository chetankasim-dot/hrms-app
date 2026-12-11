import "server-only"
import { NextResponse } from "next/server"
import type { Role } from "@prisma/client"
import { requireActor, isServiceError, type Actor } from "@/lib/access"
import { allowCall } from "@/lib/rate-limit"
import { unscopedPrisma } from "@/lib/prisma"
import { audit, AUDIT_ACTIONS } from "@/lib/audit"

// HR roles and managers. An employee sees no button and gets "not found" at the address.
const EXPORT_ROLES: Role[] = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER"]

export const MAX_EXPORT_ROWS = 5000

export const canExport = (role: string) => (EXPORT_ROLES as string[]).includes(role)

// One query-string value, trimmed and cut to a safe length
export function param(url: URL, name: string, max = 100): string | undefined {
  const v = url.searchParams.get(name)?.trim().slice(0, max)
  return v ? v : undefined
}

type Started = { actor: Actor; url: URL; orgSlug: string } | { response: Response }

// Every export starts here: who is asking, are they allowed, and have they asked too often.
export async function startExport(req: Request): Promise<Started> {
  const url = new URL(req.url)
  const orgSlug = param(url, "orgSlug", 60) ?? ""
  if (!orgSlug) return { response: new NextResponse("Not found", { status: 404 }) }

  let actor: Actor
  try {
    actor = await requireActor(orgSlug, EXPORT_ROLES)
  } catch (e) {
    if (isServiceError(e)) return { response: new NextResponse("Service unavailable", { status: 503 }) }
    if (e instanceof Error && e.message === "Not signed in") {
      return { response: NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_APP_URL ?? req.url)) }
    }
    return { response: new NextResponse("Not found", { status: 404 }) }
  }

  // 10 downloads per 10 minutes for each person
  if (!allowCall(`export:${actor.userId}`, 10, 10 * 60 * 1000)) {
    return { response: new NextResponse("Too many downloads. Try again in a few minutes.", { status: 429 }) }
  }
  return { actor, url, orgSlug }
}

// One audit entry per export: who, which list, how many rows. Never the data itself.
export async function recordExport(actor: Actor, list: string, rows: number) {
  await unscopedPrisma.$transaction(async (tx) => {
    await audit(tx, actor, {
      action: AUDIT_ACTIONS.exportCreated,
      entity: "export",
      after: { list, rows },
    })
  })
}

export function csvResponse(csv: string, baseName: string) {
  const day = new Date().toISOString().slice(0, 10)
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${baseName}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}