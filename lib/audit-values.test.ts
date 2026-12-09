import { describe, expect, it } from "vitest"
import { changedFields, cleanAuditValue, pickFields } from "./audit-values"

describe("cleanAuditValue", () => {
  it("drops secret-looking fields at any depth", () => {
    const out = cleanAuditValue({
      name: "A",
      passwordHash: "x",
      inviteToken: "y",
      nested: { sessionId: "z", ok: 1 },
    })
    expect(out).toEqual({ name: "A", nested: { ok: 1 } })
  })

  it("turns dates into ISO strings and shortens long text", () => {
    const out = cleanAuditValue({ when: new Date("2026-01-02T03:04:05Z"), note: "a".repeat(600) })
    expect(out?.when).toBe("2026-01-02T03:04:05.000Z")
    expect((out?.note as string).length).toBe(501)
  })

  it("caps the total size", () => {
    const big: Record<string, string> = {}
    for (let i = 0; i < 20; i++) big["f" + i] = "x".repeat(400)
    const out = cleanAuditValue(big)
    expect(out).toMatchObject({ truncated: true })
    expect(JSON.stringify(out).length).toBeLessThan(4000)
  })

  it("returns undefined when there is nothing to store", () => {
    expect(cleanAuditValue(null)).toBeUndefined()
    expect(cleanAuditValue({})).toBeUndefined()
    expect(cleanAuditValue({ password: "x" })).toBeUndefined()
  })
})

describe("pickFields", () => {
  it("copies only the named fields", () => {
    const row = { id: "1", name: "A", passwordHash: "x", role: "EMPLOYEE" }
    expect(pickFields(row, ["name", "role"])).toEqual({ name: "A", role: "EMPLOYEE" })
  })
})

describe("changedFields", () => {
  it("returns only what changed", () => {
    expect(changedFields({ a: 1, b: "x", c: null }, { a: 2, b: "x", c: undefined })).toEqual({
      before: { a: 1 },
      after: { a: 2 },
    })
  })

  it("treats equal dates as unchanged", () => {
    const d = "2026-01-01T00:00:00.000Z"
    expect(changedFields({ d: new Date(d) }, { d: new Date(d) })).toBeNull()
    expect(changedFields({ d: new Date(d) }, { d })).toBeNull()
  })

  it("compares arrays and objects by value", () => {
    expect(changedFields({ w: [6, 0] }, { w: [6, 0] })).toBeNull()
    expect(changedFields({ w: [6, 0] }, { w: [5, 6] })).not.toBeNull()
  })
})
