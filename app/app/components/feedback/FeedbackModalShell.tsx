"use client";

import React from "react";
import { AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";
import { FeedbackAnchoredLayer } from "./FeedbackAnchoredLayer";

interface FeedbackModalShellProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  onClose?: () => void;
  children: React.ReactNode;
  cardClassName?: string;
  headerClassName?: string;
  titleClassName?: string;
  closeButtonClassName?: string;
  anchorClassName?: string;
  /** When true, anchor above the live-measured chat input area instead of fixed offsets. */
  anchorToInputArea?: boolean;
}

export function FeedbackModalShell({
  isOpen,
  title,
  description,
  onClose,
  children,
  cardClassName,
  headerClassName,
  titleClassName,
  closeButtonClassName,
  anchorClassName,
  anchorToInputArea = false,
}: FeedbackModalShellProps) {
  return (
    <AnimatePresence mode="wait">
      {isOpen ? (
        <FeedbackAnchoredLayer
          key="feedback-modal-shell"
          anchorToInputArea={anchorToInputArea}
          className={anchorClassName}
        >
          <div
            className={`w-full max-w-xl mx-auto rounded-[16px] border border-[#222836] bg-[#0f1219] text-white shadow-2xl pointer-events-auto ${cardClassName || ""}`}
          >
            {(title || onClose) && (
              <div
                className={`sticky top-0 z-10 flex items-start justify-between gap-3 mb-3 bg-inherit ${headerClassName || ""}`}
              >
                <div>
                  {title ? (
                    <h3
                      className={`text-sm sm:text-base font-semibold text-white ${titleClassName || ""}`}
                    >
                      {title}
                    </h3>
                  ) : null}
                  {description ? (
                    <p className="text-xs text-[#8e95a2] mt-1 leading-relaxed">
                      {description}
                    </p>
                  ) : null}
                </div>
                {onClose ? (
                  <button
                    type="button"
                    aria-label="Close feedback"
                    onClick={onClose}
                    className={`w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#8e95a2] hover:text-white flex items-center justify-center transition-colors ${closeButtonClassName || ""}`}
                  >
                    <FiX className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>
            )}
            {children}
          </div>
        </FeedbackAnchoredLayer>
      ) : null}
    </AnimatePresence>
  );
}
