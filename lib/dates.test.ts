import { describe, expect, it } from "vitest"
import {
  formatTime,
  isoDay,
  mondayOf,
  orgHour,
  orgMonthKey,
  orgMonthStart,
  orgToday,
  orgWeekStart,
  orgYear,
} from "./dates"

const IN = "Asia/Kolkata"
const NY = "America/New_York"

describe("orgToday", () => {
  it("uses the India date when it is still yesterday in UTC", () => {
    const now = new Date("2026-12-08T20:30:00Z") // 02:00 on 9 Dec in India
    expect(isoDay(orgToday(IN, now))).toBe("2026-12-09")
    expect(isoDay(orgToday("UTC", now))).toBe("2026-12-08")
  })

  it("gives each workspace its own date at the same moment", () => {
    const now = new Date("2026-12-09T02:00:00Z") // 07:30 on 9 Dec in India, 21:00 on 8 Dec in New York
    expect(isoDay(orgToday(IN, now))).toBe("2026-12-09")
    expect(isoDay(orgToday(NY, now))).toBe("2026-12-08")
  })

  it("returns midnight UTC, the form date columns use", () => {
    expect(orgToday(IN, new Date("2026-03-01T10:00:00Z")).toISOString()).toBe("2026-03-01T00:00:00.000Z")
  })

  it("handles the start of daylight saving time in New York", () => {
    // Clocks jump from 02:00 to 03:00 on 8 March 2026
    expect(isoDay(orgToday(NY, new Date("2026-03-08T04:59:00Z")))).toBe("2026-03-07")
    expect(isoDay(orgToday(NY, new Date("2026-03-08T07:30:00Z")))).toBe("2026-03-08")
    expect(orgHour(NY, new Date("2026-03-08T07:30:00Z"))).toBe(3)
  })

  it("is exact at the India midnight boundary", () => {
    expect(isoDay(orgToday(IN, new Date("2026-12-08T18:29:59Z")))).toBe("2026-12-08")
    expect(isoDay(orgToday(IN, new Date("2026-12-08T18:30:00Z")))).toBe("2026-12-09")
  })
})

describe("year and month", () => {
  it("rolls over to the new year in India before UTC does", () => {
    const now = new Date("2026-12-31T19:00:00Z") // 00:30 on 1 Jan 2027 in India
    expect(orgYear(IN, now)).toBe(2027)
    expect(orgYear("UTC", now)).toBe(2026)
    expect(orgMonthKey(IN, now)).toBe("2027-01")
    expect(isoDay(orgMonthStart(IN, now))).toBe("2027-01-01")
  })
})

describe("weeks", () => {
  it("starts the week on Monday", () => {
    expect(isoDay(mondayOf(new Date("2026-12-09T00:00:00Z")))).toBe("2026-12-07") // Wednesday
    expect(isoDay(mondayOf(new Date("2026-12-07T00:00:00Z")))).toBe("2026-12-07") // Monday
    expect(isoDay(mondayOf(new Date("2026-12-13T00:00:00Z")))).toBe("2026-12-07") // Sunday
  })

  it("uses the workspace's day to pick the week", () => {
    const now = new Date("2026-12-06T20:00:00Z") // Sunday in UTC, Monday 01:30 in India
    expect(isoDay(orgWeekStart(IN, now))).toBe("2026-12-07")
    expect(isoDay(orgWeekStart("UTC", now))).toBe("2026-11-30")
  })
})

describe("orgHour and formatTime", () => {
  it("reads the hour in the time zone", () => {
    expect(orgHour(IN, new Date("2026-12-09T06:30:00Z"))).toBe(12)
    expect(orgHour(IN, new Date("2026-12-08T18:30:00Z"))).toBe(0)
  })

  it("shows a moment in the workspace's time", () => {
    expect(formatTime(new Date("2026-12-09T03:35:00Z"), IN)).toBe("9:05 AM")
  })
})
