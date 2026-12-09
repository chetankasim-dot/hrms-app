import "server-only"
import type { Prisma, PrismaClient } from "@prisma/client"

type Db = PrismaClient | Prisma.TransactionClient

/**
 * The one definition of a seat: a user account that can sign in (isActive). Adding people,
 * importing, switching a user back on and rehiring all count seats this way, and marking
 * someone as left frees theirs. Former employees (SEPARATED) are switched off when they leave,
 * so they do not take a seat.
 */
export async function seatUsage(db: Db, orgId: string) {
  const [org, used] = await Promise.all([
    db.organization.findUnique({ where: { id: orgId }, select: { maxSeats: true } }),
    db.user.count({ where: { orgId, isActive: true } }),
  ])
  const max = org?.maxSeats ?? 50
  return { used, max, left: Math.max(0, max - used) }
}
