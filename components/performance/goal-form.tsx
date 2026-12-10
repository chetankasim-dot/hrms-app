"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { createGoal, updateGoal } from "@/server/actions/goals"

export type GoalFormValues = {
  title: string
  description: string
  target: string
  unit: string
  dueDate: string
}

const BLANK: GoalFormValues = { title: "", description: "", target: "", unit: "", dueDate: "" }
const inputCls = "w-full rounded-lg border bg-white px-3 py-2 text-sm"

export function GoalForm({
  orgSlug,
  goalId,
  initial,
}: {
  orgSlug: string
  goalId?: string
  initial?: GoalFormValues
}) {
  const router = useRouter()
  const [form, setForm] = useState<GoalFormValues>(initial ?? BLANK)
  const [message, setMessage] = useState("")
  const [done, setDone] = useState("")
  const [pending, start] = useTransition()
  const editing = !!goalId

  const set = (k: keyof GoalFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    setDone("")
    const t = form.target.trim()
    const target = t === "" ? null : Number(t)
    if (target !== null && !Number.isFinite(target)) {
      setMessage("The target must be a number")
      return
    }
    const input = {
      title: form.title,
      description: form.description,
      targetValue: target,
      unit: form.unit,
      dueDate: form.dueDate,
    }
    start(async () => {
      const res = goalId ? await updateGoal(orgSlug, goalId, input) : await createGoal(orgSlug, input)
      if (!res.ok) {
        setMessage(res.message ?? "Something went wrong")
        return
      }
      setDone(editing ? "Goal saved" : "Goal added")
      if (!editing) setForm(BLANK)
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Title *</span>
        <input className={inputCls} value={form.title} onChange={set("title")} maxLength={120} required />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Description</span>
        <textarea className={inputCls} rows={3} maxLength={2000} value={form.description} onChange={set("description")} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block text-gray-600">Target</span>
          <input className={inputCls} inputMode="decimal" value={form.target} onChange={set("target")} placeholder="For example 10" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-600">Unit</span>
          <input className={inputCls} maxLength={30} value={form.unit} onChange={set("unit")} placeholder="For example bots" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-gray-600">Due date</span>
          <input type="date" className={inputCls} value={form.dueDate} onChange={set("dueDate")} />
        </label>
      </div>
      {message && <div className="text-sm text-red-600">{message}</div>}
      {done && <div className="text-sm text-green-700">{done}</div>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-teal-600 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : editing ? "Save changes" : "Add goal"}
      </button>
    </form>
  )
}