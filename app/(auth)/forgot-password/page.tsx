"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, Mail, Info, UserRoundCog, KeyRound, LogIn } from "lucide-react"
import { AuthShell, primaryButtonClass } from "@/components/auth/auth-shell"
import { IconField } from "@/components/auth/fields"

/*
  UI only for now.
  Reset emails cannot be sent yet: the app has no email service and no reset-token table.
  Until that exists, this page says so plainly and points the person to their HR admin,
  instead of pretending an email was sent.
*/

const STEPS = [
  { icon: UserRoundCog, title: "Ask your HR admin", text: "Tell them the work email you sign in with." },
  { icon: KeyRound, title: "They reset your access", text: "HR sends you a one-time link to set a new password." },
  { icon: LogIn, title: "Sign in again", text: "Use your work email and the new password." },
]

function ForgotPasswordForm() {
  const sp = useSearchParams()
  const [email, setEmail] = useState(sp.get("email") ?? "")
  const [submitted, setSubmitted] = useState(false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
  }

  return (
    <>
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 mb-6 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to sign in
      </Link>

      <div className="mb-8">
        <h2 className="text-[30px] font-bold tracking-tight text-ink">Reset your password</h2>
        <p className="text-[15px] text-muted mt-2">
          Enter the work email you use to sign in.
        </p>
      </div>

      {!submitted ? (
        <form onSubmit={submit} className="space-y-5">
          <IconField
            id="email"
            label="Work email"
            icon={Mail}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@company.com"
          />
          <button type="submit" className={`${primaryButtonClass} !mt-7`}>
            Continue
          </button>
          <p className="text-center text-sm text-muted pt-1">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-brand hover:text-brand-dark">
              Sign in
            </Link>
          </p>
        </form>
      ) : (
        <div className="space-y-6">
          <div role="status" className="flex items-start gap-3 rounded-xl bg-brand-tint px-4 py-3.5 text-sm text-ink">
            <Info className="h-5 w-5 text-brand flex-shrink-0 mt-px" aria-hidden />
            <p>
              Reset by email is coming soon. For now, your HR admin can reset the password for{" "}
              <span className="font-semibold break-all">{email}</span>.
            </p>
          </div>

          <ol className="space-y-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="relative h-10 w-10 rounded-lg bg-page text-brand flex items-center justify-center flex-shrink-0">
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-brand text-white text-[11px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-ink">{title}</span>
                  <span className="block text-sm text-muted mt-0.5">{text}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Link href="/login" className={`${primaryButtonClass} inline-flex items-center justify-center`}>
              Back to sign in
            </Link>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="h-12 rounded-lg border border-gray-300 bg-white text-base font-semibold text-ink hover:bg-page"
            >
              Use another email
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  )
}
