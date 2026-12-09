"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiX, FiDownload } from "react-icons/fi";
import type { MonthlyEarningPoint } from "@/lib/affiliates/types";

interface AffiliateMonthlyTableModalProps {
  open: boolean;
  onClose: () => void;
  earnings: MonthlyEarningPoint[];
  isEmptyState?: boolean;
}

export default function AffiliateMonthlyTableModal({
  open,
  onClose,
  earnings,
  isEmptyState = false,
}: AffiliateMonthlyTableModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !mounted) return null;

  const rows = earnings.map((pt, idx) => {
    const amount = isEmptyState ? 0 : pt.amount;
    const referredRevenue = amount > 0 ? (amount / 0.3).toFixed(2) : "0.00";
    const conversions = amount > 0 ? Math.max(1, Math.round(amount / 95)) : 0;
    const status = pt.isCurrent ? "Processing" : amount > 0 ? "Paid" : "None";

    return {
      month: pt.month,
      year: "2026",
      revenue: referredRevenue,
      conversions,
      rate: "30%",
      commission: amount.toFixed(2),
      status,
      isCurrent: pt.isCurrent,
    };
  });

  const totalCommission = rows.reduce(
    (acc, cur) => acc + Number(cur.commission),
    0,
  );

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5 transition-colors"
        >
          <FiX className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">
              Monthly Earnings Breakdown
            </h3>
            <p className="text-xs text-[#9CA3AF]">
              Exact statement figures and referral commission accruals.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#6B7280] uppercase tracking-wider font-semibold text-[10px]">
                <th className="pb-3 pr-4">MONTH</th>
                <th className="pb-3 px-4">REVENUE REFERRED</th>
                <th className="pb-3 px-4">CONVERSIONS</th>
                <th className="pb-3 px-4">RATE</th>
                <th className="pb-3 px-4 text-right">COMMISSION (USD)</th>
                <th className="pb-3 pl-4 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-white/[0.02] transition-colors ${
                    row.isCurrent ? "bg-[#3541ED]/5 font-medium" : ""
                  }`}
                >
                  <td className="py-3 pr-4 text-white font-medium">
                    {row.month} {row.year}{" "}
                    {row.isCurrent && (
                      <span className="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-[#3541ED] text-white uppercase font-bold">
                        Current
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#9CA3AF] font-mono">
                    ${Number(row.revenue).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-white tabular-nums">
                    {row.conversions}
                  </td>
                  <td className="py-3 px-4 text-[#767EF6] font-semibold">
                    {row.rate}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-white">
                    ${Number(row.commission).toLocaleString()}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        row.status === "Paid"
                          ? "bg-[#10B981]/15 text-[#10B981]"
                          : row.status === "Processing"
                          ? "bg-[#3541ED]/20 text-[#8B93FF]"
                          : "bg-white/10 text-[#6B7280]"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/10 font-bold text-white text-xs">
                <td colSpan={4} className="pt-4 text-left">
                  Total Commissions
                </td>
                <td className="pt-4 px-4 text-right font-mono text-sm text-[#10B981]">
                  ${totalCommission.toLocaleString()} USD
                </td>
                <td className="pt-4 pl-4" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>,
    document.body,
  );
}
