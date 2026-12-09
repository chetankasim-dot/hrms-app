import Link from "next/link"
import { ArrowRight, Sparkles, Users, CalendarOff, Check, ArrowUp, Bot } from "lucide-react"
import { BrandMark } from "@/components/auth/auth-shell"

const FEATURES = [
  { icon: Sparkles, title: "AI HR assistant", text: "Ask questions in plain English and get answers from your live data." },
  { icon: Users, title: "People & org chart", text: "Every employee, department and manager in one place." },
  { icon: CalendarOff, title: "Leave & attendance", text: "Balances, approvals and a clear view of who is out today." },
]

const SAMPLE_OUT = [
  { initials: "RK", name: "Rahul Kumar", note: "Annual leave · back 4 Dec" },
  { initials: "SN", name: "Sara Nair", note: "Sick leave · back tomorrow" },
  { initials: "AR", name: "Arjun Rao", note: "Business travel · back 2 Dec" },
]

/** Illustration of the assistant in use. Sample content, not real data. */
function AssistantCard() {
  return (
    <div aria-hidden className="relative">
      <div className="rounded-2xl bg-white border border-line shadow-[0_24px_60px_rgba(10,39,53,0.12)]">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-line">
          <span className="h-9 w-9 rounded-lg bg-brand-tint text-brand flex items-center justify-center">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-[15px] font-semibold">HR assistant</p>
            <p className="text-xs text-muted">Answers from your company data</p>
          </div>
        </div>

        <div className="px-5 py-5 space-y-4">
          <div className="flex justify-end">
            <p className="rounded-2xl rounded-tr-sm bg-brand text-white text-sm px-4 py-2.5">
              Who is on leave today?
            </p>
          </div>

          <div className="flex gap-3">
            <span className="h-8 w-8 rounded-lg bg-brand-tint text-brand flex items-center justify-center flex-shrink-0">
              <Bot className="h-4 w-4" />
            </span>
            <div className="flex-1 rounded-2xl rounded-tl-sm border border-line px-4 py-3">
              <p className="text-sm">3 people are out today:</p>
              <ul className="mt-3 space-y-2.5">
                {SAMPLE_OUT.map((p) => (
                  <li key={p.name} className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-full bg-page text-[11px] font-bold flex items-center justify-center">
                      {p.initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{p.name}</span>
                      <span className="block text-xs text-muted">{p.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <div className="flex items-center gap-2 rounded-xl border border-gray-300 pl-4 pr-1.5 py-1.5">
            <span className="flex-1 text-sm text-gray-400">Ask a follow-up…</span>
            <span className="h-9 w-9 rounded-lg bg-brand text-white flex items-center justify-center">
              <ArrowUp className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="hidden sm:flex absolute -left-8 -bottom-6 items-center gap-3 rounded-xl bg-white border border-line shadow-[0_12px_30px_rgba(10,39,53,0.12)] px-4 py-3">
        <span className="h-9 w-9 rounded-lg bg-ink text-white flex items-center justify-center">
          <Check className="h-4 w-4" />
        </span>
        <span>
          <span className="block text-sm font-semibold">Leave approved</span>
          <span className="block text-xs text-muted">Rahul Kumar · 3 days</span>
        </span>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <BrandMark />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/login" className="h-10 px-3 sm:px-4 inline-flex items-center whitespace-nowrap rounded-lg text-sm font-semibold text-ink hover:bg-page">
              Sign in
            </Link>
            <Link href="/signup" className="h-10 px-3 sm:px-4 inline-flex items-center whitespace-nowrap rounded-lg bg-brand text-sm font-semibold text-white hover:bg-brand-dark">
              <span className="sm:hidden">Free trial</span>
              <span className="hidden sm:inline">Start free trial</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-gradient-to-br from-brand-tint via-white to-white">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 sm:py-16 lg:py-24 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center lg:min-h-[calc(100vh-4rem)]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white border border-line px-3.5 py-1.5 text-sm font-medium text-muted">
                <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                AI-powered HR for growing companies
              </span>
              <h1 className="mt-6 text-[34px] sm:text-5xl lg:text-[56px] font-bold leading-[1.12] tracking-tight">
                Your entire HR workflow, <span className="text-brand">handled by AI.</span>
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-muted max-w-lg">
                People, leave, attendance and performance in one simple workspace —
                just ask, and get answers in seconds.
              </p>
              <div className="mt-8 grid grid-cols-1 sm:flex sm:flex-wrap gap-3">
                <Link href="/signup" className="h-12 px-6 inline-flex items-center justify-center gap-2 rounded-lg bg-brand text-base font-semibold text-white hover:bg-brand-dark">
                  Start free trial <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link href="/login" className="h-12 px-6 inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white text-base font-semibold text-ink hover:bg-page">
                  Sign in
                </Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {["14-day free trial", "No credit card required"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-brand" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="w-full max-w-md mx-auto lg:max-w-none lg:pl-6">
              <AssistantCard />
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-page">
          <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12 sm:py-16 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-white border border-line p-6">
                <span className="h-11 w-11 rounded-xl bg-brand-tint text-brand flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h2 className="mt-4 text-lg font-semibold">{title}</h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted">
          <p>© {new Date().getFullYear()} Valenta HRMS</p>
          <Link href="/login" className="hover:text-ink">Sign in</Link>
        </div>
      </footer>
    </div>
  )
}
