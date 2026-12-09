"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import type { Prisma, Role } from "@prisma/client"
import { unscopedPrisma } from "@/lib/prisma"
import { requireActor, type Actor } from "@/lib/access"
import { audit, AUDIT_ACTIONS } from "@/lib/audit"

// Who may manage users, and which roles count as "admin" for the one-admin rule
const MANAGER_ROLES: Role[] = ["SUPER_ADMIN", "HR_ADMIN"]
const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "HR_ADMIN"]
const ALL_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER", "EMPLOYEE"] as const

export type UserActionResult = { ok: true; message?: string } | { ok: false; message: string }

// An error whose message is safe to show
class UserError extends Error {}

function failure(e: unknown): UserActionResult {
  if (e instanceof UserError) return { ok: false, message: e.message }
  if (e instanceof Error && ["Not signed in", "Not allowed", "Not found"].includes(e.message))
    return { ok: false, message: "You do not have permission to do this" }
  console.error("[users]", e)
  return { ok: false, message: "Something went wrong. Please try again." }
}

const id = z.string().min(1).max(100)

type Tx = Prisma.TransactionClient

/**
 * Runs a change under the workspace's advisory lock (the same lock the employee import takes),
 * after checking again, inside the lock, that the person acting is still an active admin.
 * Two admins changing each other at the same moment are handled one after the other.
 */
async function lockedForAdmin<T>(actor: Actor, fn: (tx: Tx, actorRole: Role) => Promise<T>): Promise<T> {
  return unscopedPrisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${actor.orgId}))`
    const me = await tx.user.findFirst({
      where: { id: actor.userId, orgId: actor.orgId },
      select: { role: true, isActive: true },
    })
    if (!me || !me.isActive || !MANAGER_ROLES.includes(me.role)) throw new UserError("You do not have permission to do this")
    return fn(tx, me.role)
  })
}

async function loadTarget(tx: Tx, orgId: string, userId: string) {
  const target = await tx.user.findFirst({
    where: { id: userId, orgId },
    select: { id: true, email: true, role: true, isActive: true },
  })
  // A user from another workspace gets the same answer as one that does not exist
  if (!target) throw new UserError("User not found")
  return target
}

// HR Admins may not touch Super Admins
function assertCanManage(actorRole: Role, targetRole: Role) {
  if (actorRole !== "SUPER_ADMIN" && targetRole === "SUPER_ADMIN")
    throw new UserError("Only a Super Admin can change a Super Admin")
}

async function otherActiveAdmins(tx: Tx, orgId: string, exceptUserId: string) {
  return tx.user.count({
    where: { orgId, isActive: true, role: { in: ADMIN_ROLES }, id: { not: exceptUserId } },
  })
}

function refresh(orgSlug: string) {
  revalidatePath(`/${orgSlug}/settings/users`)
  revalidatePath(`/${orgSlug}`, "layout")
}

/** Gives a user another role. */
export async function changeRole(orgSlug: string, userId: string, role: string): Promise<UserActionResult> {
  try {
    const actor = await requireActor(orgSlug, MANAGER_ROLES)
    const target = id.safeParse(userId)
    const newRole = z.enum(ALL_ROLES).safeParse(role)
    if (!target.success) throw new UserError("User not found")
    if (!newRole.success) throw new UserError("Choose a valid role")
    if (target.data === actor.userId) throw new UserError("You cannot change your own role")

    const changed = await lockedForAdmin(actor, async (tx, actorRole) => {
      const t = await loadTarget(tx, actor.orgId, target.data)
      assertCanManage(actorRole, t.role)
      if (newRole.data === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN")
        throw new UserError("Only a Super Admin can make someone a Super Admin")
      if (t.role === newRole.data) return false

      const losesAdmin = ADMIN_ROLES.includes(t.role) && !ADMIN_ROLES.includes(newRole.data)
      if (t.isActive && losesAdmin && (await otherActiveAdmins(tx, actor.orgId, t.id)) === 0)
        throw new UserError("The workspace must keep at least one active admin")

      await tx.user.update({ where: { id: t.id }, data: { role: newRole.data } })
      await audit(tx, actor, {
        action: AUDIT_ACTIONS.userRoleChanged,
        entity: "user",
        entityId: t.id,
        before: { email: t.email, role: t.role },
        after: { email: t.email, role: newRole.data },
      })
      return true
    })

    refresh(orgSlug)
    return { ok: true, message: changed ? "Role changed" : "No change" }
  } catch (e) {
    return failure(e)
  }
}

/** Switches a user's sign-in off or back on. */
export async function setUserActive(orgSlug: string, userId: string, active: boolean): Promise<UserActionResult> {
  try {
    const actor = await requireActor(orgSlug, MANAGER_ROLES)
    const target = id.safeParse(userId)
    const on = z.boolean().safeParse(active)
    if (!target.success) throw new UserError("User not found")
    if (!on.success) throw new UserError("Invalid request")
    if (target.data === actor.userId) throw new UserError("You cannot switch off your own account")

    const changed = await lockedForAdmin(actor, async (tx, actorRole) => {
      const t = await loadTarget(tx, actor.orgId, target.data)
      assertCanManage(actorRole, t.role)
      if (t.isActive === on.data) return false

      if (!on.data) {
        if (ADMIN_ROLES.includes(t.role) && (await otherActiveAdmins(tx, actor.orgId, t.id)) === 0)
          throw new UserError("The workspace must keep at least one active admin")
        // Unused invite links for this person stop working
        await tx.organizationInvite.updateMany({
          where: { orgId: actor.orgId, email: t.email, usedAt: null, expiresAt: { gt: new Date() } },
          data: { expiresAt: new Date() },
        })
      } else {
        // Switching someone back on uses a seat
        const [org, activeUsers] = await Promise.all([
          tx.organization.findUnique({ where: { id: actor.orgId }, select: { maxSeats: true } }),
          tx.user.count({ where: { orgId: actor.orgId, isActive: true } }),
        ])
        if (activeUsers >= (org?.maxSeats ?? 50))
          throw new UserError("All seats on your plan are in use. Switch someone off or raise the seat limit first.")
      }

      await tx.user.update({ where: { id: t.id }, data: { isActive: on.data } })
      await audit(tx, actor, {
        action: on.data ? AUDIT_ACTIONS.userReactivated : AUDIT_ACTIONS.userDeactivated,
        entity: "user",
        entityId: t.id,
        before: { email: t.email, isActive: t.isActive },
        after: { email: t.email, isActive: on.data },
      })
      return true
    })

    refresh(orgSlug)
    return { ok: true, message: changed ? (on.data ? "Account switched on" : "Account switched off") : "No change" }
  } catch (e) {
    return failure(e)
  }
}

/** Stops an unused invite link from working. */
export async function cancelInvite(orgSlug: string, inviteId: string): Promise<UserActionResult> {
  try {
    const actor = await requireActor(orgSlug, MANAGER_ROLES)
    const target = id.safeParse(inviteId)
    if (!target.success) throw new UserError("Invite not found")

    await unscopedPrisma.$transaction(async (tx) => {
      const invite = await tx.organizationInvite.findFirst({
        where: { id: target.data, orgId: actor.orgId },
        select: { id: true, email: true, usedAt: true, expiresAt: true },
      })
      if (!invite) throw new UserError("Invite not found")
      if (invite.usedAt) throw new UserError("This invite has already been used")
      if (invite.expiresAt <= new Date()) return // already not working

      await tx.organizationInvite.update({ where: { id: invite.id }, data: { expiresAt: new Date() } })
      await audit(tx, actor, {
        action: AUDIT_ACTIONS.inviteCancelled,
        entity: "invite",
        entityId: invite.id,
        before: { email: invite.email, expiresAt: invite.expiresAt },
      })
    })

    refresh(orgSlug)
    return { ok: true, message: "Invite cancelled" }
  } catch (e) {
    return failure(e)
  }
}
