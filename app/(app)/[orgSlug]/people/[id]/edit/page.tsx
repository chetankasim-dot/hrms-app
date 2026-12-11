import Link from "next/link"
import { notFound } from "next/navigation"
import { requireActor } from "@/lib/access"
import { unscopedPrisma } from "@/lib/prisma"
import { EditEmployeeForm, MyDetailsForm, type EditValues } from "@/components/people/edit-employee-form"

export const metadata = { title: "Edit details" }

const HR_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "HR_MANAGER"]
const ACTIVE = ["ACTIVE", "ON_LEAVE", "NOTICE_PERIOD"] as const
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "")

export default async function EditEmployeePage({
  params,
}: {
  params: Promise<{ orgSlug: string; id: string }>
}) {
  const { orgSlug, id } = await params

  let actor
  try {
    actor = await requireActor(orgSlug)
  } catch {
    notFound()
  }

  const emp = await unscopedPrisma.employee.findFirst({ where: { id, orgId: actor.orgId } })
  if (!emp) notFound()

  const isHr = HR_ROLES.includes(actor.role)
  const isSelf = !!actor.employeeId && actor.employeeId === emp.id
  // Everyone else gets "not found", the same as for an employee who does not exist
  if (!isHr && !isSelf) notFound()

  const name = `${emp.firstName} ${emp.lastName}`

  const header = (
    <div className="space-y-1">
      <Link href={`/${orgSlug}/people/${emp.id}`} className="text-sm font-medium text-muted hover:text-ink">
        &larr; Back to profile
      </Link>
      <h1 className="text-2xl font-bold text-ink">{isHr ? `Edit ${name}` : "Edit my details"}</h1>
      {isHr && (
        <p className="text-sm text-muted">
          Work email, role and status are not changed here. Every change is written to the audit log.
        </p>
      )}
    </div>
  )

  if (!isHr) {
    return (
      <div className="max-w-3xl space-y-5">
        {header}
        <MyDetailsForm
          orgSlug={orgSlug}
          employeeId={emp.id}
          initial={{ phone: emp.phone ?? "", personalEmail: emp.personalEmail ?? "", aboutMe: emp.aboutMe ?? "" }}
        />
      </div>
    )
  }

  const [departments, locations, people] = await Promise.all([
    unscopedPrisma.department.findMany({ where: { orgId: actor.orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    unscopedPrisma.location.findMany({ where: { orgId: actor.orgId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    unscopedPrisma.employee.findMany({
      where: { orgId: actor.orgId, id: { not: emp.id }, status: { in: [...ACTIVE] } },
      select: { id: true, firstName: true, lastName: true, employeeCode: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 1000,
    }),
  ])

  const initial: EditValues = {
    firstName: emp.firstName,
    lastName: emp.lastName,
    employeeCode: emp.employeeCode,
    designation: emp.designation ?? "",
    grade: emp.grade ?? "",
    employmentType: emp.employmentType,
    gender: emp.gender ?? "",
    departmentId: emp.departmentId ?? "",
    locationId: emp.locationId ?? "",
    managerId: emp.managerId ?? "",
    joinDate: day(emp.joinDate),
    dateOfBirth: day(emp.dateOfBirth),
    phone: emp.phone ?? "",
    personalEmail: emp.personalEmail ?? "",
    maritalStatus: emp.maritalStatus ?? "",
    employeeRole: emp.employeeRole ?? "",
    companyName: emp.companyName ?? "",
    workMode: emp.workMode ?? "",
    workLocation: emp.workLocation ?? "",
    shiftTimings: emp.shiftTimings ?? "",
    serviceLine: emp.serviceLine ?? "",
    serviceRegion: emp.serviceRegion ?? "",
    aboutMe: emp.aboutMe ?? "",
  }

  return (
    <div className="max-w-3xl space-y-5">
      {header}
      <EditEmployeeForm
        orgSlug={orgSlug}
        employeeId={emp.id}
        initial={initial}
        departments={departments.map((d) => ({ id: d.id, label: d.name }))}
        locations={locations.map((l) => ({ id: l.id, label: l.name }))}
        managers={people.map((p) => ({ id: p.id, label: `${p.firstName} ${p.lastName} (${p.employeeCode})` }))}
      />
    </div>
  )
}