import {
  LoadingScreen, Skeleton, SkeletonCard, SkeletonPageHeader, SkeletonRows, SkeletonStats, SkeletonTable,
} from "@/components/ui/skeleton"

/**
 * Default loading screen for every signed-in page that has no loading.tsx of its own.
 * Same shape as the real pages: title + actions, number cards, a main area and a side column.
 * Fills the whole content width on every screen size.
 */
export default function Loading() {
  return (
    <LoadingScreen>
      <div className="space-y-5 sm:space-y-6">
        <SkeletonPageHeader actions={2} />
        <SkeletonStats />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 sm:gap-6 items-start">
          <div className="xl:col-span-2">
            <SkeletonTable rows={6} cols={5} />
          </div>
          <div className="space-y-5 sm:space-y-6">
            <SkeletonCard>
              <SkeletonRows rows={4} />
            </SkeletonCard>
            <SkeletonCard>
              <div className="space-y-3.5">
                {["w-full", "w-5/6", "w-2/3", "w-3/4"].map((w) => (
                  <div key={w} className="space-y-2">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className={`h-2 rounded-full ${w}`} />
                  </div>
                ))}
              </div>
            </SkeletonCard>
          </div>
        </div>
      </div>
    </LoadingScreen>
  )
}
