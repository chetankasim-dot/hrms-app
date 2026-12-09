// Leave arithmetic with no database access, so it can be tested on its own.

// allocated: the type's allowance when the row was created, or when a new allowance was applied
// adjusted: HR's per-person additions (or removals), with a reason in the audit log
export type BalanceNumbers = { allocated: number; carried: number; used: number; pending: number; adjusted?: number }

/** Days given for the year: allowance, carried in and HR adjustments. */
export function entitled(b: BalanceNumbers): number {
  return b.allocated + (b.adjusted ?? 0) + b.carried
}

/** Days that can still be requested. */
export function available(b: BalanceNumbers): number {
  return entitled(b) - b.used - b.pending
}

/**
 * Days carried into a new year: the lower of last year's unused days and the type's limit,
 * only for types with carry forward on. No row last year means nothing to carry.
 * Keep in step with the SQL in ensureBalances().
 */
export function carryFor(
  type: { carryForward: boolean; maxCarry: number | null },
  lastYear: BalanceNumbers | null
): number {
  if (!type.carryForward || !lastYear) return 0
  const unused = Math.max(0, available(lastYear))
  return type.maxCarry == null ? unused : Math.min(unused, type.maxCarry)
}

/**
 * Whether a new yearly allowance can replace the one on an existing balance. The row is left
 * alone when the new figure would leave fewer days than are already used or waiting for approval.
 */
export function canApplyAllowance(b: BalanceNumbers, newAllowance: number): boolean {
  return available({ ...b, allocated: newAllowance }) >= 0
}
