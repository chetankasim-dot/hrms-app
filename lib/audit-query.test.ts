import { describe, expect, it } from "vitest"
import { actionLabel, describeChange, parseAuditFilters } from "./audit-query"

const known = ["company.updated", "export.created"]

describe("parseAuditFilters", () => {
  it("accepts known actions and ignores unknown ones", () => {
    expect(parseAuditFilters({ action: "company.updated" }, known).action).toBe("company.updated")
    expect(parseAuditFilters({ action: "drop table" }, known).action).toBeNull()
  })

  it("makes the end date inclusive", () => {
    const f = parseAuditFilters({ from: "2026-12-01", to: "2026-12-02" }, known)
    expect(f.from?.toISOString()).toBe("2026-12-01T00:00:00.000Z")
    expect(f.to?.toISOString()).toBe("2026-12-03T00:00:00.000Z")
  })

  it("ignores invalid dates and paging values", () => {
    const f = parseAuditFilters({ from: "2026-02-30", to: "abc", before: "x" }, known)
    expect(f.from).toBeNull()
    expect(f.to).toBeNull()
    expect(f.before).toBeNull()
  })
})

describe("describeChange", () => {
  it("shows before and after for changed fields", () => {
    expect(describeChange({ name: "A" }, { name: "B" })).toBe("name: A to B")
  })

  it("shows only the new value when there is no before", () => {
    expect(describeChange(null, { list: "directory", rows: 12 })).toBe("list: directory; rows: 12")
  })

  it("handles empty values and nothing at all", () => {
    expect(describeChange({ domain: "" }, { domain: "x.io" })).toBe("domain: empty to x.io")
    expect(describeChange(null, null)).toBe("")
  })

  it("shortens long values and many fields", () => {
    expect(describeChange(null, { a: "x".repeat(100) })).toContain("...")
    const many = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`k${i}`, i]))
    expect(describeChange(null, many)).toContain("(+2 more)")
  })
})

describe("actionLabel", () => {
  it("turns an action name into words", () => {
    expect(actionLabel("leave_type.created")).toBe("Leave type created")
  })
})