"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard, Bot, Users, UserPlus, ClipboardList, DoorOpen,
  CalendarOff, Timer, Clock, TrendingUp, DollarSign, GraduationCap,
  Heart, Headphones, BarChart2, FileText, Shield, Settings, CreditCard,
  Upload, ChevronRight, User, Lock, Bell, LogOut, X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { signOutAction } from "@/server/actions/signout"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard, Bot, Users, UserPlus, ClipboardList, DoorOpen,
  CalendarOff, Timer, Clock, TrendingUp, DollarSign, GraduationCap,
  Heart, Headphones, BarChart2, FileText, Shield, Settings, CreditCard, Upload, User, Lock, Bell,
}

const ALL = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER", "EMPLOYEE"]
const HR = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]
const ADMIN = ["SUPER_ADMIN", "HR_ADMIN"]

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
      { label: "My profile", href: "/me", icon: "User", roles: ALL },
      { label: "Notifications", href: "/notifications", icon: "Bell", roles: ALL },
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
      { label: "Account", href: "/account", icon: "Lock", roles: ALL },
      { label: "Import", href: "/import", icon: "Upload", roles: HR },
      { label: "Admin", href: "/admin", icon: "Shield", roles: ADMIN },
      { label: "Billing", href: "/billing", icon: "CreditCard", roles: ADMIN },
      { label: "Settings", href: "/settings", icon: "Settings", roles: ADMIN },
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
  unread?: number
  /** Mobile only: whether the slide-out menu is open. Always visible from lg up. */
  open?: boolean
  onClose?: () => void
}

export function Sidebar({ orgSlug, orgName, plan, userName, role, unread = 0, open = false, onClose }: Props) {
  const pathname = usePathname()

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  // Only show the items this role can use, and drop sections that end up empty
  const groups = NAV.map((g) => ({
    section: g.section,
    items: g.items.filter((i) => i.roles.includes(role)),
  })).filter((g) => g.items.length > 0)

  return (
    <aside
      id="app-sidebar"
      className={cn(
        "fixed left-0 top-0 h-dvh w-72 max-w-[85vw] lg:w-60 bg-ink text-white flex flex-col z-40 lg:z-20 overflow-hidden",
        "transition-transform duration-200 ease-out lg:translate-x-0",
        open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      )}
    >

      <div className="px-4 pt-5 pb-3 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-brand flex items-center justify-center flex-shrink-0 font-bold">
            {orgName.charAt(0).toUpperCase() || "V"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold truncate">{orgName}</p>
            <p className="text-xs text-white/60 capitalize">{plan.toLowerCase()} plan</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden h-10 w-10 -mr-1 rounded-lg flex items-center justify-center text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
        {groups.map((group) => (
          <div key={group.section} className="mt-4">
            <p className="text-[11px] font-bold text-white/50 uppercase tracking-[0.12em] px-2.5 mb-1.5">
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
              const showBadge = item.label === "Notifications" && unread > 0
              return (
                <Link
                  key={item.label}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-2.5 h-11 lg:h-9 px-2.5 rounded-lg text-[15px] lg:text-sm transition-colors mb-0.5",
                    isActive
                      ? "bg-brand text-white font-semibold"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {Icon && <Icon className="h-[18px] w-[18px] flex-shrink-0" />}
                  <span className="truncate">{item.label}</span>
                  {showBadge && (
                    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-ink">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                  {isActive && !showBadge && <ChevronRight className="h-3.5 w-3.5 ml-auto opacity-70" />}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="px-3 py-3 border-t border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2.5 px-1">
          <div className="h-9 w-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{userName}</p>
            <p className="text-xs text-white/60 truncate capitalize">{role.replace(/_/g, " ").toLowerCase()}</p>
          </div>
          {/* Server action sign-out: goes straight to the login page */}
          <form action={signOutAction}>
            <button
              type="submit"
              aria-label="Sign out"
              title="Sign out"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

    </aside>
  )
}