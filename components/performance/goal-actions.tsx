"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { addGoalComment, addGoalProgress } from "@/server/actions/goals"

const inputCls = "w-full rounded-lg border bg-white px-3 py-2 text-sm"
const btnCls =
  "rounded-lg border border-teal-600 bg-teal-50 px-4 py-2 text-sm font-medium text-teal-800 disabled:opacity-50"

// The owner posts a new value and a short note.
export function ProgressForm({
  orgSlug,
  goalId,
  current,
  unit,
}: {
  orgSlug: string
  goalId: string
  current: number
  unit: string | null
}) {
  const router = useRouter()
  const [value, setValue] = useState(String(current))
  const [note, setNote] = useState("")
  const [message, setMessage] = useState("")
  const [done, setDone] = useState("")
  const [pending, start] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    setDone("")
    const n = Number(value)
    if (value.trim() === "" || !Number.isFinite(n)) {
      setMessage("Enter the new value as a number")
      return
    }
    start(async () => {
      const res = await addGoalProgress(orgSlug, goalId, { value: n, note })
      if (!res.ok) {
        setMessage(res.message ?? "Something went wrong")
        return
      }
      setDone("Progress saved")
      setNote("")
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block text-gray-600">New value{unit ? ` (${unit})` : ""}</span>
          <input className={inputCls} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block text-gray-600">Note</span>
          <input className={inputCls} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed?" />
        </label>
      </div>
      {message && <div className="text-sm text-red-600">{message}</div>}
      {done && <div className="text-sm text-green-700">{done}</div>}
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Saving..." : "Post progress"}
      </button>
    </form>
  )
}

// A manager or HR adds a comment, with no change to the progress.
export function CommentForm({ orgSlug, goalId }: { orgSlug: string; goalId: string }) {
  const router = useRouter()
  const [note, setNote] = useState("")
  const [message, setMessage] = useState("")
  const [pending, start] = useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setMessage("")
    start(async () => {
      const res = await addGoalComment(orgSlug, goalId, note)
      if (!res.ok) {
        setMessage(res.message ?? "Something went wrong")
        return
      }
      setNote("")
      router.refresh()
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm">
        <span className="mb-1 block text-gray-600">Comment</span>
        <textarea className={inputCls} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {message && <div className="text-sm text-red-600">{message}</div>}
      <button type="submit" disabled={pending} className={btnCls}>
        {pending ? "Sending..." : "Add comment"}
      </button>
    </form>
  )
}