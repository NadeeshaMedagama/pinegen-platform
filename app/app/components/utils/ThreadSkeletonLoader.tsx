"use client";
import React from "react";

export const ThreadSkeletonLoader = () => {
  return (
    <div
      className="flex-1 min-h-0 h-full overflow-y-auto bg-[#1F1F1F]"
      style={{ WebkitOverflowScrolling: "touch" }}
    >
      <div className="max-w-4xl mx-auto px-5 py-12 space-y-16 animate-pulse">
        {/* Multiple skeleton message pairs */}
        {[1, 2, 3].map((item) => (
          <div key={item} className="space-y-8">
            {/* User message skeleton */}
            <div className="flex justify-end">
              <div className="bg-[#2A2A2A] rounded-3xl px-5 py-3 max-w-xl">
                <div className="h-4 bg-[#3a3a3a] rounded-lg w-3/4 mb-2"></div>
                <div className="h-4 bg-[#3a3a3a] rounded-lg w-1/2"></div>
              </div>
            </div>

            {/* Assistant message skeleton */}
            <div className="space-y-4">
              {/* Code editor skeleton */}
              <div className="bg-[#1A1A1A] rounded-lg border border-[#2F2F2F]">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#2F2F2F]">
                  <div className="h-4 bg-[#3a3a3a] rounded w-24"></div>
                  <div className="flex gap-2">
                    <div className="h-6 w-6 bg-[#3a3a3a] rounded"></div>
                    <div className="h-6 w-6 bg-[#3a3a3a] rounded"></div>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-[#3a3a3a] rounded w-full"></div>
                  <div className="h-3 bg-[#3a3a3a] rounded w-5/6"></div>
                  <div className="h-3 bg-[#3a3a3a] rounded w-4/6"></div>
                  <div className="h-3 bg-[#3a3a3a] rounded w-full"></div>
                  <div className="h-3 bg-[#3a3a3a] rounded w-3/4"></div>
                </div>
              </div>

              {/* Explanation skeleton */}
              <div className="bg-[#1A1A1A] rounded-lg border border-[#2F2F2F] p-6">
                <div className="space-y-3">
                  <div className="h-4 bg-[#3a3a3a] rounded w-full"></div>
                  <div className="h-4 bg-[#3a3a3a] rounded w-full"></div>
                  <div className="h-4 bg-[#3a3a3a] rounded w-5/6"></div>
                  <div className="h-4 bg-[#3a3a3a] rounded w-4/6"></div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
