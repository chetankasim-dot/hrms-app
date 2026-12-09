"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Menu } from "lucide-react"

const ROUTE_LABELS: Record<string, string> = {
  "": "Home",
  agent: "AI Agent",
  me: "My profile",
  notifications: "Notifications",
  people: "Employees",
  recruitment: "Recruitment",
  onboarding: "Onboarding",
  offboarding: "Offboarding",
  leave: "Leave",
  attendance: "Attendance",
  timesheets: "Timesheets",
  performance: "Performance",
  compensation: "Compensation",
  learning: "Learning",
  engagement: "Engagement",
  helpdesk: "Help Desk",
  analytics: "Analytics",
  documents: "Documents",
  account: "Account",
  import: "Import employees",
  admin: "Admin",
  billing: "Billing",
  settings: "Settings",
}

type Props = {
  orgSlug: string
  orgName: string
  unread?: number
  menuOpen?: boolean
  onMenu?: () => void
}

export function Topbar({ orgSlug, orgName, unread = 0, menuOpen = false, onMenu }: Props) {
  const pathname = usePathname()
  const segment = pathname.replace(`/${orgSlug}`, "").replace(/^\//, "").split("/")[0]
  const pageTitle = ROUTE_LABELS[segment] ?? segment

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-60 h-14 border-b border-line bg-white flex items-center gap-2 sm:gap-4 px-3 sm:px-6 z-10">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        aria-controls="app-sidebar"
        aria-expanded={menuOpen}
        className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-ink hover:bg-page"
      >
        <Menu className="h-5 w-5" />
      </button>
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
        <span className="hidden sm:inline text-muted truncate">{orgName}</span>
        <span className="hidden sm:inline text-gray-300" aria-hidden>/</span>
        <span className="font-semibold text-ink truncate text-[15px] sm:text-sm">{pageTitle}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <Link
          href={`/${orgSlug}/notifications`}
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative h-10 w-10 rounded-lg flex items-center justify-center text-ink hover:bg-page"
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-white" />
          )}
        </Link>
      </div>
    </header>
  )
}
