"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

import { useTranslations } from "next-intl";
import { m } from "framer-motion";
import ROUTES from "lib/routes";
import {
  type GuestOrSlot,
  isPricingCandidateCurrent,
  isPricingCandidateDisabled,
} from "@/lib/pricingPlanRules";
import { isPricingPlanAvailable } from "@/app/lib/centralizedPricingPlans";
import { usePricingCms } from "@/app/contexts/PricingCmsContext";
import { cmsArrayFromKeyedMap } from "@/lib/cms/normalize-cms-payload";
import { CircleCheck } from "lucide-react";

type ComparisonPlan = "hobby" | "pro" | "business" | "enterprise";

type ComparisonRow = {
  key: string;
  feature: string;
  hobby: string;
  pro: string;
  business: string;
  enterprise: string;
  comingSoon?: boolean;
  sectionHeader?: boolean;
};

function renderCheckCell(value: string) {
  const v = value?.trim().toLowerCase();
  if (v === "yes" || v === "y") {
    return (
      <div className="inline-flex items-center w-5 h-5 text-white justify-center">
        <CircleCheck />
      </div>
    );
  }
  if (v === "no" || v === "n" || v === "–" || v === "-") {
    return <span className="text-[#FCFAFA]">–</span>;
  }
  return <span className="text-[#FCFAFA]">{value}</span>;
}

export default function ComparisionTable({
  className = "py-10 sm:py-20 px-4 sm:px-6 md:px-8  lg:pl-[70px] lg:pr-[60px] mx-auto",
  initiateCheckout,
  subscriptionSlot,
  isYearly,
  comparisonDefaultPlan,
}: {
  className?: string;
  /** Same slot as pricing cards (`getUserSubscriptionSlot`). */
  subscriptionSlot: GuestOrSlot;
  /** Monthly / annual toggle - must match pricing plan cards. */
  isYearly: boolean;
  /** Default column when the user’s package becomes known (e.g. after login). */
  comparisonDefaultPlan: ComparisonPlan;
  initiateCheckout: (plan: ComparisonPlan) => void;
}) {
  const t = useTranslations("Pricing");
  const cms = usePricingCms();
  const comparisonTitle =
    cms?.pricingComparisonTitle?.trim() || t("comparison.title");
  const comparisonSubtitle =
    cms?.pricingComparisonSubtitle?.trim() || t("comparison.subtitle");
  const usageAccessLabel =
    cms?.pricingComparisonUsageAccessLabel?.trim() ||
    t("comparison.sections.usageAccess");
  const plans = useMemo(
    () =>
      [
        {
          id: "hobby",
          label: t("plans.hobby.name"),
          btn: t("plans.hobby.getStartedComparisionTable"),
        },
        {
          id: "pro",
          label: t("plans.pro.name"),
          btn: t("plans.pro.getStarted"),
        },
        {
          id: "business",
          label: t("plans.business.name"),
          btn: t("plans.business.getStarted"),
        },
        {
          id: "enterprise",
          label: t("plans.enterprise.name"),
          btn: t("plans.enterprise.getStarted"),
        },
      ] as const,
    [t],
  );
  const [selectedComparisonPlan, setSelectedComparisonPlan] =
    useState<ComparisonPlan>(comparisonDefaultPlan);

  const visiblePlans = useMemo(
    () => plans.filter((p) => isPricingPlanAvailable(p.id)),
    [plans],
  );

  const visiblePlanIds = useMemo(
    () => visiblePlans.map((p) => p.id),
    [visiblePlans],
  );

  const numberOfVisiblePlans = visiblePlanIds.length || 1;

  const gridColumnKey = Math.max(1, Math.min(4, numberOfVisiblePlans));

  useEffect(() => {
    setSelectedComparisonPlan(comparisonDefaultPlan);
  }, [comparisonDefaultPlan]);

  useEffect(() => {
    if (visiblePlanIds.includes(selectedComparisonPlan)) return;
    const fallback =
      (comparisonDefaultPlan &&
        visiblePlanIds.includes(comparisonDefaultPlan) &&
        comparisonDefaultPlan) ||
      visiblePlanIds[0] ||
      "hobby";
    setSelectedComparisonPlan(fallback);
  }, [visiblePlanIds, comparisonDefaultPlan, selectedComparisonPlan]);

  // paymentMethods
  const defaultComparisonRows = useMemo<ComparisonRow[]>(() => {
    return [
      {
        // Title
        key: "usageAccessHeader",
        feature: usageAccessLabel,
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },

      {
        key: "creditsPerMonth",
        feature: t("comparison.rows.creditsPerMonth"),
        hobby: "5",
        pro: "50",
        business: "200",
        enterprise: "2500",
      },
      {
        key: "extraCreditsPurchase",
        feature: t("comparison.rows.extraCreditsPurchase"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        key: "multiLanguageInterface",
        feature: t("comparison.rows.multiLanguageInterface"),
        hobby: "y",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        // Title
        key: "aiGenerationHeader",
        feature: t("comparison.sections.aiGenerationFeatures"),
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },
      {
        key: "aiChatRefinement",
        feature: t("comparison.rows.aiChatRefinement"),
        hobby: "y",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        // Title
        key: "strategyLogicHeader",
        feature: t("comparison.sections.strategyBuildingLogic"),
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },
      {
        key: "multiIndicatorSupport",
        feature: t("comparison.rows.multiIndicatorSupport"),
        hobby: "y",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        key: "multiTimeframeLogic",
        feature: t("comparison.rows.multiTimeframeLogic"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        key: "riskManagement",
        feature: t("comparison.rows.riskManagement"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        key: "templatesAccess",
        feature: t("comparison.rows.templatesAccess"),
        hobby: t("comparison.rows.limited"),
        pro: t("comparison.rows.unlimited"),
        business: t("comparison.rows.unlimited"),
        enterprise: t("comparison.rows.unlimited"),
      },
      {
        // Title
        key: "workspaceHeader",
        feature: t("comparison.sections.workspaceManagement"),
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },
      {
        key: "conversationThreads",
        feature: t("comparison.rows.conversationThreads"),
        hobby: "1",
        pro: "5",
        business: "20",
        enterprise: t("comparison.rows.unlimited"),
      },
      {
        key: "scriptSavingManagement",
        feature: t("comparison.rows.scriptSavingManagement"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        // Title
        key: "testingHeader",
        feature: t("comparison.sections.testingOptimizationAnalysis"),
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },
      {
        key: "backtestingPreview",
        feature: t("comparison.rows.backtestingPreview"),
        hobby: t("comparison.rows.limited"),
        pro: t("comparison.rows.unlimited"),
        business: t("comparison.rows.unlimited"),
        enterprise: t("comparison.rows.unlimited"),
      },
      {
        key: "codeExplanationDebugging",
        feature: t("comparison.rows.codeExplanationDebugging"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
      {
        // Title
        key: "supportHeader",
        feature: t("comparison.sections.supportAccountServices"),
        hobby: "",
        pro: "",
        business: "",
        enterprise: "",
        sectionHeader: true,
      },
      {
        key: "supportLevel",
        feature: t("comparison.rows.supportLevel"),
        hobby: t("comparison.rows.limited"),
        pro: t("comparison.rows.unlimited"),
        business: t("comparison.rows.priorityUnlimited"),
        enterprise: t("comparison.rows.bestPrioritySupport"),
      },
      {
        key: "dedicatedAccountManager",
        feature: t("comparison.rows.dedicatedAccountManager"),
        hobby: "n",
        pro: "y",
        business: "y",
        enterprise: "y",
      },
    ];
  }, [t, usageAccessLabel]);

  const comparisonRows = useMemo<ComparisonRow[]>(() => {
    const cmsRows = cmsArrayFromKeyedMap<{
      label?: string;
      feature?: string;
      values?: string[];
      hobby?: string;
      pro?: string;
      business?: string;
      enterprise?: string;
      sectionHeader?: boolean;
      comingSoon?: boolean;
    }>(cms?.comparisonRows);
    if (!cmsRows.length) return defaultComparisonRows;
    return cmsRows.map((r, i) => {
      const vals = Array.isArray(r.values) ? r.values : [];
      return {
        key: `cms-${i}`,
        feature: r.label ?? r.feature ?? "",
        hobby: r.hobby ?? vals[0] ?? "",
        pro: r.pro ?? vals[1] ?? "",
        business: r.business ?? vals[2] ?? "",
        enterprise: r.enterprise ?? vals[3] ?? "",
        sectionHeader: Boolean(r.sectionHeader),
        comingSoon: Boolean(r.comingSoon),
      };
    });
  }, [cms?.comparisonRows, defaultComparisonRows]);

  const scrollRef = useRef<HTMLDivElement>(null);

  const [canScroll, setCanScroll] = useState(false);
  const [isPastStart, setIsPastStart] = useState(false);
  const [isAtEnd, setIsAtEnd] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;

    const maxScroll = el.scrollWidth - el.clientWidth;

    const can = maxScroll > 1;
    const pastStart = el.scrollLeft > 2;
    const atEnd = el.scrollLeft >= maxScroll - 2;

    setCanScroll(can);
    setIsPastStart(pastStart);
    setIsAtEnd(atEnd);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScroll();

    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);

    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  const shadowMode = useMemo(() => {
    if (!canScroll) return "none";

    const showLeft = isPastStart;
    const showRight = !isAtEnd;

    if (showLeft && showRight) return "both";
    if (showLeft && !showRight) return "left";
    if (!showLeft && showRight) return "right";

    return "none";
  }, [canScroll, isPastStart, isAtEnd]);

  const isPlanDisabled = (plan: ComparisonPlan) =>
    isPricingCandidateDisabled(subscriptionSlot, plan, isYearly);

  const isCurrentPlan = (plan: ComparisonPlan) =>
    isPricingCandidateCurrent(subscriptionSlot, plan, isYearly);

  const handlePlanCardClick = (plan: ComparisonPlan) => {
    if (!isPricingPlanAvailable(plan)) return;
    if (isCurrentPlan(plan)) {
      window.location.href = ROUTES.APP;
      return;
    }
    if (isPlanDisabled(plan)) return;
    initiateCheckout(plan);
  };

  const displayRows = useMemo<ComparisonRow[]>(() => {
    const isNoValue = (value: string | undefined) => {
      const v = (value ?? "").trim().toLowerCase();
      return v === "" || v === "n" || v === "no" || v === "–" || v === "-";
    };

    // Hide feature rows that are not available on ANY of the visible plans.
    const filtered = comparisonRows.filter((row) => {
      if (row.sectionHeader) return true;
      return visiblePlanIds.some((planId) => !isNoValue(row[planId]));
    });

    // Hide section headers that end up with zero visible feature rows.
    const pruned: ComparisonRow[] = [];
    let pendingHeader: ComparisonRow | null = null;
    let pendingHasFeatures = false;

    const flush = () => {
      if (pendingHeader && pendingHasFeatures) pruned.push(pendingHeader);
      pendingHeader = null;
      pendingHasFeatures = false;
    };

    for (const row of filtered) {
      if (row.sectionHeader) {
        flush();
        pendingHeader = row;
        pendingHasFeatures = false;
        continue;
      }

      pendingHasFeatures = true;
      if (pendingHeader) {
        pruned.push(pendingHeader);
        pendingHeader = null;
      }
      pruned.push(row);
    }

    return pruned;
  }, [comparisonRows, visiblePlanIds]);

  const colsMap = {
    1: "grid-cols-[1.25fr_1fr] xl:grid-cols-[2.5fr_1fr] lg:[1.5fr_1fr] ",
    2: "grid-cols-[1.25fr_1fr_1fr] xl:grid-cols-[2.5fr_1fr_1fr] lg:[1.5fr_1fr_1fr] ",
    3: "grid-cols-[1.25fr_1fr_1fr_1fr] xl:grid-cols-[2.5fr_1fr_1fr_1fr] lg:[1.5fr_1fr_1fr_1fr] ",
    4: "grid-cols-[1.25fr_1fr_1fr_1fr_1fr] xl:grid-cols-[2.5fr_1fr_1fr_1fr_1fr] lg:[1.5fr_1fr_1fr_1fr_1fr]",
  };

  return (
    <section className={`${className}`}>
      <div className="text-center mb-6">
        <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#FCFAFA] mb-5">
          {comparisonTitle}
        </h3>
        <p className="md:text-[24px] text-[18px] text-[#F5F5F5] pb-5">
          {comparisonSubtitle}
        </p>
      </div>

      {/* Desktop: pinned header + 4-column grid */}
      <div className="relative hidden lg:block w-full">
        <div className="!min-w-full">
          <div className="bg-[#191919] py-2 sticky top-[80px]">
            <div className={`grid ${colsMap[gridColumnKey]} gap-2`}>
              <div />
              {visiblePlans.map((p) => (
                <div key={p.id} className="flex flex-col items-center gap-3">
                  <p className="text-[18px] lg:text-[24px] !leading-10 font-semibold text-[#FCFAFA]">
                    {p.label}
                  </p>
                  <button
                    type="button"
                    disabled={isPlanDisabled(p.id)}
                    onClick={() => handlePlanCardClick(p.id)}
                    className={`py-2 px-4 rounded-full text-[14px] lg:text-[18px] font-medium transition-opacity whitespace-nowrap ${isPlanDisabled(p.id)
                      ? "bg-[#2f2f2f] text-[#888]"
                      : isCurrentPlan(p.id)
                        ? "bg-white text-black hover:opacity-90"
                        : "bg-[#3541ED] text-[#FCFAFA] hover:opacity-90"
                      }`}
                  >
                    {isCurrentPlan(p.id) ? t("currentPlan") : p.btn}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col">
            {displayRows.map((row, index) => {
              if (row.sectionHeader) {
                return (
                  <div
                    key={row.key}
                    className={`${index == 0 ? "pt-8" : "pt-20"} 
                  pb-4 grid ${colsMap[gridColumnKey]}`}
                  >
                    <h3 className="text-[18px] lg:text-[24px] !leading-10 font-semibold text-[#C8CAF4] pl-6">
                      {row.feature}
                    </h3>
                    {Array.from({ length: numberOfVisiblePlans }).map(
                      (_, i) => (
                        <div key={i} />
                      ),
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={row.key}
                  className={`grid ${colsMap[gridColumnKey]} items-center border-b
                     border-white/5 py-5 text-[14px] lg:text-[18px] !leading-[28px] gap-2`}
                >
                  {/**hover:bg-white/5 */}
                  <div className="flex items-center justify-start gap-1">
                    <h6 className="text-[14px] lg:text-[18px] !leading-[28px] font-medium text-[#FCFAFA] pl-6">
                      {row.feature}
                    </h6>
                  </div>

                  {visiblePlanIds.map((planId) => (
                    <div
                      key={planId}
                      className="flex flex-col items-center text-center"
                    >
                      {renderCheckCell(row[planId])}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile/tablet: one selected plan column + bottom sticky selector */}
      <div className="relative lg:hidden w-full">
        {/* Table Rows */}
        <div className="grid grid-cols-1">
          {displayRows.map((row, index) => {
            if (row.sectionHeader) {
              return (
                <div
                  key={row.key}
                  className={`${index === 0 ? "pt-2" : "pt-10"} px-3`}
                >
                  <h3 className="text-[18px] leading-7 font-semibold text-[#C8CAF4]">
                    {row.feature}
                  </h3>
                </div>
              );
            }

            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 text-white border-b border-white/5 py-3 px-3"
              >
                <div className="flex items-center gap-2">
                  <h6 className="text-[14px] leading-6">{row.feature}</h6>
                </div>

                <div className="shrink-0 text-right">
                  {renderCheckCell(row[selectedComparisonPlan] || " ")}
                </div>
              </div>
            );
          })}
        </div>

        {/* Plan Selector with Get Started CTA as bottom tab bar (sticky) */}
        <div className="sticky bottom-0 z-50 bg-[#191919] py-3">
          <div className="relative overflow-hidden">
            {/* LEFT SHADOW */}
            <m.div
              initial={false}
              animate={{
                opacity: shadowMode === "left" || shadowMode === "both" ? 1 : 0,
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="pointer-events-none absolute left-0 top-0 h-full w-12 bg-gradient-to-r from-[#191919] to-transparent"
            />

            {/* RIGHT SHADOW */}
            <m.div
              initial={false}
              animate={{
                opacity:
                  shadowMode === "right" || shadowMode === "both" ? 1 : 0,
              }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="pointer-events-none absolute right-0 top-0 h-full w-12 bg-gradient-to-l from-[#191919] to-transparent"
            />

            {/* SCROLL AREA */}
            <div className="overflow-x-auto no-scrollbar" ref={scrollRef}>
              <div className="w-fit min-w-full flex items-center justify-between bg-[#2f2f2f] mb-3 rounded-full py-2 px-2">
                {visiblePlans.map((plan) => {
                  const active = selectedComparisonPlan === plan.id;

                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedComparisonPlan(plan.id)}
                      className={`px-4 py-1.5 rounded-full text-[14px] font-semibold transition-all whitespace-nowrap
                      ${active ? "bg-[#3541ed] text-white" : "bg-transparent text-white/80 hover:bg-white/10"}`}
                    >
                      {plan.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CTA */}
          <button
            type="button"
            disabled={isPlanDisabled(selectedComparisonPlan)}
            onClick={() => handlePlanCardClick(selectedComparisonPlan)}
            className={`w-full py-2.5 px-4 rounded-full text-[14px] font-medium transition-opacity ${isPlanDisabled(selectedComparisonPlan)
              ? "bg-[#2f2f2f] text-[#888]"
              : isCurrentPlan(selectedComparisonPlan)
                ? "bg-white text-black hover:opacity-90"
                : "bg-[#3541ED] text-[#FCFAFA] hover:opacity-90"
              }`}
          >
            {isCurrentPlan(selectedComparisonPlan)
              ? t("currentPlan")
              : visiblePlans.find((plan) => plan.id === selectedComparisonPlan)
                ?.btn || t("plans.hobby.getStarted")}
          </button>
        </div>
      </div>
    </section>
  );
}
