import Link from "next/link"
import { ShieldCheck, Users, Sparkles, ArrowLeft } from "lucide-react"

const POINTS = [
  { icon: Sparkles, title: "AI HR assistant", text: "Answers from your live company data" },
  { icon: Users, title: "Role-based access", text: "Admin, HR, manager and employee views" },
  { icon: ShieldCheck, title: "Separate workspace", text: "Each company's data is kept apart" },
]

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
      <span className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-brand text-white flex items-center justify-center font-bold text-base sm:text-lg">
        V
      </span>
      <span className={`whitespace-nowrap font-semibold text-base sm:text-lg ${light ? "text-white" : "text-ink"}`}>
        Valenta HRMS
      </span>
    </Link>
  )
}

/** Two-column frame for the sign-in and sign-up pages: brand panel left, form right. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-white">
      <section className="relative hidden lg:flex lg:w-[44%] xl:w-[40%] bg-ink text-white px-12 xl:px-14 py-12 flex-col justify-between overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 -bottom-48 h-[24rem] w-[24rem] rounded-full bg-brand/20 blur-3xl"
        />

        <div className="relative">
          <BrandMark light />
        </div>

        <div className="relative max-w-md">
          <h1 className="text-[40px] font-bold leading-[1.15] tracking-tight">
            Your whole workforce,
            <br />
            <span className="text-brand-light">in one place.</span>
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-white/75">
            People, leave, attendance and performance for every team.
          </p>

          <ul className="mt-10 space-y-5">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="h-10 w-10 rounded-lg bg-white/10 text-brand-light flex items-center justify-center flex-shrink-0">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-white/70 mt-0.5">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/50">© {new Date().getFullYear()} Valenta HRMS</p>
      </section>

      <section className="flex-1 flex flex-col bg-page lg:bg-white">
        <div className="flex items-center justify-between px-6 sm:px-10 h-20">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to home
          </Link>
        </div>
        <div className="flex-1 flex items-center justify-center px-6 pb-16">
          <div className="w-full max-w-[420px] bg-white rounded-2xl border border-line p-8 shadow-[0_12px_40px_rgba(10,39,53,0.06)] lg:border-0 lg:shadow-none lg:p-0">
            {children}
          </div>
        </div>
      </section>
    </div>
  )
}

/** Shared input styling so every auth field looks the same. Leaves room for a leading icon. */
export const inputClass =
  "h-12 w-full px-3.5 rounded-lg border border-gray-300 bg-white text-[15px] text-ink placeholder:text-gray-400 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"

export const labelClass = "block mb-1.5 text-sm font-semibold text-ink"

export const primaryButtonClass =
  "w-full h-12 rounded-lg bg-brand text-white text-base font-semibold hover:bg-brand-dark transition-colors disabled:opacity-60"
