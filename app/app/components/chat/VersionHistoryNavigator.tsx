"use client";

import React, { useState } from "react";

export interface StrategyVersionItem {
  msgIndex: number;
  versionNum: number;
  label: string;
  changeNote?: string;
  pnl?: string;
}

export interface VersionHistoryNavigatorProps {
  versions: StrategyVersionItem[];
  activeVersionNum: number;
  selectedVersionIndex: number | null;
  onSelectVersion: (msgIndex: number | null) => void;
  className?: string;
}

export function VersionHistoryNavigator({
  versions,
  activeVersionNum,
  selectedVersionIndex,
  onSelectVersion,
  className = "",
}: VersionHistoryNavigatorProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!versions || versions.length === 0) {
    return null;
  }

  const latestIndex = versions[versions.length - 1]?.msgIndex;

  return (
    <nav
      aria-label="Version history navigation"
      className={`hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-40 flex-col items-center select-none ${className}`}
    >
      <div
        className="flex flex-col items-center gap-1 py-1.5 px-1 rounded-full bg-[#12151c]/80 hover:bg-[#12151c]/95 border border-[#232936]/80 backdrop-blur-md shadow-xl shadow-black/50 transition-all max-h-[65vh] overflow-y-auto no-scrollbar"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {versions.map((v, idx) => {
          const isLatest = idx === versions.length - 1;
          const isActive =
            selectedVersionIndex !== null
              ? v.msgIndex === selectedVersionIndex
              : isLatest || v.versionNum === activeVersionNum;
          const isHovered = hoveredIdx === idx;

          return (
            <div key={v.msgIndex} className="relative flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  if (isLatest) {
                    onSelectVersion(null);
                  } else {
                    onSelectVersion(v.msgIndex);
                  }
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                aria-label={`Version ${v.versionNum}${isLatest ? " (Latest)" : ""}${
                  v.changeNote ? `: ${v.changeNote}` : ""
                }`}
                aria-current={isActive ? "true" : undefined}
                className="relative flex items-center justify-center w-7 h-3 rounded-full focus:outline-none cursor-pointer bg-transparent hover:bg-transparent focus:bg-transparent active:bg-transparent border-0 p-0 transition-transform active:scale-95"
              >
                {/* Horizontal Short Line (ChatGPT-style scrubber bar) */}
                <span
                  style={{
                    backgroundColor: isActive || isHovered ? "#ffffff" : "rgba(148, 163, 184, 0.6)",
                  }}
                  className={`block rounded-full transition-all duration-150 ease-out ${
                    isActive
                      ? "w-6 h-[3px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]"
                      : isHovered
                      ? "w-5 h-[2.5px] bg-white shadow-[0_0_6px_rgba(255,255,255,0.7)]"
                      : "w-3 h-[2px] bg-[#94a3b8]/60"
                  }`}
                />
              </button>

              {/* Hover Tooltip - Flyout to the Left */}
              {isHovered && (
                <div
                  role="tooltip"
                  className="absolute right-full mr-3 top-1/2 -translate-y-1/2 pointer-events-none z-50 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="relative bg-[#141822] border border-[#273142] text-white rounded-lg px-3 py-2 shadow-2xl shadow-black/80 min-w-[170px] max-w-[240px] text-left">
                    {/* Arrow pointing right towards the line */}
                    <div className="absolute right-[-4px] top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-[#141822] border-r border-t border-[#273142]" />

                    {/* Top Row: Version Badge + Latest / Active tag + PnL */}
                    <div className="flex items-center gap-1.5 justify-between">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1.5 py-0.5 rounded text-[11px] font-bold font-mono bg-[#1e293b] text-[#60a5fa] border border-[#3b82f6]/30 shrink-0">
                          v{v.versionNum}
                        </span>
                        {isLatest ? (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#15452b] text-[#22c55e] border border-[#22c55e]/30 shrink-0">
                            Latest
                          </span>
                        ) : isActive ? (
                          <span className="text-[10px] text-[#94a3b8] font-medium shrink-0">
                            Viewing
                          </span>
                        ) : null}
                      </div>

                      {v.pnl && (
                        <span
                          className={`text-[11px] font-mono font-semibold shrink-0 ${
                            v.pnl.startsWith("-") ? "text-[#f87171]" : "text-[#34d399]"
                          }`}
                        >
                          {v.pnl}
                        </span>
                      )}
                    </div>

                    {/* Change Note or Clean Prompt Label */}
                    <div className="text-[11px] text-[#cbd5e1] font-medium mt-1 truncate">
                      {v.changeNote || v.label}
                    </div>

                    {/* Helpful action hint */}
                    <div className="text-[10px] text-[#717b8f] mt-0.5">
                      {isActive
                        ? "Currently active"
                        : isLatest
                        ? "Click to go to latest"
                        : `Click to view v${v.versionNum}`}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

export default VersionHistoryNavigator;
