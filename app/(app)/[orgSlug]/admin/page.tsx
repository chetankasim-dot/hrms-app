import { redirect } from "next/navigation"

// Admin moved into Settings. Until Users and roles is merged it lands on Settings itself.
// The workspace part of the address is kept.
export default async function AdminRedirectPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  redirect(`/${orgSlug}/settings`)
}