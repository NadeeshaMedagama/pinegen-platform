"use client";

import React from "react";
import { FiArrowRight } from "react-icons/fi";

interface AffiliateGettingStartedCardProps {
  onViewActivity?: () => void;
}

export default function AffiliateGettingStartedCard({
  onViewActivity,
}: AffiliateGettingStartedCardProps) {
  const steps = [
    {
      num: 1,
      title: "Copy your affiliate link",
      desc: "Use the link above, or find share buttons and a disclosure template on the Affiliate Link page.",
    },
    {
      num: 2,
      title: "Share it with your audience",
      desc: "Every signup through your link gets 15 free credits - three times the standard five - a strong reason for your audience to try PineGen AI through you specifically.",
    },
    {
      num: 3,
      title: "Track conversions and get paid",
      desc: "You earn 30% of each referral's subscription for their first 6 months, paid out monthly.",
      actionText: "View your referral activity →",
      onAction: onViewActivity,
    },
  ];

  return (
    <div className="p-6 sm:p-8 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
          Getting started
        </h2>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Three steps to your first commission.
        </p>
      </div>

      <div className="space-y-6 divide-y divide-white/5">
        {steps.map((step) => (
          <div
            key={step.num}
            className={`flex items-start gap-4 ${step.num > 1 ? "pt-6" : ""}`}
          >
            <div className="w-8 h-8 rounded-full bg-[#27264a] border border-[#3e3b78] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              {step.num}
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">{step.title}</h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                {step.desc}{" "}
                {step.actionText && (
                  <button
                    type="button"
                    onClick={step.onAction}
                    className="text-[#767EF6] hover:text-[#9ea4ff] font-semibold hover:underline inline-flex items-center gap-0.5 ml-1 transition-colors cursor-pointer"
                  >
                    <span>{step.actionText}</span>
                  </button>
                )}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
