import { notFound, redirect } from "next/navigation"
import { getSettingsActor, visibleGroups } from "@/lib/settings-nav"

export default async function SettingsIndexPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  const actor = await getSettingsActor(orgSlug)
  const first = visibleGroups(actor.role)[0]?.items[0]
  if (!first) notFound()
  redirect(`/${orgSlug}/settings${first.href}`)
}