"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { updateEmployee, updateMyDetails } from "@/server/actions/employee-edit"

export type Option = { id: string; label: string }

export type EditValues = {
  firstName: string
  lastName: string
  employeeCode: string
  designation: string
  grade: string
  employmentType: string
  gender: string
  departmentId: string
  locationId: string
  managerId: string
  joinDate: string
  dateOfBirth: string
  phone: string
  personalEmail: string
  maritalStatus: string
  employeeRole: string
  companyName: string
  workMode: string
  workLocation: string
  shiftTimings: string
  serviceLine: string
  serviceRegion: string
  aboutMe: string
}

const TYPES = [
  ["FULL_TIME", "Full time"],
  ["PART_TIME", "Part time"],
  ["CONTRACT", "Contract"],
  ["INTERN", "Intern"],
  ["CONSULTANT", "Consultant"],
]

const inputCls = "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-ink"
const primaryBtn = "h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50"
const cancelBtn =
  "inline-flex h-10 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-ink"

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      {children}
    </label>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white">
      <h2 className="border-b border-line px-5 py-4 text-base font-semibold text-ink">{title}</h2>
      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}

type ChangeEvt = React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>

// HR roles: the full record.
export function EditEmployeeForm({
  orgSlug,
  employeeId,
  initial,
  departments,
  locations,
  managers,
}: {
  orgSlug: string
  employeeId: string
  initial: EditValues
  departments: Option[]
  locations: Option[]
  managers: Option[]
}) {
  const router = useRouter()
  const [form, setForm] = useState<EditValues>(initial)
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()
  const back = `/${orgSlug}/people/${employeeId}`

  const set = (k: keyof EditValues) => (e: ChangeEvt) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    start(async () => {
      const res = await updateEmployee(orgSlug, employeeId, form)
      if (!res.ok) {
        setMessage(res.message ?? "Something went wrong")
        return
      }
      router.push(back)
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Basics">
        <Field label="First name *">
          <input className={inputCls} value={form.firstName} onChange={set("firstName")} maxLength={80} required />
        </Field>
        <Field label="Last name *">
          <input className={inputCls} value={form.lastName} onChange={set("lastName")} maxLength={80} required />
        </Field>
        <Field label="Employee ID *">
          <input className={inputCls} value={form.employeeCode} onChange={set("employeeCode")} maxLength={40} required />
        </Field>
        <Field label="Designation">
          <input className={inputCls} value={form.designation} onChange={set("designation")} maxLength={120} />
        </Field>
        <Field label="Level">
          <input className={inputCls} value={form.grade} onChange={set("grade")} maxLength={40} />
        </Field>
        <Field label="Employment type *">
          <select className={inputCls} value={form.employmentType} onChange={set("employmentType")}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      </Section>

      <Section title="Place in the company">
        <Field label="Department">
          <select className={inputCls} value={form.departmentId} onChange={set("departmentId")}>
            <option value="">No department</option>
            {departments.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Location">
          <select className={inputCls} value={form.locationId} onChange={set("locationId")}>
            <option value="">No location</option>
            {locations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Reports to">
          <select className={inputCls} value={form.managerId} onChange={set("managerId")}>
            <option value="">No manager</option>
            {managers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Join date">
          <input type="date" className={inputCls} value={form.joinDate} onChange={set("joinDate")} />
        </Field>
      </Section>

      <Section title="Personal">
        <Field label="Date of birth">
          <input type="date" className={inputCls} value={form.dateOfBirth} onChange={set("dateOfBirth")} />
        </Field>
        <Field label="Gender">
          <input className={inputCls} list="gender-list" value={form.gender} onChange={set("gender")} maxLength={20} />
          <datalist id="gender-list">
            <option value="Male" />
            <option value="Female" />
            <option value="Other" />
          </datalist>
        </Field>
        <Field label="Phone">
          <input type="tel" className={inputCls} value={form.phone} onChange={set("phone")} maxLength={40} />
        </Field>
        <Field label="Personal email">
          <input type="email" className={inputCls} value={form.personalEmail} onChange={set("personalEmail")} maxLength={254} />
        </Field>
        <Field label="Marital status">
          <input className={inputCls} value={form.maritalStatus} onChange={set("maritalStatus")} maxLength={40} />
        </Field>
      </Section>

      <Section title="Work">
        <Field label="Employee role">
          <input className={inputCls} value={form.employeeRole} onChange={set("employeeRole")} maxLength={80} />
        </Field>
        <Field label="Company name">
          <input className={inputCls} value={form.companyName} onChange={set("companyName")} maxLength={120} />
        </Field>
        <Field label="Work mode">
          <input className={inputCls} value={form.workMode} onChange={set("workMode")} maxLength={40} />
        </Field>
        <Field label="Work location">
          <input className={inputCls} value={form.workLocation} onChange={set("workLocation")} maxLength={120} />
        </Field>
        <Field label="Shift timings">
          <input className={inputCls} value={form.shiftTimings} onChange={set("shiftTimings")} maxLength={60} />
        </Field>
        <Field label="Service line">
          <input className={inputCls} value={form.serviceLine} onChange={set("serviceLine")} maxLength={120} />
        </Field>
        <Field label="Service region">
          <input className={inputCls} value={form.serviceRegion} onChange={set("serviceRegion")} maxLength={120} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="About me">
            <textarea className={inputCls} rows={4} maxLength={2000} value={form.aboutMe} onChange={set("aboutMe")} />
          </Field>
        </div>
      </Section>

      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryBtn}>
          {pending ? "Saving..." : "Save changes"}
        </button>
        <Link href={back} className={cancelBtn}>
          Cancel
        </Link>
      </div>
    </form>
  )
}

// A person editing their own details: only phone, personal email and about me.
export function MyDetailsForm({
  orgSlug,
  employeeId,
  initial,
}: {
  orgSlug: string
  employeeId: string
  initial: { phone: string; personalEmail: string; aboutMe: string }
}) {
  const router = useRouter()
  const [form, setForm] = useState(initial)
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()
  const back = `/${orgSlug}/people/${employeeId}`

  const set = (k: keyof typeof initial) => (e: ChangeEvt) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    start(async () => {
      const res = await updateMyDetails(orgSlug, form)
      if (!res.ok) {
        setMessage(res.message ?? "Something went wrong")
        return
      }
      router.push(back)
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="My details">
        <Field label="Phone">
          <input type="tel" className={inputCls} value={form.phone} onChange={set("phone")} maxLength={40} />
        </Field>
        <Field label="Personal email">
          <input type="email" className={inputCls} value={form.personalEmail} onChange={set("personalEmail")} maxLength={254} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="About me">
            <textarea className={inputCls} rows={4} maxLength={2000} value={form.aboutMe} onChange={set("aboutMe")} />
          </Field>
        </div>
      </Section>

      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={primaryBtn}>
          {pending ? "Saving..." : "Save"}
        </button>
        <Link href={back} className={cancelBtn}>
          Cancel
        </Link>
      </div>
    </form>
  )
}