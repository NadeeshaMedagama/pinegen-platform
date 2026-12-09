/**
 * app/referrals/loading.tsx
 *
 * Instant skeleton for the /referrals route.
 */
export default function ReferralsLoading() {
  return (
    <div className="min-h-screen bg-[#191919] pt-[84px]">
      {/* Hero skeleton */}
      <div className="flex flex-col items-center gap-5 py-16 px-4 max-w-3xl mx-auto">
        <div className="h-8 w-64 rounded-full bg-white/[0.06] animate-pulse" />
        <div className="h-6 w-full max-w-md rounded-lg bg-white/[0.04] animate-pulse" />
        <div className="h-6 w-72 rounded-lg bg-white/[0.04] animate-pulse" />
        <div className="h-12 w-48 rounded-full bg-white/[0.08] animate-pulse mt-4" />
      </div>

      {/* Stats skeleton */}
      <div className="flex flex-col sm:flex-row justify-center gap-6 px-4 pb-20 max-w-4xl mx-auto">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] p-8 flex flex-col items-center gap-3 animate-pulse"
          >
            <div className="h-10 w-20 rounded-lg bg-white/[0.08]" />
            <div className="h-4 w-28 rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    </div>
  );
}
