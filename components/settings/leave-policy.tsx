"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  createLeaveType,
  updateLeaveType,
  setLeaveTypeActive,
  type LeaveTypeInput,
  type LeaveTypeResult,
} from "@/server/actions/leave-types"

export type LeaveTypeRow = {
  id: string
  name: string
  code: string
  description: string | null
  daysAllowed: number
  isPaid: boolean
  carryForward: boolean
  maxCarry: number | null
  color: string | null
  isActive: boolean
  pendingRequests: number
  balancesThisYear: number
}

type Props = { orgSlug: string; year: number; types: LeaveTypeRow[] }

type Form = {
  name: string
  code: string
  description: string
  daysAllowed: string
  isPaid: boolean
  carryForward: boolean
  maxCarry: string
  color: string
}

const EMPTY: Form = {
  name: "", code: "", description: "", daysAllowed: "12", isPaid: true, carryForward: false, maxCarry: "", color: "",
}

function toForm(t: LeaveTypeRow): Form {
  return {
    name: t.name,
    code: t.code,
    description: t.description ?? "",
    daysAllowed: String(t.daysAllowed),
    isPaid: t.isPaid,
    carryForward: t.carryForward,
    maxCarry: t.maxCarry == null ? "" : String(t.maxCarry),
    color: t.color ?? "",
  }
}

function toInput(f: Form): LeaveTypeInput {
  return {
    name: f.name,
    code: f.code,
    description: f.description,
    daysAllowed: Number(f.daysAllowed),
    isPaid: f.isPaid,
    carryForward: f.carryForward,
    maxCarry: f.carryForward && f.maxCarry.trim() !== "" ? Number(f.maxCarry) : null,
    color: f.color.trim() || null,
  }
}

const input = "mt-1 w-full rounded-md border border-gray-200 px-2 py-1.5 text-sm"

function TypeForm({
  initial,
  original,
  year,
  submitLabel,
  onSubmit,
  onCancel,
  pending,
}: {
  initial: Form
  original?: LeaveTypeRow
  year: number
  submitLabel: string
  onSubmit: (f: Form, applyToExisting: boolean) => void
  onCancel: () => void
  pending: boolean
}) {
  const [f, setF] = useState(initial)
  const [apply, setApply] = useState(false)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }))
  const allowanceChanged = !!original && Number(f.daysAllowed) !== original.daysAllowed && f.daysAllowed.trim() !== ""

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(f, allowanceChanged && apply) }}
      className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
    >
      <label className="text-xs text-gray-600">
        Name
        <input required maxLength={60} value={f.name} onChange={(e) => set("name", e.target.value)} className={input} />
      </label>
      <label className="text-xs text-gray-600">
        Code (short, unique)
        <input
          required
          maxLength={10}
          value={f.code}
          onChange={(e) => set("code", e.target.value.toUpperCase())}
          className={input}
          placeholder="CL"
        />
      </label>
      <label className="text-xs text-gray-600">
        Days per year
        <input
          required
          type="number"
          min={0}
          max={365}
          step={0.5}
          value={f.daysAllowed}
          onChange={(e) => set("daysAllowed", e.target.value)}
          className={input}
        />
      </label>
      <label className="text-xs text-gray-600">
        Colour (optional)
        <input value={f.color} onChange={(e) => set("color", e.target.value)} className={input} placeholder="#3A5A8C" />
      </label>
      <label className="sm:col-span-2 text-xs text-gray-600">
        Description (optional)
        <input maxLength={200} value={f.description} onChange={(e) => set("description", e.target.value)} className={input} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.isPaid} onChange={(e) => set("isPaid", e.target.checked)} /> Paid leave
      </label>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.carryForward} onChange={(e) => set("carryForward", e.target.checked)} />
          Unused days carry into next year
        </label>
        {f.carryForward && (
          <label className="block text-xs text-gray-600">
            Most days that can carry (empty = no limit)
            <input
              type="number"
              min={0}
              max={365}
              step={0.5}
              value={f.maxCarry}
              onChange={(e) => set("maxCarry", e.target.value)}
              className={input}
            />
          </label>
        )}
      </div>

      {allowanceChanged && original && (
        <div className="sm:col-span-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="font-medium">
            Days per year change from {original.daysAllowed} to {f.daysAllowed}.
          </p>
          <label className="mt-2 flex items-start gap-2">
            <input type="checkbox" checked={apply} onChange={(e) => setApply(e.target.checked)} className="mt-0.5" />
            <span>
              Also apply to the {original.balancesThisYear} balance{original.balancesThisYear === 1 ? "" : "s"} that
              already exist for {year} (and any booked ahead). Without this, only balances created from now on get the
              new figure. Nobody&apos;s balance is taken below what they have already used or requested.
            </span>
          </label>
        </div>
      )}

      <div className="sm:col-span-2 flex gap-2">
        <button type="submit" disabled={pending} className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Saving…" : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="px-3 py-1.5 text-sm text-gray-600">Cancel</button>
      </div>
    </form>
  )
}

export function LeavePolicy({ orgSlug, year, types }: Props) {
  const router = useRouter()
  const [editing, setEditing] = useState<string | "new" | null>(null)
  const [result, setResult] = useState<LeaveTypeResult | null>(null)
  const [pending, start] = useTransition()

  function run(fn: () => Promise<LeaveTypeResult>, closeOnOk = true) {
    start(async () => {
      const r = await fn()
      setResult(r)
      if (r.ok) {
        if (closeOnOk) setEditing(null)
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-4">
      {result && (
        <div
          role={result.ok ? "status" : "alert"}
          className={`rounded-lg border p-3 text-sm ${result.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}
        >
          <p>{result.message}</p>
          {result.ok && result.skipped && result.skipped.length > 0 && (
            <div className="mt-2">
              <p className="font-medium">Left unchanged, adjust by hand on their profile if needed:</p>
              <ul className="mt-1 list-disc pl-5">
                {result.skipped.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gray-500">
            <tr className="border-b">
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Days / year</th>
              <th className="px-4 py-2 font-medium hidden sm:table-cell">Paid</th>
              <th className="px-4 py-2 font-medium hidden sm:table-cell">Carry forward</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {types.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No leave types yet.</td></tr>
            )}
            {types.map((t) => (
              <tr key={t.id} className={`border-b last:border-0 align-top ${t.isActive ? "" : "text-gray-400"}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {t.color && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} aria-hidden />}
                    <span className="font-medium">{t.name}</span>
                    <span className="text-xs text-gray-400">{t.code}</span>
                    {!t.isActive && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500">Archived</span>}
                  </div>
                  {t.description && <p className="text-xs text-gray-500 mt-0.5">{t.description}</p>}
                  {t.pendingRequests > 0 && (
                    <p className="text-xs text-amber-700 mt-0.5">{t.pendingRequests} pending request{t.pendingRequests === 1 ? "" : "s"}</p>
                  )}
                  {editing === t.id && (
                    <div className="mt-3">
                      <TypeForm
                        initial={toForm(t)}
                        original={t}
                        year={year}
                        submitLabel="Save"
                        pending={pending}
                        onCancel={() => setEditing(null)}
                        onSubmit={(f, apply) => run(() => updateLeaveType(orgSlug, t.id, toInput(f), apply))}
                      />
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums">{t.daysAllowed}</td>
                <td className="px-4 py-3 hidden sm:table-cell">{t.isPaid ? "Paid" : "Unpaid"}</td>
                <td className="px-4 py-3 hidden sm:table-cell">
                  {t.carryForward ? (t.maxCarry == null ? "Yes, no limit" : `Up to ${t.maxCarry}`) : "No"}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {editing !== t.id && t.isActive && (
                    <button type="button" onClick={() => { setEditing(t.id); setResult(null) }} className="text-xs font-medium underline">
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      const msg = t.isActive
                        ? `Archive ${t.name}? People can no longer request it. Pending requests can still be approved, and balances stay visible.`
                        : `Restore ${t.name}? People can request it again.`
                      if (confirm(msg)) run(() => setLeaveTypeActive(orgSlug, t.id, !t.isActive), false)
                    }}
                    className="ml-3 text-xs text-gray-600 underline disabled:opacity-50"
                  >
                    {t.isActive ? "Archive" : "Restore"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing === "new" ? (
        <TypeForm
          initial={EMPTY}
          year={year}
          submitLabel="Add leave type"
          pending={pending}
          onCancel={() => setEditing(null)}
          onSubmit={(f) => run(() => createLeaveType(orgSlug, toInput(f)))}
        />
      ) : (
        <button
          type="button"
          onClick={() => { setEditing("new"); setResult(null) }}
          className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white"
        >
          Add leave type
        </button>
      )}
    </div>
  )
}
