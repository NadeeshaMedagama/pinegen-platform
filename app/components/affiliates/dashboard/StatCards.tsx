"use client";

import React from "react";
import { FiDollarSign, FiClock, FiUsers, FiBarChart2 } from "react-icons/fi";

interface AffiliateStatCardsProps {
  totalEarnings: number;
  totalEarningsTrend?: string;
  pendingCommission: number;
  pendingNote?: string;
  activeReferrals: number;
  activeReferralsTrend?: string;
  clickToSignupRate: number;
  rateNote?: string;
  isEmptyState?: boolean;
}

export default function AffiliateStatCards({
  totalEarnings,
  totalEarningsTrend = "",
  pendingCommission,
  pendingNote = "30-day clear",
  activeReferrals,
  activeReferralsTrend = "",
  clickToSignupRate,
  rateNote = "last 30 days",
  isEmptyState = false,
}: AffiliateStatCardsProps) {
  const cards = [
    {
      id: "total-earnings",
      label: "Total Earnings",
      value: isEmptyState
        ? "$0.00"
        : `$${(totalEarnings || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      suffix: "USD",
      badge: totalEarningsTrend ? (
        <span className="text-[11px] font-semibold text-[#10B981]">
          {totalEarningsTrend}
        </span>
      ) : null,
      icon: <FiDollarSign className="w-4 h-4 text-[#767EF6]" />,
      iconBg: "bg-[#272440]",
    },
    {
      id: "pending-commission",
      label: "Pending Commission",
      value: isEmptyState
        ? "$0.00"
        : `$${(pendingCommission || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      suffix: "USD",
      badge: (
        <span className="text-[11px] font-normal text-[#9CA3AF]">{pendingNote}</span>
      ),
      icon: <FiClock className="w-4 h-4 text-[#E5A83B]" />,
      iconBg: "bg-[#332b1f]",
    },
    {
      id: "active-referrals",
      label: "Active Referrals",
      value: isEmptyState ? "0" : `${activeReferrals}`,
      suffix: "",
      badge: activeReferralsTrend ? (
        <span className="text-[11px] font-semibold text-[#10B981]">
          {activeReferralsTrend}
        </span>
      ) : null,
      icon: <FiUsers className="w-4 h-4 text-[#10B981]" />,
      iconBg: "bg-[#1d2f25]",
    },
    {
      id: "click-rate",
      label: "Click → Signup Rate",
      value: isEmptyState ? "0" : `${clickToSignupRate}`,
      suffix: "%",
      badge: (
        <span className="text-[11px] font-normal text-[#9CA3AF]">{rateNote}</span>
      ),
      icon: <FiBarChart2 className="w-4 h-4 text-[#767EF6]" />,
      iconBg: "bg-[#272440]",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.id}
          className="p-5 rounded-2xl bg-[#181720] border border-white/5 shadow-xs hover:border-white/10 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div
              className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center`}
            >
              {card.icon}
            </div>
            {card.badge}
          </div>

          <div className="space-y-1">
            <p className="text-xs text-[#9CA3AF] font-medium">{card.label}</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {card.value}
              </span>
              {card.suffix && (
                <span className="text-xs font-semibold text-[#9CA3AF]">
                  {card.suffix}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
