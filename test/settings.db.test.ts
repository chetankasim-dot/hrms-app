// Runs only when TEST_DATABASE_URL is set and DATABASE_URL points at the same disposable database,
// because lib/settings.ts uses the app's own database client.
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import type { Actor } from "@/lib/access"

const url = process.env.TEST_DATABASE_URL
const enabled = Boolean(url) && process.env.DATABASE_URL === url
const db = enabled ? new PrismaClient({ datasourceUrl: url }) : null
const slug = "vitest-settings-" + Date.now()
let admin: Actor
let manager: Actor

describe.skipIf(!enabled)("updateOrgSettings against a database", () => {
  beforeAll(async () => {
    const org = await db!.organization.create({ data: { name: "Vitest settings", slug } })
    const a = await db!.user.create({ data: { orgId: org.id, email: "a-" + slug + "@example.test", role: "HR_ADMIN" } })
    const m = await db!.user.create({ data: { orgId: org.id, email: "m-" + slug + "@example.test", role: "HR_MANAGER" } })
    admin = { userId: a.id, orgId: org.id, orgSlug: slug, role: "HR_ADMIN", employeeId: null }
    manager = { userId: m.id, orgId: org.id, orgSlug: slug, role: "HR_MANAGER", employeeId: null }
  })

  afterAll(async () => {
    if (admin) {
      await db!.auditLog.deleteMany({ where: { orgId: admin.orgId } })
      await db!.user.deleteMany({ where: { orgId: admin.orgId } })
      await db!.organization.delete({ where: { id: admin.orgId } })
    }
    await db!.$disconnect()
  })

  it("reads defaults for a workspace with nothing set", async () => {
    const { getOrgSettings } = await import("@/lib/settings")
    const s = await getOrgSettings(admin.orgId)
    expect(s.weeklyHours).toBe(40)
    expect(s.timezone).toBe("Asia/Kolkata")
  })

  it("refuses a save by an HR Manager", async () => {
    const { updateOrgSettings } = await import("@/lib/settings")
    expect(await updateOrgSettings(manager, { weeklyHours: 45 })).toEqual({ ok: false, message: "Not allowed" })
  })

  it("keeps both of two saves made at the same moment", async () => {
    const { updateOrgSettings } = await import("@/lib/settings")
    const [a, b] = await Promise.all([
      updateOrgSettings(admin, { weeklyHours: 45 }),
      updateOrgSettings(admin, { inviteDays: 3 }),
    ])
    expect(a.ok && b.ok).toBe(true)
    const row = await db!.organization.findUnique({ where: { id: admin.orgId }, select: { settings: true } })
    expect(row?.settings).toEqual({ weeklyHours: 45, inviteDays: 3 })
    expect(await db!.auditLog.count({ where: { orgId: admin.orgId, action: "settings.updated" } })).toBe(2)
  })

  it("writes no audit entry when nothing changes", async () => {
    const { updateOrgSettings } = await import("@/lib/settings")
    const before = await db!.auditLog.count({ where: { orgId: admin.orgId } })
    await updateOrgSettings(admin, { weeklyHours: 45 })
    expect(await db!.auditLog.count({ where: { orgId: admin.orgId } })).toBe(before)
  })

  it("survives a corrupted stored value and an invalid time zone", async () => {
    await db!.organization.update({
      where: { id: admin.orgId },
      data: { settings: { weeklyHours: "abc", inviteDays: 3 }, timezone: "Mars/Base" },
    })
    const { getOrgSettings } = await import("@/lib/settings")
    const s = await getOrgSettings(admin.orgId)
    expect(s.weeklyHours).toBe(40)
    expect(s.inviteDays).toBe(3)
    expect(s.timezone).toBe("Asia/Kolkata")
  })
})
