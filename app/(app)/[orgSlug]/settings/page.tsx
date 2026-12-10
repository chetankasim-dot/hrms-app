import Link from "next/link"
import { requirePageRole } from "@/lib/access"
import { CHAT_RETENTION_DAYS } from "@/lib/agent/conversations"

// Temporary index until the settings layout (R2) lists every section
const SECTIONS = [
  { href: "/settings/users", label: "Users and roles", note: "Change roles, switch accounts on or off, manage invites." },
  { href: "/settings/leave", label: "Leave policy", note: "Leave types, days per year, carry forward." },
  { href: "/settings/holidays", label: "Holidays and working week", note: "Holidays by year and location, weekend days." },
  { href: "/settings/approvals", label: "Approvals", note: "Who approves leave and timesheets, and when to remind them." },
]

export default async function Page({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params
  await requirePageRole(orgSlug, ["SUPER_ADMIN", "HR_ADMIN"])
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href={"/" + orgSlug} className="text-sm text-gray-500 hover:text-ink">← Dashboard</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-medium">Settings</span>
      </div>
      <h1 className="text-2xl font-bold">Settings</h1>
      <ul className="divide-y rounded-xl border bg-white">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link href={`/${orgSlug}${s.href}`} className="block px-4 py-3 hover:bg-gray-50">
              <p className="font-medium">{s.label}</p>
              <p className="text-sm text-gray-500">{s.note}</p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="rounded-xl border bg-white px-4 py-3">
        <p className="font-medium">HR assistant chats</p>
        <p className="text-sm text-gray-500">
          Each person&apos;s chats are visible only to them, admins included. A chat is deleted {CHAT_RETENTION_DAYS} days after
          its last message. Only questions and answers are kept, not the data the assistant looked up.
        </p>
      </div>
      <p className="text-sm text-gray-400">More sections are being built.</p>
    </div>
  )
}
