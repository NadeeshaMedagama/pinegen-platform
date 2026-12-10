"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";

export const AI_CHAT_AVATAR = "/images/customer-support/robo-cs.png";
export const HUMAN_SUPPORT_AVATAR = "/support-admin.png";
export const CLEAR_PROMPT_MESSAGES_PATH =
  "/api/support-chat/clear-prompt-messages";

const ESCALATION_SOFT_MOTION = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] as const },
};

export function EscalationBanner({ label }: { label: string }) {
  return (
    <LazyMotion features={domAnimation}>
      <m.div className="w-full" {...ESCALATION_SOFT_MOTION}>
        <style jsx>{`
        @keyframes support-banner-thinking {
          0% {
            background-position: 150% center;
          }
          100% {
            background-position: -50% center;
          }
        }
        .floating-support-banner .support-banner-radiant {
          display: inline-block;
          width: auto;
          direction: ltr;
          font-family: Inter, sans-serif;
          font-weight: 500;
          font-size: 12px;
          line-height: 1.45;
          letter-spacing: 0.01em;
          text-align: center;
          -webkit-font-smoothing: antialiased;
          color: transparent;
          -webkit-text-fill-color: transparent;
          -webkit-background-clip: text;
          background-clip: text;
          background-image: linear-gradient(
            270deg,
            #767EF6 0%,
            #767EF6 30%,
            #949bf8 40%,
            #b1b6f9 46%,
            #c8ccfa 50%,
            #b1b6f9 54%,
            #949bf8 60%,
            #767EF6 70%,
            #767EF6 100%
          );
          background-size: 250% auto;
          animation: support-banner-thinking 2.8s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .floating-support-banner .support-banner-radiant {
            animation: none;
            background-image: none;
            -webkit-background-clip: unset;
            background-clip: unset;
            color: #f5f5f5;
            -webkit-text-fill-color: #f5f5f5;
          }
        @media (prefers-reduced-motion: reduce) {
          .floating-support-banner .support-banner-radiant {
            animation: none;
            background-image: none;
            -webkit-background-clip: unset;
            background-clip: unset;
            color: #767EF6;
            -webkit-text-fill-color: #767EF6;
          }
        }
      `}</style>
        <div className="floating-support-banner w-full max-w-full flex justify-center px-8" role="status" aria-live="polite">
          <div className="relative group w-full max-w-full text-center">


            {/* Animated ring: continuous stroke-dash travel (Optimized 5-Layer SVG without Filters) */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
              aria-hidden
            >
              <rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                className="fill-none stroke-white/10"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
              />
              {/* Glow Layer 1: Widest and faintest */}
              <m.rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
                className="fill-none"
                stroke="rgba(255,255,255,0.01)"
                strokeWidth="8"
                strokeDasharray="0.11 0.89"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: [0, -1] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "linear",
                  repeatType: "loop",
                }}
              />
              {/* Glow Layer 2: Wide and faint */}
              <m.rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
                className="fill-none"
                stroke="rgba(255,255,255,0.03)"
                strokeWidth="5"
                strokeDasharray="0.11 0.89"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: [0, -1] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "linear",
                  repeatType: "loop",
                }}
              />
              {/* Glow Layer 3: Medium and semi-transparent */}
              <m.rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
                className="fill-none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="3"
                strokeDasharray="0.11 0.89"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: [0, -1] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "linear",
                  repeatType: "loop",
                }}
              />
              {/* Core Layer 1: Crisp leading edge */}
              <m.rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
                className="fill-none"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="2"
                strokeDasharray="0.11 0.89"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: [0, -1] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "linear",
                  repeatType: "loop",
                }}
              />
              {/* Core Layer 2: Intense bright center */}
              <m.rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                rx="8"
                ry="8"
                pathLength={1}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                shapeRendering="geometricPrecision"
                className="fill-none"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="1"
                strokeDasharray="0.11 0.89"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: [0, -1] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: "linear",
                  repeatType: "loop",
                }}
              />
            </svg>

            {/* Actual Content Container */}
            <div className="bg-[#1a1a1a]/75 backdrop-blur-md border border-white/5 rounded-lg px-3 py-2.5 w-full max-w-full text-center shadow-md relative z-10">
              <p className="text-center relative z-[1] flex items-center justify-center m-0 min-h-[24px]">
                <span className="support-banner-radiant whitespace-pre-wrap break-words text-[13px]">
                  {label}
                </span>
              </p>
            </div>
          </div>
        </div>
      </m.div>
    </LazyMotion>
  );
}

export function EscalationPrompt({
  title,
  keepChattingLabel,
  connectLabel,
  onKeepChattingWithAi,
  onConnectToSupport,
}: {
  title: string;
  keepChattingLabel: string;
  connectLabel: string;
  onKeepChattingWithAi: () => void | Promise<void>;
  onConnectToSupport: () => void | Promise<void>;
}) {
  return (
    <LazyMotion features={domAnimation}>
      <m.div
        className="w-full px-1 flex justify-center"
        {...ESCALATION_SOFT_MOTION}
      >
        <div
          className="rounded-xl px-6 max-w-full w-full text-center shadow-lg"
          style={{ fontFamily: "Inter, sans-serif" }}
        >
          <p
            className="text-white mb-4"
            style={{
              fontWeight: 500,
              fontSize: "13px",
              lineHeight: "1.6",
              letterSpacing: "0.02em",
            }}
          >
            {title}
          </p>
          <div className="flex flex-col items-stretch sm:items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void onKeepChattingWithAi()}
              className="px-4 py-2 w-sm rounded-lg border border-white/10 text-[12px] text-white/70 font-medium hover:bg-white/5 hover:text-white transition-all duration-200"
            >
              <span>{keepChattingLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => void onConnectToSupport()}
              className="px-5 py-2 w-sm rounded-lg border border-white/10 text-[12px] text-white/70 font-medium hover:bg-white/5 hover:text-white transition-all duration-200"
            >
              <span>{connectLabel}</span>
            </button>
          </div>
        </div>
      </m.div>
    </LazyMotion>
  );
}
