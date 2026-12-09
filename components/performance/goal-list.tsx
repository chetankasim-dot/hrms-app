import Link from "next/link"
import { goalProgress } from "@/lib/goals"
import type { GoalRow } from "@/server/goals"

export function formatGoalDate(s: string | null) {
  if (!s) return null
  return new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

export function ProgressBar({ current, target }: { current: number; target: number | null }) {
  const pct = goalProgress(current, target)
  if (pct === null) return <span className="text-xs text-gray-500">No target</span>
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-600">{pct}%</span>
    </div>
  )
}

export function GoalList({
  goals,
  orgSlug,
  showOwner = false,
  empty,
}: {
  goals: GoalRow[]
  orgSlug: string
  showOwner?: boolean
  empty: string
}) {
  if (goals.length === 0) {
    return <div className="rounded-xl border bg-white p-6 text-sm text-gray-500">{empty}</div>
  }
  return (
    <ul className="divide-y rounded-xl border bg-white">
      {goals.map((g) => {
        const due = formatGoalDate(g.dueDate)
        return (
          <li key={g.id}>
            <Link href={`/${orgSlug}/performance/goals/${g.id}`} className="block px-4 py-3 hover:bg-gray-50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{g.title}</p>
                <ProgressBar current={g.currentValue} target={g.targetValue} />
              </div>
              <p className="mt-0.5 text-xs text-gray-500">
                {showOwner && g.ownerName ? `${g.ownerName} · ` : ""}
                {g.targetValue !== null
                  ? `${g.currentValue} of ${g.targetValue}${g.unit ? " " + g.unit : ""}`
                  : "No target set"}
                {due ? ` · due ${due}` : ""}
              </p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}