import { NextResponse } from "next/server"
import { getDirectory } from "@/server/employees-people"
import { csvResponse, MAX_EXPORT_ROWS, param, recordExport, startExport } from "@/lib/export"
import { toCsv } from "@/lib/csv"

export const runtime = "nodejs"

// The Directory as a CSV file, with the same filters as the page. It uses the same function as
// the page, so the file holds exactly the people and fields the page shows.
export async function GET(req: Request) {
  const started = await startExport(req)
  if ("response" in started) return started.response
  const { actor, url, orgSlug } = started

  try {
    const data = await getDirectory(
      orgSlug,
      { userId: actor.userId, orgId: actor.orgId },
      {
        q: param(url, "q"),
        view: param(url, "view", 20),
        department: param(url, "department"),
        location: param(url, "location"),
        status: param(url, "status", 20),
      },
      { limit: MAX_EXPORT_ROWS }
    )
    const rows = data.cards.map((c) => [c.name, c.designation, c.department, c.location, c.statusLabel])
    await recordExport(actor, "directory", rows.length)
    return csvResponse(toCsv(["Name", "Designation", "Department", "Location", "Status"], rows), "directory")
  } catch (e) {
    console.error("[export] directory", e)
    return new NextResponse("Could not create the export. Try again.", { status: 500 })
  }
}