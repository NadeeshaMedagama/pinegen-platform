"use client";

import React from "react";
import type { ReferralDetailStats } from "@/lib/referral/getReferralDetails";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import ReferralExpandableCard from "./ReferralExpandableCard";

interface ReferralStatsDetailCardProps {
  stats: ReferralDetailStats;
  expanded: boolean;
  onToggle: () => void;
}

const STAT_ROW_KEYS: {
  key: keyof ReferralDetailStats;
  labelKey: string;
  fallback: string;
}[] = [
  { key: "linkClicks", labelKey: "linkClicks", fallback: "Link Clicks" },
  { key: "signups", labelKey: "signups", fallback: "Signups" },
  {
    key: "verifiedUsers",
    labelKey: "verifiedUsers",
    fallback: "Verified Users",
  },
  { key: "proReferrals", labelKey: "proReferrals", fallback: "Pro Referrals" },
  {
    key: "businessReferrals",
    labelKey: "businessReferrals",
    fallback: "Business Referrals",
  },
  {
    key: "creditsEarned",
    labelKey: "creditsEarned",
    fallback: "Credits Earned",
  },
];

const ReferralStatsDetailCard: React.FC<ReferralStatsDetailCardProps> = ({
  stats,
  expanded,
  onToggle,
}) => {
  const { getTranslation } = useSafeTranslation(
    "Referrals.dashboard.statsCard",
  );

  return (
    <ReferralExpandableCard
      id="referral-stats"
      title={getTranslation("title", "Referral stats")}
      expanded={expanded}
      onToggle={onToggle}
    >
      <ul>
        {STAT_ROW_KEYS.map((row) => (
          <li
            key={row.key}
            className="border-b border-[#5E5959] last:border-b-0"
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <span className="text-lg text-[#FFFFFF] font-medium">
                {getTranslation(row.labelKey, row.fallback)}
              </span>
              <span className="text-lg text-[#FFFFFF] tabular-nums font-medium">
                {stats[row.key]}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </ReferralExpandableCard>
  );
};

export default ReferralStatsDetailCard;
