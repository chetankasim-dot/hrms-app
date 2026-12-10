// Runs only when TEST_DATABASE_URL points at a disposable database with the migrations applied.
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import { ensureBalances } from "@/lib/leave-balances"

const url = process.env.TEST_DATABASE_URL
const db = url ? new PrismaClient({ datasourceUrl: url }) : null
const slug = "vitest-leave-" + Date.now()
let orgId = ""
let emp = ""
const t: Record<string, string> = {}

describe.skipIf(!url)("ensureBalances against a database", () => {
  beforeAll(async () => {
    const org = await db!.organization.create({ data: { name: "Vitest leave", slug } })
    orgId = org.id
    const u = await db!.user.create({ data: { orgId, email: "e-" + slug + "@example.test", role: "EMPLOYEE" } })
    const e = await db!.employee.create({
      data: { orgId, userId: u.id, employeeCode: "V1", firstName: "Vi", lastName: "Test", joinDate: new Date("2025-01-01") },
    })
    emp = e.id
    for (const [code, days, carry, max] of [["CL", 12, false, null], ["EL", 18, true, 10], ["OLD", 5, false, null]] as const) {
      const lt = await db!.leaveType.create({
        data: { orgId, name: code, code, daysAllowed: days, carryForward: carry, maxCarry: max, isActive: code !== "OLD" },
      })
      t[code] = lt.id
    }
  })

  afterAll(async () => {
    if (orgId) {
      await db!.leaveBalance.deleteMany({ where: { orgId } })
      await db!.leaveType.deleteMany({ where: { orgId } })
      await db!.employee.deleteMany({ where: { orgId } })
      await db!.user.deleteMany({ where: { orgId } })
      await db!.organization.delete({ where: { id: orgId } })
    }
    await db!.$disconnect()
  })

  const rows = (year: number) =>
    db!.leaveBalance.findMany({ where: { orgId, employeeId: emp, year }, orderBy: { leaveTypeId: "asc" } })
  const byType = async (year: number) => Object.fromEntries((await rows(year)).map((r) => [r.leaveTypeId, r]))

  it("creates one row per active type, none for archived types, and is safe to repeat", async () => {
    await Promise.all([ensureBalances(db!, orgId, [emp], 2025), ensureBalances(db!, orgId, [emp], 2025)])
    await ensureBalances(db!, orgId, [emp], 2025)
    const r = await byType(2025)
    expect(Object.keys(r).sort()).toEqual([t.CL, t.EL].sort())
    expect(r[t.CL].allocated).toBe(12)
    expect(r[t.EL].carried).toBe(0) // nothing to carry from 2024
  })

  it("carries last year's unused days up to the limit, only for carry-forward types", async () => {
    await db!.leaveBalance.updateMany({ where: { orgId, year: 2025, leaveTypeId: t.EL }, data: { used: 12 } })
    await db!.leaveBalance.updateMany({ where: { orgId, year: 2025, leaveTypeId: t.CL }, data: { used: 1 } })
    await ensureBalances(db!, orgId, [emp], 2026)
    const r = await byType(2026)
    expect(r[t.EL].carried).toBe(6)
    expect(r[t.CL].carried).toBe(0)
  })

  it("follows last year's figures when they change after the row exists, and caps at maxCarry", async () => {
    await db!.leaveBalance.updateMany({ where: { orgId, year: 2025, leaveTypeId: t.EL }, data: { used: 2 } })
    await ensureBalances(db!, orgId, [emp], 2026)
    expect((await byType(2026))[t.EL].carried).toBe(10)

    await db!.leaveBalance.updateMany({ where: { orgId, year: 2025, leaveTypeId: t.EL }, data: { used: 10, pending: 4 } })
    await ensureBalances(db!, orgId, [emp], 2026)
    expect((await byType(2026))[t.EL].carried).toBe(4)
  })

  it("adds a row for a type created after the year's rows exist", async () => {
    const lt = await db!.leaveType.create({ data: { orgId, name: "New", code: "NEW", daysAllowed: 3 } })
    await ensureBalances(db!, orgId, [emp], 2026)
    const r = await byType(2026)
    expect(r[lt.id]?.allocated).toBe(3)
    expect(r[t.EL].carried).toBe(4) // unchanged
  })
})
