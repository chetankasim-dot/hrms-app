import Link from "next/link"
import { requirePageRole } from "@/lib/access"
import { GOAL_HR_ROLES } from "@/lib/goals"
import { getMyGoals, getTeamGoals } from "@/server/goals"
import { GoalForm } from "@/components/performance/goal-form"
import { GoalList } from "@/components/performance/goal-list"

export const metadata = { title: "Performance" }

export default async function PerformancePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { orgSlug } = await params
  const sp = await searchParams
  const actor = await requirePageRole(orgSlug, ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER", "MANAGER", "EMPLOYEE"])
  const tab = sp.tab === "reviews" ? "reviews" : "goals"

  const tabCls = (active: boolean) =>
    `pb-2 text-sm ${active ? "border-b-2 border-brand font-semibold text-brand" : "font-medium text-muted hover:text-ink"}`

  const goalsData =
    tab === "goals" ? await Promise.all([getMyGoals(actor), getTeamGoals(actor)]) : null

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-ink">Performance</h1>

      <div className="flex gap-6 border-b border-line">
        <Link href={`/${orgSlug}/performance`} className={tabCls(tab === "goals")}>
          Goals
        </Link>
        <Link href={`/${orgSlug}/performance?tab=reviews`} className={tabCls(tab === "reviews")}>
          Reviews and appraisals
        </Link>
      </div>

      {tab === "reviews" && (
        <div className="rounded-2xl border border-line bg-white p-12 text-center">
          <p className="text-muted">Reviews and appraisals are being built. Check back soon.</p>
        </div>
      )}

      {goalsData && (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-ink">My goals</h2>
            <GoalList
              goals={goalsData[0]}
              orgSlug={orgSlug}
              empty="You have no goals yet. Add your first one below."
            />
            {actor.employeeId && (
              <details className="rounded-2xl border border-line bg-white p-5">
                <summary className="cursor-pointer text-sm font-semibold text-brand">+ Add a goal</summary>
                <div className="mt-4">
                  <GoalForm orgSlug={orgSlug} />
                </div>
              </details>
            )}
          </section>

          {goalsData[1].show && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                {GOAL_HR_ROLES.includes(actor.role) ? "Goals across the workspace" : "My team's goals"}
              </h2>
              <GoalList
                goals={goalsData[1].goals}
                orgSlug={orgSlug}
                showOwner
                empty="Nobody else has added a goal yet."
              />
              {goalsData[1].capped && (
                <p className="text-xs text-muted">Showing the 200 most recent goals.</p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}