"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

type Group = { title: string; items: { label: string; href: string }[] }

export function SettingsNav({ orgSlug, groups }: { orgSlug: string; groups: Group[] }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Settings sections" className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            {g.title}
          </p>
          <ul>
            {g.items.map((i) => {
              const href = `/${orgSlug}/settings${i.href}`
              const active = pathname === href || pathname.startsWith(href + "/")
              return (
                <li key={i.href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-lg px-2 py-1.5 text-sm transition-colors",
                      active
                        ? "bg-black text-white"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    )}
                  >
                    {i.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}