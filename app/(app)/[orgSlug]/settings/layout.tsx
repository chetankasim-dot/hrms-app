import { SettingsNav } from "@/components/settings/settings-nav"
import { getSettingsActor, visibleGroups } from "@/lib/settings-nav"

export default async function SettingsLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  const actor = await getSettingsActor(orgSlug)
  const groups = visibleGroups(actor.role)

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <aside className="md:w-56 md:flex-shrink-0">
        <SettingsNav orgSlug={orgSlug} groups={groups} />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}