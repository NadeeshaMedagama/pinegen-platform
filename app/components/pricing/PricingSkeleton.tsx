import React from "react";

export default function PricingSkeleton() {
  return (
    <div className="min-h-screen bg-[#191919] pt-[84px]">
      {/* Hero skeleton */}
      <div className="flex flex-col items-center gap-4 py-16 px-4">
        <div className="h-8 w-48 rounded-full bg-white/[0.06] animate-pulse" />
        <div className="h-12 w-full max-w-lg rounded-xl bg-white/[0.05] animate-pulse" />
        <div className="h-5 w-80 rounded-lg bg-white/[0.04] animate-pulse" />
      </div>

      {/* Pricing cards skeleton */}
      <div className="flex flex-col md:flex-row items-stretch justify-center gap-6 px-4 pb-20 max-w-6xl mx-auto">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 rounded-2xl bg-white/[0.04] border border-white/[0.06] p-8 flex flex-col gap-4 animate-pulse"
            style={{ minHeight: 420 }}
          >
            <div className="h-5 w-24 rounded-full bg-white/[0.08]" />
            <div className="h-10 w-32 rounded-lg bg-white/[0.06]" />
            <div className="flex flex-col gap-2 mt-4">
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  className="h-4 rounded bg-white/[0.05]"
                  style={{ width: `${70 + j * 5}%` }}
                />
              ))}
            </div>
            <div className="mt-auto h-11 rounded-full bg-white/[0.08]" />
          </div>
        ))}
      </div>
    </div>
  );
}
