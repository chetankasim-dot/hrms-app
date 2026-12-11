import {
  LoadingScreen, Skeleton, SkeletonCard, SkeletonRows, SkeletonStats,
} from "@/components/ui/skeleton"

/** Loading screen for an employee profile: header card, numbers, details and side cards. */
export default function ProfileLoading() {
  return (
    <LoadingScreen label="Loading profile">
      <div className="max-w-6xl space-y-5 sm:space-y-6">
        <Skeleton className="h-4 w-32" />

        {/* Header card */}
        <div className="bg-white border border-line rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <Skeleton className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex-shrink-0" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-6 w-56 max-w-full" />
              <Skeleton className="h-4 w-44 max-w-full" />
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-10 w-24 rounded-lg" />
          </div>
        </div>

        <SkeletonStats />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6 items-start">
          <div className="xl:col-span-2 space-y-5 sm:space-y-6">
            {[0, 1].map((card) => (
              <SkeletonCard key={card}>
                <div className="grid gap-5 sm:grid-cols-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <Skeleton className="h-9 w-9 rounded-lg flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-4 w-36 max-w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              </SkeletonCard>
            ))}
          </div>
          <div className="space-y-5 sm:space-y-6">
            <SkeletonCard>
              <div className="space-y-4">
                {["w-full", "w-3/4", "w-1/2"].map((w) => (
                  <div key={w} className="space-y-2">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className={`h-2 rounded-full ${w}`} />
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard>
              <SkeletonRows rows={3} />
            </SkeletonCard>
          </div>
        </div>
      </div>
    </LoadingScreen>
  )
}
