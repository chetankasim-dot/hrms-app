import { describe, expect, it } from "vitest"
import { contextFor, dayOff, isWorkingDay, workingDays, type CalendarData } from "./calendar"

const d = (s: string) => new Date(s + "T00:00:00Z")

// 2026-12-10 is a Thursday
const cal: CalendarData = {
  weekendDays: [6, 0],
  holidays: [
    { date: "2026-12-11", name: "Founders Day", locationId: null, isOptional: false },
    { date: "2026-12-15", name: "City Day", locationId: "pune", isOptional: false },
    { date: "2026-12-16", name: "Optional Day", locationId: null, isOptional: true },
  ],
}

describe("workingDays", () => {
  it("counts Thursday to Monday with a Friday holiday as 2 days", () => {
    expect(workingDays(contextFor(cal, null), d("2026-12-10"), d("2026-12-14"))).toBe(2)
  })

  it("follows a Friday and Saturday weekend", () => {
    const gulf = contextFor({ weekendDays: [5, 6], holidays: [] }, null)
    // Thursday 10 to Wednesday 16 December: Fri and Sat are off, Sunday is a working day
    expect(workingDays(gulf, d("2026-12-10"), d("2026-12-16"))).toBe(5)
    expect(isWorkingDay(gulf, d("2026-12-13"))).toBe(true)
    expect(dayOff(gulf, d("2026-12-11"))).toEqual({ kind: "weekend" })
  })

  it("applies a location's holiday only to people at that location", () => {
    expect(isWorkingDay(contextFor(cal, "pune"), d("2026-12-15"))).toBe(false)
    expect(isWorkingDay(contextFor(cal, "delhi"), d("2026-12-15"))).toBe(true)
    expect(isWorkingDay(contextFor(cal, null), d("2026-12-15"))).toBe(true)
  })

  it("gives everyone the workspace-wide holidays, whatever their location", () => {
    expect(dayOff(contextFor(cal, "pune"), d("2026-12-11"))).toEqual({ kind: "holiday", name: "Founders Day" })
  })

  it("keeps optional holidays as working days, but shows them", () => {
    const ctx = contextFor(cal, null)
    expect(isWorkingDay(ctx, d("2026-12-16"))).toBe(true)
    expect(ctx.optional.get("2026-12-16")).toBe("Optional Day")
  })

  it("returns 0 for a range that is all days off", () => {
    expect(workingDays(contextFor(cal, null), d("2026-12-11"), d("2026-12-13"))).toBe(0)
  })
})
