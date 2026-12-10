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
  if (pct === null) return <span className="text-xs text-muted">No target</span>
  return (
    <div className="flex items-center gap-2">
      <div
        className="h-2 w-32 overflow-hidden rounded-full bg-page"
        role="progressbar"
        aria-label="Goal progress"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-muted">{pct}%</span>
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
    return <div className="rounded-2xl border border-line bg-white p-6 text-sm text-muted">{empty}</div>
  }
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
      {goals.map((g) => {
        const due = formatGoalDate(g.dueDate)
        return (
          <li key={g.id}>
            <Link href={`/${orgSlug}/performance/goals/${g.id}`} className="block px-5 py-4 hover:bg-page">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-ink">{g.title}</p>
                <ProgressBar current={g.currentValue} target={g.targetValue} />
              </div>
              <p className="mt-1 text-xs text-muted">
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