import { describe, expect, it } from "vitest"
import { recentJoiners, upcomingAnniversaries, upcomingBirthdays } from "./celebrations"

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const p = (name: string, dob: string | null, join: string | null) => ({
  name,
  dateOfBirth: dob ? d(dob) : null,
  joinDate: join ? d(join) : null,
})

describe("upcomingBirthdays", () => {
  const today = d("2026-12-10")
  it("includes today and the next seven days, soonest first", () => {
    const people = [p("later", "1990-12-17", null), p("today", "1985-12-10", null), p("past", "1990-12-09", null), p("too far", "1990-12-18", null)]
    expect(upcomingBirthdays(people, today).map((x) => x.person.name)).toEqual(["today", "later"])
  })
  it("shows early-January birthdays in late December", () => {
    const r = upcomingBirthdays([p("new year", "1990-01-02", null)], d("2026-12-29"))
    expect(r.map((x) => x.on.toISOString().slice(0, 10))).toEqual(["2027-01-02"])
  })
  it("ignores people with no date of birth", () => {
    expect(upcomingBirthdays([p("none", null, null)], today)).toEqual([])
  })
})

describe("upcomingAnniversaries", () => {
  const today = d("2026-12-10")
  it("counts completed years and skips people who joined this year or later", () => {
    const people = [p("three", null, "2023-12-12"), p("new", null, "2026-12-01"), p("future", null, "2027-01-05"), p("one", null, "2025-12-10")]
    expect(upcomingAnniversaries(people, today).map((x) => [x.person.name, x.years])).toEqual([["one", 1], ["three", 3]])
  })
})

describe("recentJoiners", () => {
  const today = d("2026-12-10")
  it("covers the last 30 days up to today, newest first, and not people who start later", () => {
    const people = [p("old", null, "2026-11-01"), p("recent", null, "2026-11-20"), p("today", null, "2026-12-10"), p("future", null, "2026-12-15")]
    expect(recentJoiners(people, today).map((x) => x.name)).toEqual(["today", "recent"])
  })
})
