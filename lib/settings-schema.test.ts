import { describe, expect, it } from "vitest"
import {
  defaultSettings,
  isValidTimeZone,
  mergeSettings,
  parseSettings,
  settingsPatchSchema,
  storedSettings,
} from "./settings-schema"

describe("parseSettings", () => {
  it("gives today's fixed values for an empty or missing field", () => {
    expect(parseSettings({})).toEqual(defaultSettings())
    expect(parseSettings(null)).toEqual(defaultSettings())
    expect(parseSettings("not an object")).toEqual(defaultSettings())
    expect(parseSettings([1, 2])).toEqual(defaultSettings())
  })

  it("keeps valid values and replaces invalid ones with the default", () => {
    const s = parseSettings({ weeklyHours: "abc", inviteDays: 14, weekendDays: [5, 5], dateFormat: "nope" })
    expect(s.weeklyHours).toBe(40)
    expect(s.inviteDays).toBe(14)
    expect(s.weekendDays).toEqual([6, 0])
    expect(s.dateFormat).toBe("DD/MM/YYYY")
  })

  it("fills prompts per role and keeps the ones that were set", () => {
    const s = parseSettings({ ai: { enabled: false, prompts: { EMPLOYEE: ["Hi"], NOT_A_ROLE: ["x"] } } })
    expect(s.ai.enabled).toBe(false)
    expect(s.ai.prompts.EMPLOYEE).toEqual(["Hi"])
    expect(s.ai.prompts.MANAGER).toEqual(defaultSettings().ai.prompts.MANAGER)
    expect(s.ai.prompts).not.toHaveProperty("NOT_A_ROLE")
  })

  it("returns fresh arrays so a caller cannot change the defaults", () => {
    parseSettings({}).weekendDays.push(3)
    expect(parseSettings({}).weekendDays).toEqual([6, 0])
  })
})

describe("storedSettings", () => {
  it("keeps only values that were set and are valid, so defaults can change later", () => {
    expect(storedSettings({ weeklyHours: 45, unknown: 1, inviteDays: -1 })).toEqual({ weeklyHours: 45 })
  })
})

describe("settingsPatchSchema", () => {
  it("drops unknown keys", () => {
    const r = settingsPatchSchema.safeParse({ weeklyHours: 45, isAdmin: true })
    expect(r.success && r.data).toEqual({ weeklyHours: 45 })
  })

  it("refuses invalid values with a reason", () => {
    expect(settingsPatchSchema.safeParse({ weeklyHours: 0 }).success).toBe(false)
    expect(settingsPatchSchema.safeParse({ weekendDays: [0, 1, 2, 3, 4, 5, 6] }).success).toBe(false)
    expect(settingsPatchSchema.safeParse({ weekendDays: [6, 6] }).success).toBe(false)
    expect(settingsPatchSchema.safeParse({ helpdeskCategories: [] }).success).toBe(false)
    expect(settingsPatchSchema.safeParse({ ai: { roles: ["ROOT"] } }).success).toBe(false)
  })
})

describe("mergeSettings", () => {
  it("keeps values the change does not mention", () => {
    const merged = mergeSettings(
      { weeklyHours: 45, ai: { enabled: false, prompts: { EMPLOYEE: ["A"] } } },
      { inviteDays: 3, ai: { prompts: { MANAGER: ["B"] } } }
    )
    expect(merged).toEqual({
      weeklyHours: 45,
      inviteDays: 3,
      ai: { enabled: false, prompts: { EMPLOYEE: ["A"], MANAGER: ["B"] } },
    })
  })
})

describe("isValidTimeZone", () => {
  it("accepts real zones and refuses anything else", () => {
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true)
    expect(isValidTimeZone("America/New_York")).toBe(true)
    expect(isValidTimeZone("Mars/Base")).toBe(false)
    expect(isValidTimeZone("")).toBe(false)
    expect(isValidTimeZone(5)).toBe(false)
  })
})
