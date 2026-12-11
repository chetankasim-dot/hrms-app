import { describe, expect, it } from "vitest"
import { available, canApplyAllowance, carryFor } from "./leave-math"

const row = (allocated: number, used = 0, pending = 0, carried = 0) => ({ allocated, used, pending, carried })

describe("available", () => {
  it("counts allocated plus carried, less used and pending", () => {
    expect(available(row(18, 4, 2, 3))).toBe(15)
  })

  it("adds HR adjustments", () => {
    expect(available({ ...row(18, 4, 2, 3), adjusted: -2 })).toBe(13)
  })
})

describe("carryFor", () => {
  const earned = { carryForward: true, maxCarry: 10 }

  it("carries nothing for types without carry forward", () => {
    expect(carryFor({ carryForward: false, maxCarry: 10 }, row(12))).toBe(0)
  })

  it("carries nothing when there was no balance last year", () => {
    expect(carryFor(earned, null)).toBe(0)
  })

  it("carries unused days up to the limit", () => {
    expect(carryFor(earned, row(18, 12))).toBe(6)
    expect(carryFor(earned, row(18, 2))).toBe(10)
  })

  it("treats an empty limit as no limit", () => {
    expect(carryFor({ carryForward: true, maxCarry: null }, row(18, 2))).toBe(16)
  })

  it("leaves out pending days and never goes below zero", () => {
    expect(carryFor(earned, row(18, 10, 5))).toBe(3)
    expect(carryFor(earned, row(10, 12))).toBe(0)
  })

  it("includes days that were themselves carried in", () => {
    expect(carryFor({ carryForward: true, maxCarry: null }, row(18, 20, 0, 5))).toBe(3)
  })
})

describe("canApplyAllowance", () => {
  it("allows a raise and a cut that stays above used plus pending", () => {
    expect(canApplyAllowance(row(12, 5, 2), 15)).toBe(true)
    expect(canApplyAllowance(row(12, 5, 2), 7)).toBe(true)
  })

  it("refuses a cut below used plus pending", () => {
    expect(canApplyAllowance(row(12, 5, 2), 6)).toBe(false)
  })

  it("keeps HR adjustments in the sum", () => {
    expect(canApplyAllowance({ ...row(12, 5, 2), adjusted: 1 }, 6)).toBe(true)
  })
})
