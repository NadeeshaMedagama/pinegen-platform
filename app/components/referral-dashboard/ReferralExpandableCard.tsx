"use client";

import React from "react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";

interface ReferralExpandableCardProps {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
  id?: string;
  showHeaderBorder?: boolean;
}

const ReferralExpandableCard: React.FC<ReferralExpandableCardProps> = ({
  title,
  expanded,
  onToggle,
  children,
  id,
  showHeaderBorder = true,
}) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard");

  return (
    <div
      id={id}
      className="rounded-xl border border-[#5E5959] bg-[linear-gradient(180deg,rgba(53,65,237,0.1)_0%,rgba(0,0,0,0)_100%)] overflow-hidden"
    >
      <div
        className={`flex items-center justify-between gap-3 px-6 ${
          expanded
            ? `pt-6 pb-4${showHeaderBorder ? " border-b border-[#5E5959]" : ""}`
            : "py-5"
        }`}
      >
        <span className="text-lg text-[#FFFFFF] font-semibold">
          {title}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="text-sm font-semibold text-[#3541ED] hover:text-[#767EF6] transition-colors shrink-0"
        >
          {expanded
            ? getTranslation("seeLess", "See Less")
            : getTranslation("seeMore", "See More")}
        </button>
      </div>

      {expanded && children && <div className="pb-6">{children}</div>}
    </div>
  );
};

export default ReferralExpandableCard;
