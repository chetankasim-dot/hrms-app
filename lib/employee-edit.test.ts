import { describe, expect, it } from "vitest"
import { diffFields, managerChainHasEmployee, parseDay, validEmail, validPhone } from "./employee-edit"

describe("diffFields", () => {
  it("lists only the fields that changed", () => {
    expect(diffFields({ a: "x", b: "y" }, { a: "x", b: "z" })).toEqual(["b"])
  })

  it("treats a missing value and null as the same", () => {
    expect(diffFields({ a: null }, { a: null, b: null })).toEqual([])
  })

  it("sees a change from a value to empty", () => {
    expect(diffFields({ a: "x" }, { a: null })).toEqual(["a"])
  })
})

describe("parseDay", () => {
  it("accepts an empty value as no date", () => {
    expect(parseDay("")).toEqual({ ok: true, date: null, day: null })
  })

  it("accepts a real date", () => {
    const r = parseDay("2026-03-09")
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.day).toBe("2026-03-09")
  })

  it.each(["2026-02-30", "2026-13-01", "1850-01-01", "09-03-2026", "abc"])("refuses %s", (v) => {
    expect(parseDay(v).ok).toBe(false)
  })
})

describe("validPhone and validEmail", () => {
  it("checks the number of digits", () => {
    expect(validPhone("+91 98765 43210")).toBe(true)
    expect(validPhone("12345")).toBe(false)
    expect(validPhone("1234567890123456")).toBe(false)
  })

  it("checks the shape of an email", () => {
    expect(validEmail("asha@example.com")).toBe(true)
    expect(validEmail("asha@")).toBe(false)
  })
})

describe("managerChainHasEmployee", () => {
  // b reports to a, and c reports to b
  const map: Record<string, string> = { b: "a", c: "b" }
  const managerOf = async (id: string) => map[id] ?? null

  it("refuses a person as their own manager", async () => {
    expect(await managerChainHasEmployee("a", "a", managerOf)).toBe(true)
  })

  it("refuses a manager who is below the employee", async () => {
    expect(await managerChainHasEmployee("a", "c", managerOf)).toBe(true)
  })

  it("allows a manager who is above the employee", async () => {
    expect(await managerChainHasEmployee("c", "a", managerOf)).toBe(false)
  })

  it("treats a loop elsewhere in the chain as a problem", async () => {
    const loop: Record<string, string> = { b: "c", c: "b" }
    expect(await managerChainHasEmployee("a", "b", async (id) => loop[id] ?? null)).toBe(true)
  })
})