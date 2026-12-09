"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { unscopedPrisma } from "@/lib/prisma"
import { requireActor } from "@/lib/access"
import { allowCall } from "@/lib/rate-limit"
import { notifyEmployee } from "@/lib/notify"
import { goalAccess } from "@/lib/goals"

export type GoalResult = { ok: boolean; message?: string; id?: string }

// An error whose message is safe and useful to show to the person
class UserError extends Error {}

function failure(e: unknown): GoalResult {
  if (e instanceof UserError) return { ok: false, message: e.message }
  if (e instanceof Error && ["Not signed in", "Not allowed", "Not found"].includes(e.message))
    return { ok: false, message: "You do not have permission to do this" }
  console.error("[goals]", e) // the real error stays in the server log
  return { ok: false, message: "Something went wrong. Please try again." }
}

const goalSchema = z.object({
  title: z.string().trim().min(3, "Title must be 3 to 120 characters").max(120, "Title must be 3 to 120 characters"),
  description: z.string().trim().max(2000, "The description can be up to 2,000 characters"),
  targetValue: z.number().min(0, "The target cannot be negative").max(1e9, "The target is too large").nullable(),
  unit: z.string().trim().max(30, "The unit can be up to 30 characters"),
  dueDate: z.string().trim().max(10),
})

const progressSchema = z.object({
  value: z.number().min(0, "Progress cannot be negative").max(1e9, "That number is too large"),
  note: z.string().trim().min(1, "Add a short note").max(500, "The note can be up to 500 characters"),
})

const idSchema = z.string().min(1).max(100)

function parseDue(s: string): Date | null {
  if (!s) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new UserError("Due date must be a valid date")
  const d = new Date(`${s}T00:00:00Z`)
  const year = d.getUTCFullYear()
  if (isNaN(d.getTime()) || year < 2000 || year > 2100) throw new UserError("Due date must be a valid date")
  return d
}

function readGoal(input: unknown) {
  const parsed = goalSchema.safeParse(input)
  if (!parsed.success) throw new UserError(parsed.error.issues[0]?.message ?? "Check the form and try again")
  const d = parsed.data
  return {
    title: d.title,
    description: d.description || null,
    targetValue: d.targetValue,
    unit: d.unit || null,
    dueDate: parseDue(d.dueDate),
  }
}

function limit(userId: string, kind: string) {
  if (!allowCall(`${kind}:${userId}`, 60, 60 * 60 * 1000))
    throw new UserError("Too many changes. Try again later.")
}

// A new goal for the signed-in person. The owner always comes from the session, never from the browser.
export async function createGoal(orgSlug: string, input: unknown): Promise<GoalResult> {
  try {
    const actor = await requireActor(orgSlug)
    if (!actor.employeeId) throw new UserError("You do not have an employee record")
    const employeeId = actor.employeeId
    limit(actor.userId, "goal")

    const data = readGoal(input)
    const owned = await unscopedPrisma.goal.count({ where: { orgId: actor.orgId, employeeId } })
    if (owned >= 100) throw new UserError("You can have up to 100 goals")

    const goal = await unscopedPrisma.goal.create({
      data: { orgId: actor.orgId, employeeId, ...data, currentValue: 0 },
    })
    revalidatePath(`/${orgSlug}/performance`)
    return { ok: true, id: goal.id }
  } catch (e) {
    return failure(e)
  }
}

// Edit one of your own goals. The lookup includes the owner, so another person's id finds nothing.
export async function updateGoal(orgSlug: string, goalId: string, input: unknown): Promise<GoalResult> {
  try {
    const actor = await requireActor(orgSlug)
    if (!actor.employeeId) throw new UserError("You do not have an employee record")
    limit(actor.userId, "goal")

    const id = idSchema.safeParse(goalId)
    if (!id.success) throw new UserError("Goal not found")
    const data = readGoal(input)

    const own = await unscopedPrisma.goal.findFirst({
      where: { id: id.data, orgId: actor.orgId, employeeId: actor.employeeId },
      select: { id: true },
    })
    if (!own) throw new UserError("Goal not found")

    await unscopedPrisma.goal.update({ where: { id: own.id }, data })
    revalidatePath(`/${orgSlug}/performance`)
    revalidatePath(`/${orgSlug}/performance/goals/${own.id}`)
    return { ok: true, id: own.id }
  } catch (e) {
    return failure(e)
  }
}

// Post a progress update on one of your own goals: the new value and a note.
export async function addGoalProgress(orgSlug: string, goalId: string, input: unknown): Promise<GoalResult> {
  try {
    const actor = await requireActor(orgSlug)
    if (!actor.employeeId) throw new UserError("You do not have an employee record")
    limit(actor.userId, "goal")

    const id = idSchema.safeParse(goalId)
    if (!id.success) throw new UserError("Goal not found")
    const p = progressSchema.safeParse(input)
    if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Check the form and try again")

    const own = await unscopedPrisma.goal.findFirst({
      where: { id: id.data, orgId: actor.orgId, employeeId: actor.employeeId },
      select: { id: true },
    })
    if (!own) throw new UserError("Goal not found")

    await unscopedPrisma.$transaction(async (tx) => {
      await tx.goal.update({ where: { id: own.id }, data: { currentValue: p.data.value } })
      await tx.goalUpdate.create({
        data: { orgId: actor.orgId, goalId: own.id, authorId: actor.userId, progress: p.data.value, note: p.data.note },
      })
    })
    revalidatePath(`/${orgSlug}/performance`)
    revalidatePath(`/${orgSlug}/performance/goals/${own.id}`)
    return { ok: true, id: own.id }
  } catch (e) {
    return failure(e)
  }
}

// A comment (a note with no progress value). The owner, the owner's direct manager and HR roles may comment.
export async function addGoalComment(orgSlug: string, goalId: string, note: string): Promise<GoalResult> {
  try {
    const actor = await requireActor(orgSlug)
    limit(actor.userId, "goal-comment")

    const id = idSchema.safeParse(goalId)
    if (!id.success) throw new UserError("Goal not found")
    const text = z.string().trim().min(1, "Write a comment").max(500, "The comment can be up to 500 characters").safeParse(note)
    if (!text.success) throw new UserError(text.error.issues[0]?.message ?? "Write a comment")

    const goal = await unscopedPrisma.goal.findFirst({
      where: { id: id.data, orgId: actor.orgId },
      select: { id: true, title: true, employeeId: true, employee: { select: { managerId: true } } },
    })
    if (!goal) throw new UserError("Goal not found")

    const access = goalAccess(
      { role: actor.role, employeeId: actor.employeeId ?? null },
      { employeeId: goal.employeeId, managerId: goal.employee.managerId }
    )
    // The same message as "does not exist", so nobody can find out which ids exist
    if (!access.canComment) throw new UserError("Goal not found")

    await unscopedPrisma.goalUpdate.create({
      data: { orgId: actor.orgId, goalId: goal.id, authorId: actor.userId, progress: null, note: text.data },
    })

    if (!access.isOwner) {
      await notifyEmployee({
        orgId: actor.orgId,
        employeeId: goal.employeeId,
        title: "New comment on your goal",
        body: goal.title,
        type: "goal",
        link: `/${orgSlug}/performance/goals/${goal.id}`,
      })
    }
    revalidatePath(`/${orgSlug}/performance/goals/${goal.id}`)
    return { ok: true, id: goal.id }
  } catch (e) {
    return failure(e)
  }
}