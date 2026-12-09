import { DashboardView } from "@/components/people/dashboard"
import { AddEmployees } from "@/components/people/add-employees"
import { getEmployeesDashboard } from "@/server/employees-dashboard"
import { requireActor } from "@/lib/access"
import { notFound } from "next/navigation"

const ADMIN_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]

export default async function EmployeesDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>
  searchParams: Promise<{ department?: string; location?: string; add?: string }>
}) {
  const { orgSlug } = await params
  const sp = await searchParams

  let actor
  let data
  try {
    actor = await requireActor(orgSlug)
    data = await getEmployeesDashboard(orgSlug, {
      department: sp.department,
      location: sp.location,
    })
  } catch {
    notFound()
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold text-ink leading-tight">People overview</h1>
          <p className="text-[15px] text-muted mt-1">Headcount, attendance and approvals at a glance.</p>
        </div>
        {ADMIN_ROLES.includes(actor.role) && (
          <AddEmployees
            orgSlug={orgSlug}
            departments={data.departments}
            locations={data.locations}
            initialOpen={sp.add === "1" ? "add" : null}
          />
        )}
      </div>
      <DashboardView data={data} orgSlug={orgSlug} />
    </div>
  )
}
