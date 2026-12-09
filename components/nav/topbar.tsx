"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell } from "lucide-react"
import { cn } from "@/lib/utils"

const ROUTE_LABELS: Record<string, string> = {
  "": "Home",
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
  import: "Import employees", // goes away when /import redirects to /people (after PR #13)
  settings: "Settings",
}

type Props = {
  orgSlug: string
  orgName: string // the layout passes this in, but the top bar does not show it
  unread?: number // number of unread notifications, shown on the bell
}

export function Topbar({ orgSlug, unread = 0 }: Props) {
  const pathname = usePathname()
  const segment = pathname.replace(`/${orgSlug}`, "").replace(/^\//, "").split("/")[0]
  const pageTitle = ROUTE_LABELS[segment] ?? segment

  const onNotifications = pathname.startsWith(`/${orgSlug}/notifications`)

  return (
    <header className="fixed top-0 right-0 left-56 h-12 border-b bg-white flex items-center px-5 z-10">
      <h1 className="text-sm font-semibold text-gray-800">{pageTitle}</h1>

      <div className="ml-auto flex items-center gap-2">
        <Link
          href={`/${orgSlug}/notifications`}
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          className={cn(
            "relative flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300",
            onNotifications && "bg-gray-100 text-gray-900"
          )}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-semibold leading-none text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
      </div>
    </header>
  )
}