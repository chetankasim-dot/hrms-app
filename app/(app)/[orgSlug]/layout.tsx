import { redirect, notFound } from "next/navigation"
import { requireActor, type Actor } from "@/lib/access"
import { unscopedPrisma } from "@/lib/prisma"
import { AppShell } from "@/components/nav/app-shell"

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params

  let actor: Actor | null = null
  try {
    actor = await requireActor(orgSlug)
  } catch (e) {
    // Signed out, disabled, or no workspace: go to login.
    // Signed in but wrong workspace ("Not found"): show not found.
    if (e instanceof Error && e.message === "Not found") notFound()
    actor = null
  }
  if (!actor) redirect("/login")

  const [org, user, unread] = await Promise.all([
    unscopedPrisma.organization.findUnique({
      where: { id: actor.orgId },
      select: { name: true, plan: true },
    }),
    unscopedPrisma.user.findUnique({
      where: { id: actor.userId },
      select: { name: true, email: true },
    }),
    unscopedPrisma.notification.count({
      where: { userId: actor.userId, orgId: actor.orgId, isRead: false },
    }),
  ])
  if (!org) notFound()

  return (
    <AppShell
      orgSlug={orgSlug}
      orgName={org.name}
      plan={org.plan}
      userName={user?.name ?? user?.email ?? "User"}
      userEmail={user?.email ?? ""}
      role={actor.role}
      unread={unread}
    >
      {children}
    </AppShell>
  )
}