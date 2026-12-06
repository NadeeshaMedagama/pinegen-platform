"use client";

import React from "react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import {
  REFERRAL_STEP_IDS,
  REFERRAL_STEP_ICONS,
} from "@/lib/referral/referralSteps";

interface ReferralStepsGridProps {
  className?: string;
}

const STEP_FALLBACK: Record<string, { title: string; description: string }> = {
  step1: {
    title: "Step 1: Log in to PineGen AI",
    description:
      "Grab the link to your referral page on the Web, Android, iPhone or iPad and share it anywhere you'd like over email, social media, or anywhere you talk with your friends.",
  },
  step2: {
    title: "Step 2: Share Your Referral Link",
    description:
      "Send your link to friends, trading groups, Discord communities, Telegram groups, or anyone who wants to generate Pine Script strategies faster.",
  },
  step3: {
    title: "Step 3: Earn Free Credits",
    description:
      "When your referral signs up, verifies their email, and starts using PineGen AI, bonus credits are added to your account automatically.",
  },
};

const STEP_DESCRIPTION_WIDTH: Record<string, string> = {
  step1: "309px",
  step2: "278px",
  step3: "309px",
};

const ReferralStepsGrid: React.FC<ReferralStepsGridProps> = ({
  className = "",
}) => {
  const { getTranslation } = useSafeTranslation("Referrals.howItWorks.steps");

  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-10 lg:gap-12 ${className}`}
    >
      {REFERRAL_STEP_IDS.map((stepId) => {
        const IconComponent = REFERRAL_STEP_ICONS[stepId];
        const fallback = STEP_FALLBACK[stepId];

        return (
          <div
            key={stepId}
            className="flex flex-col items-center text-center"
          >
            <div className="rounded-full bg-[#3541ED] flex items-center justify-center flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 mb-4 sm:mb-5">
              <IconComponent
                className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 text-white"
                strokeWidth={2}
              />
            </div>

            <h3
              className="text-[#767EF6] font-semibold mb-2"
              style={{
                fontSize: "clamp(15px, 2vw, 20px)",
                lineHeight: 1.4,
              }}
            >
              {getTranslation(`${stepId}.title`, fallback.title)}
            </h3>

            <p
              className="max-w-full mx-auto text-[#DBDBDB] font-normal text-center font-[Inter,sans-serif]"
              style={{
                width: "100%",
                maxWidth: STEP_DESCRIPTION_WIDTH[stepId] ?? "309px",
                fontSize: "14px",
                lineHeight: "20px",
                letterSpacing: "-0.15px",
                minHeight: "80px",
                marginTop: "0.5px",
              }}
            >
              {getTranslation(`${stepId}.description`, fallback.description)}
            </p>
          </div>
        );
      })}
    </div>
  );
};

export default ReferralStepsGrid;
