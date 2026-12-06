"use client";

import React from "react";
import type { ReferralUserStatus } from "@/lib/referral/referralRewards";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";

interface ReferralStatusBadgeProps {
  status: ReferralUserStatus;
}

const STATUS_STYLES: Record<
  ReferralUserStatus,
  { bg: string; text: string }
> = {
  Paid: {
    bg: "bg-[#DCFCE7]",
    text: "text-[#008236]",
  },
  Rejected: {
    bg: "bg-[#fca5a5]",
    text: "text-[#7f1d1d]",
  },
  Pending: {
    bg: "bg-[#FFEDD4]",
    text: "text-[#CA3500]",
  },
};

const ReferralStatusBadge: React.FC<ReferralStatusBadgeProps> = ({ status }) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.status");
  const styles = STATUS_STYLES[status];
  const label = getTranslation(
    status.toLowerCase(),
    status,
  );

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles.bg} ${styles.text}`}
    >
      {label}
    </span>
  );
};

export default ReferralStatusBadge;
