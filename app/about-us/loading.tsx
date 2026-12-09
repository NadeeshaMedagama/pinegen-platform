import React from "react";

export default function AboutUsLoading() {
  return (
    <div className="min-h-screen bg-[#191919] pt-10 md:pt-[120px] px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1200px] mx-auto">
        {/* Hero Section Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center mb-20">
          {/* Image skeleton */}
          <div className="w-full order-2 lg:order-1">
            <div className="w-full h-[320px] sm:h-[420px] md:h-[480px] rounded-2xl bg-white/[0.04] border border-white/[0.06] animate-pulse" />
          </div>

          {/* Text skeleton */}
          <div className="w-full order-1 lg:order-2 space-y-6">
            <div className="h-10 sm:h-14 w-3/4 rounded-xl bg-white/[0.06] animate-pulse" />
            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-white/[0.04] animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-white/[0.04] animate-pulse" />
              <div className="h-4 w-4/6 rounded bg-white/[0.04] animate-pulse" />
            </div>
            <div className="h-11 w-44 rounded-full bg-white/[0.06] animate-pulse mt-4" />
          </div>
        </div>

        {/* Story Section Skeleton */}
        <div className="space-y-8 pb-20">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-48 rounded-lg bg-white/[0.06] animate-pulse" />
            <div className="h-4 w-96 max-w-full rounded bg-white/[0.04] animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/[0.04] border border-white/[0.06] p-6 space-y-4 animate-pulse"
                style={{ minHeight: 220 }}
              >
                <div className="h-8 w-8 rounded-lg bg-white/[0.08]" />
                <div className="h-5 w-36 rounded bg-white/[0.06]" />
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-white/[0.04]" />
                  <div className="h-3.5 w-4/5 rounded bg-white/[0.04]" />
                  <div className="h-3.5 w-3/5 rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
