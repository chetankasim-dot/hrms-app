import { redirect } from "next/navigation"

// The Account page moved to Settings. The workspace part of the address is kept.
export default async function AccountRedirectPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  redirect(`/${orgSlug}/settings/security`)
}