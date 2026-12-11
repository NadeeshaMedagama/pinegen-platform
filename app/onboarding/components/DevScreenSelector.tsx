"use client";

import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  useOnboardingStore,
  ONBOARDING_QUESTION_COUNT,
} from "../stores/onboardingStore";

const SCREENS = [
  { id: 0, label: "1. Referral Source" },
  { id: 1, label: "2. Markets" },
  { id: 2, label: "3. Trading Style" },
  { id: 3, label: "4. Trading Exp" },
  { id: 4, label: "5. PineScript Exp" },
  { id: 5, label: "6. Primary Goals" },
];

export function DevScreenSelector() {
  const [isMinimized, setIsMinimized] = useState(false);
  const [accessAllowed, setAccessAllowed] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const currentStep = useOnboardingStore((s) => s.step);
  const goToStep = useOnboardingStore((s) => s.goToStep);

  useEffect(() => {
    setIsClient(true);
    fetch("/api/auth/user?t=" + Date.now(), {
      headers: { "Cache-Control": "no-cache" },
    })
      .then((res) => res.json())
      .then((data) => {
        const email = (data?.user?.email || "").toLowerCase();
        if (
          email.endsWith("@test.pinegen") ||
          email.endsWith("@test.pingen") ||
          email.endsWith("@test.pinegen.ai")
        ) {
          setAccessAllowed(true);
        }
      })
      .catch(() => {});
  }, []);

  if (!isClient || !accessAllowed) return null;

  if (isMinimized) {
    return (
      <div className="fixed top-14 right-4 z-50">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-[#12151b]/95 backdrop-blur-md border border-[#242933] hover:border-[#3d7bff]/60 text-white shadow-xl hover:bg-[#161a22] transition-all"
        >
          <span className="bg-[#3d7bff] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider">
            DEV
          </span>
          <span className="text-xs font-medium text-[#c9cdd4]">
            Screen ({currentStep + 1}/{ONBOARDING_QUESTION_COUNT})
          </span>
          <Eye className="size-3.5 text-[#8e95a2] ml-1" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed top-14 right-4 z-50 w-72 sm:w-80 rounded-[14px] bg-[#0f1219]/95 backdrop-blur-md border border-[#222836] p-4 text-white shadow-2xl transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1f2533]">
        <div className="flex items-center gap-2">
          <span className="bg-[#3d7bff] text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider">
            DEV
          </span>
          <span className="font-semibold text-xs text-white">
            Screen Selector
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsMinimized(true)}
          title="Minimize selector"
          className="p-1 rounded-[6px] hover:bg-[#1a202c] text-[#8e95a2] hover:text-white transition-colors"
        >
          <EyeOff className="size-3.5" />
        </button>
      </div>

      {/* Active Screen Stats */}
      <div className="flex items-center justify-between py-2.5 text-xs font-medium">
        <span className="text-[#8e95a2]">Active Screen:</span>
        <span className="text-[#7ab0ff] font-bold">
          {currentStep + 1} of {ONBOARDING_QUESTION_COUNT}
        </span>
      </div>

      {/* Screen Options List */}
      <div className="flex flex-col gap-1.5 max-h-[65vh] overflow-y-auto pr-0.5">
        {SCREENS.map((screen) => {
          const isActive = currentStep === screen.id;
          return (
            <button
              key={screen.id}
              type="button"
              onClick={() => goToStep(screen.id)}
              className={`w-full text-left px-3 py-2 rounded-[8px] text-xs font-medium flex items-center justify-between transition-all duration-150 ${
                isActive
                  ? "bg-[#182338] text-white font-semibold border border-[#3d7bff] shadow-sm"
                  : "bg-[#15191f] hover:bg-[#1a202c] text-[#c9cdd4] border border-[#242933]"
              }`}
            >
              <span>{screen.label}</span>
              {isActive && (
                <span className="size-1.5 bg-[#3d7bff] rounded-full shadow-sm shrink-0 ml-1.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
