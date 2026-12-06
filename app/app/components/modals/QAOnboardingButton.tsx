"use client";

/**
 * QAOnboardingButton
 *
 * Floating trigger button that opens the QA Onboarding Flow Preview modal.
 * Visible exclusively to @test.pinegen accounts (gated by isQAAccount in page.tsx).
 *
 * Positioned at bottom-28 right-4 so it sits cleanly above the support chat
 * button (bottom-10 right-4) without any overlap.
 */

import { useState } from "react";
import { Play } from "lucide-react";
import { QAOnboardingModal } from "./QAOnboardingModal";

export function QAOnboardingButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating trigger */}
      <div className="fixed bottom-28 right-4 z-50">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="QA: Preview Onboarding Flow"
          aria-label="Open QA onboarding flow preview"
          className="
            group flex items-center gap-2
            px-3.5 py-2.5
            rounded-full
            bg-[#15191f]
            border border-[#242933]
            text-white
            hover:bg-[#181e27]
            hover:border-[#363d4d]
            shadow-xl
            transition-colors duration-150
          "
        >
          {/* QA badge */}
          <span className="bg-[#3d7bff] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-[4px] uppercase tracking-wider shrink-0">
            QA
          </span>

          {/* Label */}
          <span className="text-xs font-semibold text-[#c9cdd4] group-hover:text-white transition-colors whitespace-nowrap">
            Onboarding
          </span>

          {/* Play icon */}
          <Play
            className="size-3.5 text-[#7ab0ff] group-hover:text-white transition-colors shrink-0"
            fill="currentColor"
            strokeWidth={0}
          />
        </button>
      </div>

      {/* Modal */}
      <QAOnboardingModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
