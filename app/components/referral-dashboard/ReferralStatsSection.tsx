"use client";

import React, { useState } from "react";
import type {
  ReferralDetailStats,
  ReferralUserRow,
} from "@/lib/referral/getReferralDetails";
import type { ReferralMePagination } from "@/lib/referral/referralMeTypes";
import { REFERRAL_USERS_PAGE_SIZE } from "@/lib/referral/constants";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import ReferralStatsDetailCard from "./ReferralStatsDetailCard";
import ReferralUsersTableCard from "./ReferralUsersTableCard";

export interface ReferralStats {
  totalCredits: number;
  availableCredits: number;
  pendingCredits: number;
}

export type ReferralUsersPagination = ReferralMePagination;

interface ReferralStatsSectionProps {
  stats: ReferralStats;
  detailStats: ReferralDetailStats;
  users: ReferralUserRow[];
  pagination?: ReferralUsersPagination;
  onPageChange?: (page: number) => void;
  usersLoadWarning?: string;
  usersLoading?: boolean;
}

const ReferralStatsSection: React.FC<ReferralStatsSectionProps> = ({
  stats,
  detailStats,
  users,
  pagination,
  onPageChange,
  usersLoadWarning,
  usersLoading = false,
}) => {
  const [statsExpanded, setStatsExpanded] = useState(true);
  const [usersExpanded, setUsersExpanded] = useState(true);
  const { getTranslation } = useSafeTranslation("Referrals.dashboard");

  const pageSize = pagination?.pageSize ?? REFERRAL_USERS_PAGE_SIZE;
  const total = pagination?.total ?? users.length;
  const page = pagination?.page ?? 1;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const showPagination = total > pageSize && onPageChange;

  const statCards = [
    {
      labelKey: "total",
      fallback: "Total Referral Credits",
      value: stats.totalCredits,

      action: (
        <button
          type="button"
          disabled
          className="text-xs sm:text-sm font-semibold text-[#3541ED] opacity-60 cursor-not-allowed whitespace-nowrap"
          title="Withdraw feature coming soon"
        >
          {getTranslation("credits.withdraw", "Withdraw")}
        </button>
      ),
    },
    {
      labelKey: "available",
      fallback: "Available Credits",
      value: stats.availableCredits,
      action: null,
    },
    {
      labelKey: "pending",
      fallback: "Pending Credits",
      value: stats.pendingCredits,
      action: null,
    },
  ];

  return (
    <section>
      <h2
        className="text-[#FCFAFA] font-extrabold mb-8 sm:mb-10 lg:mb-12 mt-8 sm:mt-10 lg:mt-20"
        style={{ fontSize: "clamp(28px, 3vw, 40px)", lineHeight: 1.2 }}
      >
        {getTranslation("yourReferrals", "Your Referrals")}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8 sm:mb-10 lg:mb-12">
        {statCards.map((card) => (

         <div
         key={card.labelKey}
         className="rounded-xl border border-[#5E5959] p-6 min-h-[120px] flex flex-col justify-between"
         style={{
           background:
             "linear-gradient(180deg, rgba(53, 65, 237, 0.1) 0%, rgba(0, 0, 0, 0) 100%)",
         }}
       >
            <div
              className={
                card.action
                  ? "flex items-center justify-between gap-3 mb-4 w-full flex-nowrap"
                  : "mb-4"
              }
            >
              <span
                className={`text-xl text-[#FCFAFA] font-normal leading-snug${
                  card.action ? " whitespace-nowrap" : ""
                }`}
              >
                {getTranslation(`credits.${card.labelKey}`, card.fallback)}
              </span>
              {card.action ? (
                <span className="shrink-0">{card.action}</span>
              ) : null}
            </div>
            <p className="text-4xl text-[#FFFFFF] font-bold leading-none">

              {card.value}
            </p>
          </div>
        ))}
      </div>

      {usersLoadWarning ? (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 mb-6"
        >
          {usersLoadWarning}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <ReferralStatsDetailCard
          stats={detailStats}
          expanded={statsExpanded}
          onToggle={() => setStatsExpanded((v) => !v)}
        />
        <div className="flex flex-col gap-4 relative">
          {usersLoading ? (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-[#0a0a0a]/60"
              aria-busy="true"
              aria-label={getTranslation("usersLoading", "Loading referrals")}
            >
              <div className="animate-spin w-8 h-8 border-2 border-[#3541ED]/30 border-t-[#3541ED] rounded-full" />
            </div>
          ) : null}
          <ReferralUsersTableCard
            users={users}
            expanded={usersExpanded}
            onToggle={() => setUsersExpanded((v) => !v)}
            suppressEmptyMessage={Boolean(usersLoadWarning)}
          />
          {showPagination ? (
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="text-sm text-[#8a8a9e]">
                {getTranslation(
                  "pagination.page",
                  "Page {page} of {totalPages}",
                  { page, totalPages },
                )}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => onPageChange(page - 1)}
                  className="rounded-lg border border-[#5E5959] px-4 py-2 min-h-[44px] sm:min-h-0 sm:px-3 sm:py-1.5 text-sm text-[#FCFAFA] disabled:opacity-40 hover:border-[#3541ED] transition-colors"
                >
                  {getTranslation("pagination.previous", "Previous")}
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => onPageChange(page + 1)}
                  className="rounded-lg border border-[#5E5959] px-4 py-2 min-h-[44px] sm:min-h-0 sm:px-3 sm:py-1.5 text-sm text-[#FCFAFA] disabled:opacity-40 hover:border-[#3541ED] transition-colors"
                >
                  {getTranslation("pagination.next", "Next")}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
};

export default ReferralStatsSection;
