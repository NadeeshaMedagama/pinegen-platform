/**
 * Loading skeleton for `/resources` and `/resources/{category}` listing pages.
 * Used inside page-local `<Suspense>` boundaries rather than segment-level
 * `app/resources/loading.tsx`, so `notFound()` and `permanentRedirect()` on
 * post/author/1-segment routes return real HTTP 404 and 308 status codes (D12).
 */
export default function ResourcesLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-[#191919] pt-[84px]">
      {/* Header */}
      <div className="flex flex-col items-center gap-4 py-12 px-4">
        <div className="h-8 w-56 rounded-full bg-white/[0.06] animate-pulse" />
        <div className="h-5 w-80 rounded-lg bg-white/[0.04] animate-pulse" />
      </div>

      {/* Blog grid skeleton */}
      <div className="max-w-7xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-white/[0.04] border border-white/[0.06] overflow-hidden animate-pulse"
            >
              {/* Image placeholder */}
              <div className="h-48 bg-white/[0.06]" />
              <div className="p-5 flex flex-col gap-3">
                <div className="h-4 w-20 rounded-full bg-white/[0.08]" />
                <div className="h-6 rounded-lg bg-white/[0.06]" />
                <div className="h-4 rounded bg-white/[0.04]" />
                <div className="h-4 w-3/4 rounded bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
