"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, Bot, Users, UserPlus, ClipboardList, DoorOpen,
  CalendarOff, Timer, Clock, TrendingUp, DollarSign, GraduationCap,
  Heart, Headphones, BarChart2, FileText, Settings,
  ChevronRight, ChevronUp, User, Lock, LogOut,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { signOutAction } from "@/server/actions/signout"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard, Bot, Users, UserPlus, ClipboardList, DoorOpen,
  CalendarOff, Timer, Clock, TrendingUp, DollarSign, GraduationCap,
  Heart, Headphones, BarChart2, FileText, Settings,
}

const ALL = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER", "EMPLOYEE"]
const HR = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]

type Item = {
  label: string
  href: string
  icon: string
  roles: string[]
  employeeHref?: string // where the link goes for a plain employee
  match?: string // path used to decide if the item is highlighted
}

const NAV: { section: string; items: Item[] }[] = [
  {
    section: "Workspace",
    items: [
      { label: "Home", href: "", icon: "LayoutDashboard", roles: ALL },
    ],
  },
  {
    section: "People",
    items: [
      { label: "Employees", href: "/people", icon: "Users", roles: ALL, employeeHref: "/people/directory", match: "/people" },
      { label: "Recruitment", href: "/recruitment", icon: "UserPlus", roles: HR },
      { label: "Onboarding", href: "/onboarding", icon: "ClipboardList", roles: HR },
      { label: "Offboarding", href: "/offboarding", icon: "DoorOpen", roles: HR },
    ],
  },
  {
    section: "Time",
    items: [
      { label: "Leave", href: "/leave", icon: "CalendarOff", roles: ALL },
      { label: "Attendance", href: "/attendance", icon: "Timer", roles: ALL },
      { label: "Timesheets", href: "/timesheets", icon: "Clock", roles: ALL },
    ],
  },
  {
    section: "Performance",
    items: [
      { label: "Performance", href: "/performance", icon: "TrendingUp", roles: ALL },
      { label: "Compensation", href: "/compensation", icon: "DollarSign", roles: HR },
    ],
  },
  {
    section: "Culture",
    items: [
      { label: "Learning", href: "/learning", icon: "GraduationCap", roles: ALL },
      { label: "Engagement", href: "/engagement", icon: "Heart", roles: ALL },
      { label: "Help Desk", href: "/helpdesk", icon: "Headphones", roles: ALL },
    ],
  },
  {
    section: "Intelligence",
    items: [
      { label: "Analytics", href: "/analytics", icon: "BarChart2", roles: HR },
      { label: "Documents", href: "/documents", icon: "FileText", roles: ALL },
    ],
  },
  {
    section: "Settings",
    items: [
      { label: "Settings", href: "/settings", icon: "Settings", roles: ALL },
    ],
  },
]

type Props = {
  orgSlug: string
  orgName: string
  plan: string
  userName: string
  userEmail: string
  role: string
  unread?: number // not used here: the bell in the top bar shows it
}

function UserMenu({
  orgSlug,
  userName,
  role,
}: {
  orgSlug: string
  userName: string
  role: string
}) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  // Close on Escape and on a click outside the menu
  useEffect(() => {
    if (!open) return

    function onMouseDown(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener("mousedown", onMouseDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onMouseDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const itemClass =
    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"

  return (
    <div ref={wrapperRef} className="relative px-3 py-3 border-t flex-shrink-0">
      {open && (
        <div
          role="menu"
          aria-label="User menu"
          className="absolute bottom-full left-3 right-3 mb-1 rounded-lg border bg-white py-1 shadow-lg z-30"
        >
          <Link
            role="menuitem"
            href={`/${orgSlug}/me`}
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <User className="h-4 w-4 flex-shrink-0" />
            My profile
          </Link>
          <Link
            role="menuitem"
            href={`/${orgSlug}/settings/security`}
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <Lock className="h-4 w-4 flex-shrink-0" />
            Password and security
          </Link>
          <form action={signOutAction} role="none">
            <button type="submit" role="menuitem" className={itemClass}>
              <LogOut className="h-4 w-4 flex-shrink-0" />
              Sign out
            </button>
          </form>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
      >
        <div className="h-7 w-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium truncate">{userName}</p>
          <p className="text-[10px] text-gray-400 truncate">{role.replace("_", " ")}</p>
        </div>
        <ChevronUp
          className={cn(
            "h-3.5 w-3.5 flex-shrink-0 text-gray-400 transition-transform",
            open ? "" : "rotate-180"
          )}
        />
      </button>
    </div>
  )
}

export function Sidebar({ orgSlug, orgName, plan, userName, role }: Props) {
  const pathname = usePathname()

  const planColors: Record<string, string> = {
    STARTER: "bg-gray-100 text-gray-600",
    GROWTH: "bg-blue-50 text-blue-700",
    ENTERPRISE: "bg-violet-50 text-violet-700",
  }

  // Only show the items this role can use, and drop sections that end up empty
  const groups = NAV.map((g) => ({
    section: g.section,
    items: g.items.filter((i) => i.roles.includes(role)),
  })).filter((g) => g.items.length > 0)

  return (
    <aside className="fixed left-0 top-0 h-screen w-56 border-r bg-white flex flex-col z-20 overflow-hidden">

      <div className="px-4 py-4 border-b flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-7 w-7 rounded-lg bg-black flex items-center justify-center flex-shrink-0">
            <Bot className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="font-bold tracking-tight">HRMS</span>
        </div>
        <p className="text-xs font-medium text-gray-700 truncate">{orgName}</p>
        <span className={cn(
          "inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full font-medium",
          planColors[plan] ?? planColors.STARTER
        )}>
          {plan}
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {groups.map((group) => (
          <div key={group.section} className="mb-4">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-1">
              {group.section}
            </p>
            {group.items.map((item) => {
              const target = role === "EMPLOYEE" && item.employeeHref ? item.employeeHref : item.href
              const href = `/${orgSlug}${target}`
              const base = `/${orgSlug}${item.match ?? item.href}`
              const isActive = item.href === ""
                ? pathname === `/${orgSlug}`
                : pathname.startsWith(base)
              const Icon = ICON_MAP[item.icon]
              return (
                <Link key={item.label} href={href}>
                  <div className={cn(
                    "flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm transition-colors mb-0.5",
                    isActive
                      ? "bg-black text-white"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  )}>
                    {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                    <span>{item.label}</span>
                    {isActive && <ChevronRight className="h-3 w-3 ml-auto opacity-60" />}
                  </div>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <UserMenu orgSlug={orgSlug} userName={userName} role={role} />

    </aside>
  )
}