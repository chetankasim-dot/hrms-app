import { NextResponse } from "next/server"
import { getTeamReport } from "@/server/employees-people"
import { csvResponse, param, recordExport, startExport } from "@/lib/export"
import { toCsv } from "@/lib/csv"

export const runtime = "nodejs"

// The team report as a CSV file: the same figures as the page, one row each.
export async function GET(req: Request) {
  const started = await startExport(req)
  if ("response" in started) return started.response
  const { actor, url, orgSlug } = started

  try {
    const r = await getTeamReport(
      orgSlug,
      { userId: actor.userId, orgId: actor.orgId },
      { department: param(url, "department"), location: param(url, "location") }
    )
    const rows: unknown[][] = [
      ["Team", r.title, r.total],
      ["Availability today", "Work from office", r.availability.office],
      ["Availability today", "Work from home", r.availability.wfh],
      ["Availability today", "Yet to check in", r.availability.pending],
      ["Availability today", "On leave", r.availability.leave],
      ...r.locations.map((l) => ["Location", l.name, l.count]),
      ...r.alerts.map((a) => ["Alert", a, ""]),
      ...r.exits.map((e) => ["Ex-employee, last 12 months", e.name, `${e.date} (${e.tenure})`]),
    ]
    await recordExport(actor, "team-report", rows.length)
    return csvResponse(toCsv(["Section", "Item", "Value"], rows), "team-report")
  } catch (e) {
    console.error("[export] team report", e)
    return new NextResponse("Could not create the export. Try again.", { status: 500 })
  }
}