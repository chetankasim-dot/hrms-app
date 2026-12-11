import {
  LoadingScreen, Skeleton, SkeletonCard, SkeletonPageHeader, SkeletonRows, SkeletonStats,
} from "@/components/ui/skeleton"

/**
 * Loading screen for the People section (overview, directory, org chart, approvals, reports).
 * Shown below the real tabs, which people/layout.tsx keeps on screen.
 */
export default function PeopleLoading() {
  return (
    <LoadingScreen label="Loading people">
      <div className="space-y-5 sm:space-y-6">
        {/* The real People tabs stay visible above this (they come from people/layout.tsx) */}
        <SkeletonPageHeader actions={2} />

        {/* Filters */}
        <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2">
          <Skeleton className="h-10 w-full sm:w-44 rounded-lg" />
          <Skeleton className="h-10 w-full sm:w-44 rounded-lg" />
        </div>

        <SkeletonStats />

        <div className="grid gap-5 sm:gap-6 lg:grid-cols-5">
          <SkeletonCard className="lg:col-span-3">
            <SkeletonRows rows={5} />
          </SkeletonCard>
          <SkeletonCard className="lg:col-span-2">
            <div className="space-y-4">
              {["w-full", "w-4/5", "w-3/5", "w-2/5", "w-1/4"].map((w) => (
                <div key={w} className="space-y-2">
                  <div className="flex justify-between">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3.5 w-6" />
                  </div>
                  <Skeleton className={`h-2 rounded-full ${w}`} />
                </div>
              ))}
            </div>
          </SkeletonCard>
        </div>
      </div>
    </LoadingScreen>
  )
}
