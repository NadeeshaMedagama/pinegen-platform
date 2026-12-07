"use client";

import React from "react";

export interface PricingPerPeriodLineProps {
  /** e.g. "$20" or "$0" */
  amountDollars: string;
  /** Localized period word, e.g. t("months") */
  periodLabel: string;
  variant?: "card" | "modal" | "compact";
  className?: string;
}

/**
 * First line: price only. Second line: "/" and period label together.
 * `dir="ltr"` keeps $ amounts readable in RTL locales.
 */
export function PricingPerPeriodLine({
  amountDollars,
  periodLabel,
  variant = "card",
  className = "",
}: PricingPerPeriodLineProps) {
  const styles =
    variant === "modal"
      ? {
          wrap: "flex justify-center items-end gap-0.5",
          amountRow:
            "text-4xl font-bold text-[#FCFAFA] leading-none inline-flex items-baseline",
          periodRow:
            "text-lg font-normal text-[#F5F5F5] leading-tight inline-flex items-baseline justify-center gap-0.5",
          slash: "opacity-90",
        }
      : variant === "compact"
        ? {
            wrap: "flex flex-col items-center gap-0.5",
            amountRow:
              "text-xs font-semibold text-[#F5F5F5] leading-none inline-flex items-baseline",
            periodRow:
              "text-[10px] font-normal text-[#F5F5F5] leading-tight inline-flex items-baseline justify-center gap-0.5",
            slash: "opacity-90",
          }
        : {
            wrap: "flex items-end justify-center gap-1",
            amountRow:
              "text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold text-[#FCFAFA] leading-none inline-flex items-baseline",
            periodRow:
              "text-base sm:text-lg font-normal text-[#F5F5F5] leading-tight inline-flex items-baseline justify-center gap-0.5",
            slash: "opacity-90",
          };

  return (
    <div className={`${styles.wrap} ${className}`} dir="ltr">
      <span className={styles.amountRow}>{amountDollars}</span>
      <span className={styles.periodRow}>
        <span className={styles.slash}>/</span>
        <span>{periodLabel}</span>
      </span>
    </div>
  );
}
