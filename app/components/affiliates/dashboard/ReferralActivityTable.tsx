"use client";

import React from "react";
import { FiArrowRight } from "react-icons/fi";
import type {
  AffiliateReferralActivity,
  AffiliateStatus,
} from "@/lib/affiliates/types";

interface AffiliateReferralActivityTableProps {
  activities: AffiliateReferralActivity[];
  isEmptyState?: boolean;
  onViewAll?: () => void;
}

export default function AffiliateReferralActivityTable({
  activities,
  isEmptyState = false,
  onViewAll,
}: AffiliateReferralActivityTableProps) {
  const getStatusBadge = (status: AffiliateStatus) => {
    switch (status) {
      case "active":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[11px] font-semibold whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            <span>Active</span>
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E5A83B]/15 text-[#E5A83B] text-[11px] font-semibold whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E5A83B]" />
            <span>Pending</span>
          </span>
        );
      case "churned":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#9CA3AF] text-[11px] font-semibold whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#6B7280]" />
            <span>Churned</span>
          </span>
        );
    }
  };

  const hasRows = !isEmptyState && activities.length > 0;

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
          Recent Referral Activity
        </h2>
        {hasRows && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-semibold text-[#767EF6] hover:text-[#9ea4ff] flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>View all</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-xs min-w-[500px]">
          <thead>
            <tr className="border-b border-white/5 text-[#6B7280] uppercase tracking-wider font-semibold text-[10px]">
              <th className="pb-3 pr-4">REFERRAL</th>
              <th className="pb-3 px-4">PLAN</th>
              <th className="pb-3 px-4">STATUS</th>
              <th className="pb-3 px-4">DATE</th>
              <th className="pb-3 pl-4 text-right">COMMISSION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {hasRows ? (
              activities.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3.5 pr-4 text-white font-medium truncate max-w-[180px]">
                    {item.email}
                  </td>
                  <td className="py-3.5 px-4 text-[#9CA3AF] whitespace-nowrap">
                    {item.plan}
                  </td>
                  <td className="py-3.5 px-4">{getStatusBadge(item.status)}</td>
                  <td className="py-3.5 px-4 text-[#9CA3AF] whitespace-nowrap">
                    {item.date}
                  </td>
                  <td className="py-3.5 pl-4 text-right font-mono font-semibold text-white whitespace-nowrap">
                    ${item.commission.toFixed(2)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="py-12 text-center text-xs text-[#6B7280]"
                >
                  No Recent activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
