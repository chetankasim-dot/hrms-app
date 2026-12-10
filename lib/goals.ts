// Roles that can see every goal in the workspace.
export const GOAL_HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]

// Progress is the current value over the target, capped at 100 percent.
// It is null ("no target") when no usable target is set.
export function goalProgress(
  current: number | null | undefined,
  target: number | null | undefined
): number | null {
  if (typeof target !== "number" || !Number.isFinite(target) || target <= 0) return null
  const now = typeof current === "number" && Number.isFinite(current) ? current : 0
  return Math.min(100, Math.max(0, Math.round((now / target) * 100)))
}

export type GoalViewer = { role: string; employeeId: string | null }
export type GoalOwnership = { employeeId: string; managerId: string | null }

// Who may do what with one goal.
//  - The owner can see, edit, post progress and comment.
//  - The owner's direct manager and HR roles can see and comment, but not edit.
//  - Everybody else gets nothing.
export function goalAccess(viewer: GoalViewer, goal: GoalOwnership) {
  const isOwner = !!viewer.employeeId && viewer.employeeId === goal.employeeId
  const isHr = GOAL_HR_ROLES.includes(viewer.role)
  const isManager = !!viewer.employeeId && !!goal.managerId && goal.managerId === viewer.employeeId
  const canView = isOwner || isHr || isManager
  return { isOwner, isHr, isManager, canView, canEdit: isOwner, canComment: canView }
}