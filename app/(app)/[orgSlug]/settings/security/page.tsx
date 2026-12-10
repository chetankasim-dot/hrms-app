import { requirePageRole } from "@/lib/access"
import { ChangePassword } from "@/components/account/change-password"
import { CHAT_RETENTION_DAYS } from "@/lib/agent/conversations"

export const metadata = { title: "Password and security" }

export default async function SecurityPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params
  await requirePageRole(orgSlug, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER", "EMPLOYEE"])

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-bold">Password and security</h1>
      <p className="text-sm text-gray-500">Change the password you use to sign in.</p>
      <ChangePassword orgSlug={orgSlug} />
      <div className="rounded-xl border bg-white px-4 py-3">
        <p className="font-medium">HR assistant chats</p>
        <p className="text-sm text-gray-500">
          Your chats are visible only to you, admins included. A chat is deleted {CHAT_RETENTION_DAYS} days after its
          last message. Only questions and answers are kept, not the data the assistant looked up.
        </p>
      </div>
    </div>
  )
}