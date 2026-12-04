import { NextResponse } from "next/server"
import { requireActor, isServiceError } from "@/lib/access"
import { allowCall } from "@/lib/rate-limit"
import { suggestPeople } from "@/server/employees-people"

export const runtime = "nodejs"

// Name suggestions for the Directory search box. Only signed-in people can ask, and only
// for people in their own organisation.
export async function GET(req: Request) {
  let actor
  try {
    actor = await requireActor()
  } catch (e) {
    if (isServiceError(e)) return new NextResponse("Service unavailable", { status: 503 })
    return new NextResponse("Unauthorized", { status: 401 })
  }

  if (!allowCall(`suggest:${actor.userId}`, 120, 60_000))
    return new NextResponse("Too many requests", { status: 429 })

  const q = new URL(req.url).searchParams.get("q") ?? ""
  const people = await suggestPeople(actor.orgId, q.slice(0, 60))
  return NextResponse.json({ people })
}
