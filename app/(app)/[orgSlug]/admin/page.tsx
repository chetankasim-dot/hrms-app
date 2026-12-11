import { redirect } from "next/navigation"

// Admin moved into Settings: Users and roles. The workspace part of the address is kept.
export default async function AdminRedirectPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  redirect(`/${orgSlug}/settings/users`)
}