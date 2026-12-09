"use client"

import { useMemo, useState, useTransition } from "react"
import { changeRole, setUserActive, cancelInvite } from "@/server/actions/users"
import { createInvite } from "@/server/actions/invites"
import { cn } from "@/lib/utils"

export type UserRow = {
  id: string
  name: string
  email: string
  designation: string | null
  role: string
  isActive: boolean
  signIn: "ready" | "invited" | "none"
  isSelf: boolean
}

export type InviteRow = {
  id: string
  email: string
  name: string
  employeeId: string | null
  expiresAt: string
}

const ROLES = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "HR_ADMIN", label: "HR Admin" },
  { value: "HR_MANAGER", label: "HR Manager" },
  { value: "MANAGER", label: "Manager" },
  { value: "EMPLOYEE", label: "Employee" },
]

const ROLE_LABEL = Object.fromEntries(ROLES.map((r) => [r.value, r.label]))

// What each role can do today. Keep in step with the role lists on the pages.
const ROLE_SUMMARY: { role: string; can: string }[] = [
  { role: "Super Admin", can: "Everything an HR Admin can do, and manage other Super Admins." },
  { role: "HR Admin", can: "All employees and their personal details, add and import employees, approve any leave or timesheet, workspace settings, users and roles, plan and billing." },
  { role: "HR Manager", can: "All employees and their personal details, add and import employees, approve any leave or timesheet, analytics. No workspace settings." },
  { role: "Manager", can: "Approve leave and timesheets for their direct reports, see their team's report and leave balances." },
  { role: "Employee", can: "Their own profile, leave, attendance, timesheets and help desk tickets, and the employee directory." },
]

const SIGN_IN_LABEL: Record<UserRow["signIn"], string> = {
  ready: "Password set",
  invited: "Invite sent",
  none: "Not invited",
}

type Props = {
  orgSlug: string
  actorRole: string
  users: UserRow[]
  invites: InviteRow[]
  seatsUsed: number
  maxSeats: number
}

export function UsersAndRoles({ orgSlug, actorRole, users, invites, seatsUsed, maxSeats }: Props) {
  const [query, setQuery] = useState("")
  const [show, setShow] = useState<"all" | "active" | "off">("all")
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const isSuper = actorRole === "SUPER_ADMIN"

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return users.filter(
      (u) =>
        (show === "all" || (show === "active" ? u.isActive : !u.isActive)) &&
        (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
    )
  }, [users, query, show])

  function run(fn: () => Promise<{ ok: boolean; message?: string; link?: string }>) {
    setMessage(null)
    setLink(null)
    startTransition(async () => {
      const res = await fn()
      setMessage({ text: res.message ?? (res.ok ? "Done" : "Something went wrong"), error: !res.ok })
      if (res.link) setLink(res.link)
    })
  }

  function onRole(u: UserRow, role: string) {
    if (role === u.role) return
    if (!confirm(`Change ${u.name} from ${ROLE_LABEL[u.role]} to ${ROLE_LABEL[role]}?`)) return
    run(() => changeRole(orgSlug, u.id, role))
  }

  function onActive(u: UserRow) {
    const verb = u.isActive ? "Switch off" : "Switch on"
    const note = u.isActive ? " They will be signed out on their next click." : ""
    if (!confirm(`${verb} ${u.name}'s account?${note}`)) return
    run(() => setUserActive(orgSlug, u.id, !u.isActive))
  }

  const nearlyFull = seatsUsed / Math.max(maxSeats, 1) >= 0.8

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users and roles</h1>
          <p className="text-sm text-gray-500">Who can sign in, and what each person can do.</p>
        </div>
        <div className={cn("rounded-lg border px-3 py-2 text-sm", nearlyFull ? "border-amber-300 bg-amber-50" : "bg-white")}>
          <span className="font-semibold">{seatsUsed}</span> of {maxSeats} seats in use
        </div>
      </div>

      {message && (
        <div className={cn("rounded-lg px-3 py-2 text-sm", message.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800")}>
          {message.text}
          {link && (
            <div className="mt-2 flex items-center gap-2">
              <input readOnly value={link} className="flex-1 rounded border bg-white px-2 py-1 text-xs" onFocus={(e) => e.target.select()} />
              <button className="text-xs underline" onClick={() => navigator.clipboard.writeText(link)}>Copy</button>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email"
            className="w-64 rounded-lg border px-3 py-1.5 text-sm"
          />
          <select value={show} onChange={(e) => setShow(e.target.value as typeof show)} className="rounded-lg border px-2 py-1.5 text-sm">
            <option value="all">Everyone</option>
            <option value="active">Switched on</option>
            <option value="off">Switched off</option>
          </select>
          <span className="ml-auto text-xs text-gray-400">{visible.length} shown</span>
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-3 py-2">Person</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Sign-in</th>
                <th className="px-3 py-2">Account</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => {
                const locked = u.isSelf || (!isSuper && u.role === "SUPER_ADMIN")
                const why = u.isSelf ? "You cannot change your own account" : "Only a Super Admin can change a Super Admin"
                return (
                  <tr key={u.id} className={cn("border-t", !u.isActive && "bg-gray-50 text-gray-400")}>
                    <td className="px-3 py-2">
                      <p className="font-medium text-gray-900">{u.name}{u.isSelf && <span className="ml-1 text-xs text-gray-400">(you)</span>}</p>
                      <p className="text-xs text-gray-500">{u.email}{u.designation ? ` · ${u.designation}` : ""}</p>
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={u.role}
                        disabled={locked || pending}
                        title={locked ? why : undefined}
                        onChange={(e) => onRole(u, e.target.value)}
                        className="rounded border px-2 py-1 text-sm disabled:cursor-not-allowed disabled:bg-gray-100"
                      >
                        {ROLES.filter((r) => isSuper || r.value !== "SUPER_ADMIN" || u.role === "SUPER_ADMIN").map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-xs">{SIGN_IN_LABEL[u.signIn]}</td>
                    <td className="px-3 py-2">
                      <button
                        disabled={locked || pending}
                        title={locked ? why : undefined}
                        onClick={() => onActive(u)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50",
                          u.isActive ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                        )}
                      >
                        {u.isActive ? "On" : "Off"}
                      </button>
                    </td>
                  </tr>
                )
              })}
              {visible.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-8 text-center text-gray-400">No one matches.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">Pending invites ({invites.length})</h2>
        {invites.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-400">No invites waiting to be accepted.</p>
        ) : (
          <ul className="divide-y">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{i.name}</p>
                  <p className="text-xs text-gray-500">{i.email} · expires {new Date(i.expiresAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</p>
                </div>
                {i.employeeId && (
                  <button disabled={pending} onClick={() => run(() => createInvite(orgSlug, i.employeeId!))} className="text-xs text-brand underline disabled:opacity-50">
                    Send a new link
                  </button>
                )}
                <button
                  disabled={pending}
                  onClick={() => confirm(`Cancel the invite for ${i.email}?`) && run(() => cancelInvite(orgSlug, i.id))}
                  className="text-xs text-red-600 underline disabled:opacity-50"
                >
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-white">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">What each role can do</h2>
        <dl className="divide-y text-sm">
          {ROLE_SUMMARY.map((r) => (
            <div key={r.role} className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2">
              <dt className="font-medium">{r.role}</dt>
              <dd className="text-gray-600">{r.can}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
