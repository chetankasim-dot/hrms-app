// Runs only with TEST_DATABASE_URL set to a disposable database that has the schema applied.
// Never point it at the shared database: it creates and deletes rows.
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import { audit, AUDIT_ACTIONS } from "@/lib/audit"
import type { Actor } from "@/lib/access"

const url = process.env.TEST_DATABASE_URL
const db = url ? new PrismaClient({ datasourceUrl: url }) : null
const slug = "vitest-audit-" + Date.now()
let actor: Actor

describe.skipIf(!url)("audit() against a database", () => {
  beforeAll(async () => {
    const org = await db!.organization.create({ data: { name: "Vitest audit", slug } })
    const user = await db!.user.create({ data: { orgId: org.id, email: slug + "@example.test", role: "HR_ADMIN" } })
    actor = { userId: user.id, orgId: org.id, orgSlug: slug, role: "HR_ADMIN", employeeId: null }
  })

  afterAll(async () => {
    if (!actor) return
    await db!.auditLog.deleteMany({ where: { orgId: actor.orgId } })
    await db!.user.deleteMany({ where: { orgId: actor.orgId } })
    await db!.organization.delete({ where: { id: actor.orgId } })
    await db!.$disconnect()
  })

  it("writes one row in the same transaction as the change", async () => {
    await db!.$transaction(async (tx) => {
      await tx.user.update({ where: { id: actor.userId }, data: { role: "HR_MANAGER" } })
      await audit(tx, actor, {
        action: AUDIT_ACTIONS.userRoleChanged,
        entity: "user",
        entityId: actor.userId,
        before: { role: "HR_ADMIN", passwordHash: "must-not-be-stored" },
        after: { role: "HR_MANAGER" },
      })
    })
    const rows = await db!.auditLog.findMany({ where: { orgId: actor.orgId } })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      userId: actor.userId,
      action: "user.role_changed",
      entity: "user",
      entityId: actor.userId,
      before: { role: "HR_ADMIN" },
      after: { role: "HR_MANAGER" },
      ipAddress: null, // no request outside Next.js
    })
    expect(JSON.stringify(rows[0])).not.toContain("must-not-be-stored")
  })

  it("writes nothing when the change fails", async () => {
    const before = await db!.auditLog.count({ where: { orgId: actor.orgId } })
    await expect(
      db!.$transaction(async (tx) => {
        await audit(tx, actor, { action: AUDIT_ACTIONS.settingsUpdated, entity: "organization", after: { a: 1 } })
        throw new Error("validation failed after the audit call")
      })
    ).rejects.toThrow("validation failed")
    expect(await db!.auditLog.count({ where: { orgId: actor.orgId } })).toBe(before)
  })
})
