"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"

type Suggestion = { id: string; name: string; designation: string }

type Props = {
  orgSlug: string
  defaultValue: string
  view?: string
  department?: string
  location?: string
}

export function DirectorySearch({ orgSlug, defaultValue, view, department, location }: Props) {
  const router = useRouter()
  const [value, setValue] = useState(defaultValue)
  const [items, setItems] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)

  const text = value.trim()
  const shown = text.length >= 2 ? items : []

  // Ask for suggestions 250 ms after the person stops typing
  useEffect(() => {
    if (text.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/people-suggest?q=${encodeURIComponent(text)}`, { signal: ctrl.signal })
        if (!res.ok) return
        const data = (await res.json()) as { people?: Suggestion[] }
        setItems(Array.isArray(data.people) ? data.people : [])
        setActive(-1)
      } catch {
        // a cancelled or failed request just means there are no suggestions
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [text])

  // Close the list when the person clicks somewhere else
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  function pick(s: Suggestion) {
    setOpen(false)
    router.push(`/${orgSlug}/people/${s.id}`)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false)
      return
    }
    if (!open || shown.length === 0) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((a) => (a + 1) % shown.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => (a <= 0 ? shown.length - 1 : a - 1))
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault()
      pick(shown[active])
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <form className="flex gap-2">
        <input
          name="q"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          placeholder="Search by name, role, code or department"
          role="combobox"
          aria-expanded={open && shown.length > 0}
          aria-controls="people-suggestions"
          className="w-full rounded-xl border-2 border-brand bg-white px-4 py-2.5 text-sm"
        />
        {view && <input type="hidden" name="view" value={view} />}
        {department && <input type="hidden" name="department" value={department} />}
        {location && <input type="hidden" name="location" value={location} />}
      </form>

      {open && shown.length > 0 && (
        <ul
          id="people-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border border-line bg-white shadow-lg"
        >
          {shown.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm ${
                  i === active ? "bg-brand-tint" : "hover:bg-gray-50"
                }`}
              >
                <span className="truncate font-medium">{s.name}</span>
                <span className="truncate text-xs text-gray-500">{s.designation}</span>
              </button>
            </li>
          ))}
          <li role="presentation" className="border-t bg-gray-50 px-4 py-1.5 text-xs text-gray-500">
            Press Enter to search the whole list
          </li>
        </ul>
      )}
    </div>
  )
}
