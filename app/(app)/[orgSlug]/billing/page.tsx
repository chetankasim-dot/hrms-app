import { redirect } from "next/navigation"

// Billing moved into Settings. Until Plan and usage is merged it lands on Settings itself.
// The workspace part of the address is kept.
export default async function BillingRedirectPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  redirect(`/${orgSlug}/settings`)
}