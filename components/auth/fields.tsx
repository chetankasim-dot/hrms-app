"use client"

import { useState } from "react"
import { Eye, EyeOff, type LucideIcon } from "lucide-react"
import { inputClass, labelClass } from "@/components/auth/auth-shell"

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string
  label: string
  icon: LucideIcon
  hint?: React.ReactNode
}

/** Labelled input with an icon on the left. */
// Fixed spacing so the icon never sits on top of the text, whatever the CSS build state.
const ICON_STYLE: React.CSSProperties = { position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", width: 18, height: 18 }
const INPUT_PAD_LEFT = 44

export function IconField({ id, label, icon: Icon, hint, className, style, ...input }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="relative">
        <Icon style={ICON_STYLE} className="pointer-events-none text-gray-400" aria-hidden />
        <input
          id={id}
          className={`${inputClass} ${className ?? ""}`}
          style={{ paddingLeft: INPUT_PAD_LEFT, ...style }}
          {...input}
        />
      </div>
      {hint}
    </div>
  )
}

/** Password input with a show / hide button. */
export function PasswordField({ id, label, icon: Icon, hint, className, style, ...input }: FieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <div className="relative">
        <Icon style={ICON_STYLE} className="pointer-events-none text-gray-400" aria-hidden />
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${inputClass} ${className ?? ""}`}
          style={{ paddingLeft: INPUT_PAD_LEFT, paddingRight: 48, ...style }}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-md flex items-center justify-center text-gray-500 hover:text-ink hover:bg-page"
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {hint}
    </div>
  )
}
