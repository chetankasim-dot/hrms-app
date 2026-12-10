import { cn } from "@/lib/utils"

/** One grey placeholder block with a soft shimmer (see .skeleton in globals.css). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-md", className)} />
}

/** Wraps a loading screen: tells screen readers the page is loading. */
export function LoadingScreen({ label = "Loading page", children }: { label?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="w-full">
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  )
}

/** White card frame like the real cards, with an optional header row. */
export function SkeletonCard({
  header = true,
  className,
  children,
}: {
  header?: boolean
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn("bg-white border border-line rounded-2xl", className)}>
      {header && (
        <div className="flex items-center gap-3 px-5 py-4 border-b border-line">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      )}
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}

/** Page title line plus optional action buttons on the right. */
export function SkeletonPageHeader({ actions = 2 }: { actions?: number }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div className="space-y-2.5">
        <Skeleton className="h-7 w-56 sm:w-72" />
        <Skeleton className="h-4 w-40 sm:w-52" />
      </div>
      {actions > 0 && (
        <div className="grid grid-cols-2 sm:flex gap-2">
          {Array.from({ length: actions }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full sm:w-32 rounded-lg" />
          ))}
        </div>
      )}
    </div>
  )
}

/** Row of number cards: 2 per row on phones and tablets, 4 on large screens. */
export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-line rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
          <Skeleton className="mt-3 h-7 w-16" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
      ))}
    </div>
  )
}

// Slightly different widths per row so the list looks natural, not stamped
const NAME_W = ["w-40", "w-32", "w-48", "w-36", "w-44", "w-28"]
const META_W = ["w-56", "w-44", "w-52", "w-40", "w-60", "w-48"]

/** List rows: avatar, two text lines and a small badge. */
export function SkeletonRows({ rows = 5, badge = true }: { rows?: number; badge?: boolean }) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="h-9 w-9 rounded-full flex-shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <Skeleton className={cn("h-3.5 max-w-full", NAME_W[i % NAME_W.length])} />
            <Skeleton className={cn("h-3 max-w-full", META_W[i % META_W.length])} />
          </div>
          {badge && <Skeleton className="h-6 w-16 rounded-full flex-shrink-0" />}
        </li>
      ))}
    </ul>
  )
}

/** A table: header bar plus rows of cells. Scrolls sideways on small screens like real tables. */
export function SkeletonTable({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white border border-line rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line">
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg hidden sm:block" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="flex gap-6 px-5 py-3 bg-page">
            {Array.from({ length: cols }).map((_, c) => (
              <Skeleton key={c} className="h-3 flex-1" />
            ))}
          </div>
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="flex items-center gap-6 px-5 py-4 border-t border-line">
              <div className="flex flex-1 items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
                <Skeleton className={cn("h-3.5", NAME_W[r % NAME_W.length])} />
              </div>
              {Array.from({ length: cols - 1 }).map((_, c) => (
                <Skeleton key={c} className="h-3.5 flex-1" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
