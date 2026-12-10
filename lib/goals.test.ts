import { describe, expect, it } from "vitest"
import { goalAccess, goalProgress } from "./goals"

describe("goalProgress", () => {
  it("is null when there is no usable target", () => {
    expect(goalProgress(5, null)).toBeNull()
    expect(goalProgress(5, undefined)).toBeNull()
    expect(goalProgress(5, 0)).toBeNull()
    expect(goalProgress(5, -3)).toBeNull()
  })

  it("divides the current value by the target and rounds", () => {
    expect(goalProgress(1, 3)).toBe(33)
    expect(goalProgress(5, 10)).toBe(50)
    expect(goalProgress(0, 10)).toBe(0)
    expect(goalProgress(null, 10)).toBe(0)
  })

  it("never goes above 100 or below 0", () => {
    expect(goalProgress(15, 10)).toBe(100)
    expect(goalProgress(-5, 10)).toBe(0)
  })
})

describe("goalAccess", () => {
  const goal = { employeeId: "emp-owner", managerId: "emp-boss" }

  it("lets the owner see, edit and comment", () => {
    const a = goalAccess({ role: "EMPLOYEE", employeeId: "emp-owner" }, goal)
    expect(a.canView).toBe(true)
    expect(a.canEdit).toBe(true)
    expect(a.canComment).toBe(true)
  })

  it("lets the direct manager see and comment but not edit", () => {
    const a = goalAccess({ role: "MANAGER", employeeId: "emp-boss" }, goal)
    expect(a.canView).toBe(true)
    expect(a.canComment).toBe(true)
    expect(a.canEdit).toBe(false)
  })

  it("lets HR roles see and comment but not edit", () => {
    for (const role of ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]) {
      const a = goalAccess({ role, employeeId: "emp-hr" }, goal)
      expect(a.canView).toBe(true)
      expect(a.canComment).toBe(true)
      expect(a.canEdit).toBe(false)
    }
  })

  it("gives a colleague nothing", () => {
    const a = goalAccess({ role: "EMPLOYEE", employeeId: "emp-other" }, goal)
    expect(a.canView).toBe(false)
    expect(a.canComment).toBe(false)
    expect(a.canEdit).toBe(false)
  })

  it("gives a manager of someone else nothing", () => {
    const a = goalAccess({ role: "MANAGER", employeeId: "emp-other-boss" }, goal)
    expect(a.canView).toBe(false)
  })

  it("gives nothing to a person with no employee record, or when the owner has no manager", () => {
    expect(goalAccess({ role: "EMPLOYEE", employeeId: null }, goal).canView).toBe(false)
    expect(goalAccess({ role: "MANAGER", employeeId: null }, { employeeId: "emp-owner", managerId: null }).canView).toBe(false)
  })
})