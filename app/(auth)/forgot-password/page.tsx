import Link from "next/link"
import { ArrowLeft, Info } from "lucide-react"
import { AuthShell, primaryButtonClass } from "@/components/auth/auth-shell"

/*
  Password reset is not available yet: there is no email service or reset-token flow,
  and HR cannot send a new link to someone who already has a password.
  So this page says that plainly and does not promise a reset link.
  A real reset flow (email + reset token) is planned with the security work.
*/
export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 mb-6 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to sign in
      </Link>

      <div className="mb-6">
        <h2 className="text-[30px] font-bold tracking-tight text-ink">Forgot your password?</h2>
      </div>

      <div role="note" className="flex items-start gap-3 rounded-xl bg-brand-tint px-4 py-4 text-[15px] text-ink">
        <Info className="h-5 w-5 text-brand flex-shrink-0 mt-0.5" aria-hidden />
        <p>
          Password reset isn&apos;t available yet. Please contact your HR admin for help signing in.
        </p>
      </div>

      <Link href="/login" className={`${primaryButtonClass} mt-8 inline-flex items-center justify-center`}>
        Back to sign in
      </Link>
    </AuthShell>
  )
}
