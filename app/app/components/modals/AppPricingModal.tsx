"use client";
import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  BadgeAlert,
  NotepadText,
  ExternalLink,
  GemIcon,
  BriefcaseBusinessIcon,
  RocketIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { ROUTES } from "@/lib/routes";
import {
  ENTERPRISE_APP_MODAL_EXTRA_FEATURES,
  ENTERPRISE_APP_MODAL_SUMMARY_FEATURES,
  ENTERPRISE_PRICING_CONFIG,
} from "@/config/enterprise-pricing";
import { isPricingPlanAvailable } from "@/app/lib/centralizedPricingPlans";
import {
  getUserSubscriptionSlot,
  isPricingCandidateCurrent,
  isPricingCandidateDisabled,
  type PlanKey,
} from "@/lib/pricingPlanRules";
import { appPricingModalPlanCtaClasses } from "@/lib/pricingPlanCta";
import { PricingPerPeriodLine } from "app/components/pricing/PricingPerPeriodLine";

type PaidPlanKey = Extract<PlanKey, "pro" | "business" | "enterprise">;

export interface PricingData {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
  enterpriseMonthly: number;
  enterpriseYearly: number;
}

export const DEFAULT_PRICING: PricingData = {
  proMonthly: 20,
  proYearly: 192,
  businessMonthly: 55,
  businessYearly: 528,
  enterpriseMonthly: ENTERPRISE_PRICING_CONFIG.monthly,
  enterpriseYearly: ENTERPRISE_PRICING_CONFIG.yearly,
};

interface AppPricingModalProps {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  userEmail: string;
  isLoggedIn: boolean;
  apiUrl: string;
  onPlanSelected?: (
    plan: "pro" | "business" | "enterprise",
    billingType: "monthly" | "yearly",
    email: string,
  ) => void;
}

function PlanCheck({
  color = "blue",
  comingSoon = false,
}: {
  color?: "blue" | "purple" | "emerald";
  comingSoon?: boolean;
}) {
  if (comingSoon) {
    return (
      <span className="w-3.5 h-3.5 rounded-full bg-zinc-800 text-zinc-500 flex items-center justify-center flex-shrink-0 mr-2 mt-0.5 text-[9px]">
        &bull;
      </span>
    );
  }
  const bgClass =
    color === "emerald"
      ? "bg-emerald-500/15 text-emerald-400"
      : color === "purple"
        ? "bg-purple-500/15 text-purple-400"
        : "bg-blue-500/15 text-[#60a5fa]";

  return (
    <span
      className={`w-3.5 h-3.5 rounded-full ${bgClass} flex items-center justify-center flex-shrink-0 mr-2 mt-0.5`}
    >
      <svg className="w-2 h-2" viewBox="0 0 12 10" fill="none">
        <path
          d="M1.5 5.2L4.3 8L10.5 1.8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export const AppPricingModal = ({
  showModal,
  setShowModal,
  userEmail,
  isLoggedIn,
  apiUrl,
  onPlanSelected,
}: AppPricingModalProps) => {
  const t = useTranslations("Pricing");
  const [isYearly, setIsYearly] = useState(false);
  const [billingType, setBillingType] = useState<"yearly" | "monthly" | null>(
    null,
  );
  const [pricing, setPricing] = useState<PricingData>(DEFAULT_PRICING);
  const [isPricingLoaded, setIsPricingLoaded] = useState(false);
  const [userPackage, setUserPackage] = useState<
    "hobby" | "pro" | "business" | "enterprise" | null
  >(null);
  const [isLoadingUserData, setIsLoadingUserData] = useState(true);
  const [showProFeatures, setShowProFeatures] = useState(false);
  const [showBusinessFeatures, setShowBusinessFeatures] = useState(false);
  const [showEnterpriseFeatures, setShowEnterpriseFeatures] = useState(false);

  // Fetch pricing and user data when modal opens
  useEffect(() => {
    if (showModal) {
      
      fetchPricing();
      fetchUserData();
      setShowProFeatures(false);
      setShowBusinessFeatures(false);
      setShowEnterpriseFeatures(false);
    }
  }, [showModal, userEmail]);

  // Fetch pricing from API
  const fetchPricing = async () => {
    try {
      const response = await fetch("/api/pricing", {
        method: "GET",
        cache: "no-store",
      });
      const data = await response.json();

      if (data.success && data.pricing) {
        setPricing(data.pricing);
      }
      setIsPricingLoaded(true);
    } catch (error) {
      console.error("Error fetching pricing:", error);
      setIsPricingLoaded(true);
    }
  };

  // Fetch user package data
  const fetchUserData = async () => {
    if (!isLoggedIn || !userEmail) {
      setIsLoadingUserData(false);
      setUserPackage("hobby");
      return;
    }

    try {
      const pkgRes = await fetch(
        `${apiUrl}/user-packages?email=${encodeURIComponent(userEmail)}`,
        { cache: "no-store" },
      );

      if (pkgRes.ok) {
        const json = await pkgRes.json();
        const pkg = json?.data ?? json ?? null;
        const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();

        if (plan === "pro" || plan === "business" || plan === "enterprise") {
          setUserPackage(plan);
        } else {
          setUserPackage("hobby");
        }

        // Set billing type based on user's current subscription
        if (pkg?.billingType === "yearly") {
          setBillingType("yearly");
          setIsYearly(true);
        } else {
          setBillingType("monthly");
          setIsYearly(false);
        }
      } else {
        setUserPackage("hobby");
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
      setUserPackage("hobby");
    } finally {
      setIsLoadingUserData(false);
    }
  };

  const subscriptionSlot = getUserSubscriptionSlot(
    isLoggedIn,
    userPackage,
    billingType ?? "monthly",
  );

  const isCurrentPlan = (plan: PaidPlanKey) =>
    isPricingCandidateCurrent(subscriptionSlot, plan, isYearly);

  /** Subscription / downgrade rules only - globally disabled tiers are not rendered. */
  const isPlanDisabled = (plan: PaidPlanKey) =>
    isPricingCandidateDisabled(subscriptionSlot, plan, isYearly);

  const visiblePaidPlanKeys = useMemo(
    () =>
      (["pro", "business", "enterprise"] as const).filter((id) =>
        isPricingPlanAvailable(id),
      ),
    [],
  );

  const paidPlansGridClass =
    visiblePaidPlanKeys.length <= 1
      ? "grid grid-cols-1 md:grid-cols-1 gap-6 max-w-md mx-auto"
      : visiblePaidPlanKeys.length === 2
        ? "grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
        : "grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto";

  // Handle plan selection
  const handlePlanClick = (plan: PaidPlanKey) => {
    if (!isPricingPlanAvailable(plan)) return;
    if (isPlanDisabled(plan)) return;

    if (isCurrentPlan(plan)) {
      setShowModal(false);
      if (typeof window !== "undefined") {
        window.location.href = ROUTES.APP;
      }
      return;
    }

    if (plan === "enterprise") {
      const billing = isYearly ? "yearly" : "monthly";
      
      setShowModal(false);
      onPlanSelected?.("enterprise", billing, userEmail);
      return;
    }

    const billing = isYearly ? "yearly" : "monthly";
    
    onPlanSelected?.(plan, billing, userEmail);
  };

  // Get button text
  const getButtonText = (plan: PaidPlanKey) => {
    if (isLoggedIn && isCurrentPlan(plan)) {
      return t("currentPlan");
    }
    if (plan === "enterprise") {
      return t("plans.enterprise.getStarted");
    }
    return t(`plans.${plan}.getStarted`);
  };

  // Get plan display name
  const getPlanDisplayName = () => {
    if (userPackage === "hobby") return "Basic - Free";
    if (userPackage === "pro") return "Pro";
    if (userPackage === "business") return "Business";
    if (userPackage === "enterprise") return "Enterprise";
    return "Basic - Free";
  };

  if (!showModal) return null;

  return (
    <AnimatePresence>
      <motion.div
        data-pricing-modal="true"
        data-modal="true"
        className="fixed inset-0 min-h-[100dvh] bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100200] p-4 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setShowModal(false)}
      >
        <motion.div
          className="bg-[#0f1219] rounded-[20px] relative flex flex-col w-full sm:max-w-4xl max-h-[90dvh] border border-[#222836] shadow-2xl shadow-black/80 overflow-hidden"
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative px-6 py-4 sm:px-8 sm:py-5 border-b border-[#1f2533] bg-[#0c0f15]/50 flex items-center justify-between flex-shrink-0">
            <div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Pricing Plans
              </h2>
              <p className="text-xs text-[#8e95a2] mt-0.5">
                Choose your plan to unlock more generations and advanced features
              </p>
            </div>
            <button
              onClick={() => setShowModal(false)}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          <div
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-5 sm:p-7 overscroll-contain"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            {/* Pricing Toggle */}
            <div className="flex justify-center mb-6">
              <div className="bg-[#0c0f15] rounded-full p-1 inline-flex border border-[#222836]">
                <button
                  className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    !isYearly
                      ? "bg-[#1e2738] text-white border border-[#3b82f6]/40 shadow-sm"
                      : "text-[#8e95a2] hover:text-white"
                  }`}
                  onClick={() => setIsYearly(false)}
                >
                  Monthly
                </button>
                <button
                  className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isYearly
                      ? "bg-[#1e2738] text-white border border-[#3b82f6]/40 shadow-sm"
                      : "text-[#8e95a2] hover:text-white"
                  }`}
                  onClick={() => setIsYearly(true)}
                >
                  <span>{t("toggle.yearly")}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                    {t("toggle.save")}
                  </span>
                </button>
              </div>
            </div>

            {/* Pricing Cards */}
            <div className={paidPlansGridClass}>
              {/* Pro Plan */}
              {isPricingPlanAvailable("pro") ? (
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0 }}
                >
                  <div
                    className={`relative rounded-[16px] bg-[#141822] border border-[#222836] hover:border-[#2f394d] p-5 sm:p-6 h-full flex flex-col transition-all shadow-lg ${isPlanDisabled("pro") ? "opacity-80" : ""}`}
                  >
                    {/* Header */}
                    <div className="mb-4">
                      <div className="flex items-center gap-3 mb-1.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[#60a5fa] flex items-center justify-center flex-shrink-0">
                          <GemIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-white tracking-tight">
                            {t("plans.pro.name")}
                          </h3>
                          <p className="text-[#60a5fa] text-xs font-medium truncate">
                            {t("plans.pro.forActiveTraders")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="mb-4 text-center">
                      {isPricingLoaded ? (
                        <>
                          <div className="mb-1">
                            <PricingPerPeriodLine
                              variant="modal"
                              amountDollars={
                                isYearly
                                  ? `$ ${(pricing.proYearly / 12).toFixed(0)}`
                                  : `$ ${pricing.proMonthly.toFixed(0)}`
                              }
                              periodLabel={t("months")}
                            />
                          </div>
                          {isYearly && (
                            <p className="text-xs text-[#8e95a2]">
                              $ {pricing.proYearly.toFixed(0)} billed annually
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#3b82f6]"></div>
                        </div>
                      )}
                      <p className="text-[#8e95a2] text-xs mt-2 min-h-[36px] leading-relaxed">
                        {t("plans.pro.modalDescription")}
                      </p>
                    </div>

                    {/* Features */}
                    <div className="mb-6 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-3">
                        What&apos;s included
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-start text-xs text-[#d1d5db]">
                          <PlanCheck color="blue" />
                          <span>50 Credits / month</span>
                        </div>
                        <div className="flex items-start text-xs text-[#d1d5db]">
                          <PlanCheck color="blue" />
                          <span>5 Conversation Threads</span>
                        </div>

                        <AnimatePresence>
                          {showProFeatures && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{
                                duration: 0.3,
                                ease: [0.4, 0, 0.2, 1],
                              }}
                              className="space-y-2 overflow-hidden"
                            >
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="blue" />
                                <span>Advanced templates</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="blue" />
                                <span>Script saving</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="blue" />
                                <span>Backtesting & debugging</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="blue" />
                                <span>Priority support</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="blue" />
                                <span>Extra credits available</span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        onClick={() => setShowProFeatures(!showProFeatures)}
                        className="text-xs mt-3.5 text-left font-medium text-[#60a5fa] hover:text-[#93c5fd] transition-colors inline-flex items-center gap-1"
                      >
                        {showProFeatures ? (
                          <span>See less</span>
                        ) : (
                          <span>5+ more pro features included</span>
                        )}
                      </button>
                    </div>

                    {/* Button */}
                    <button
                      onClick={() => handlePlanClick("pro")}
                      disabled={isPlanDisabled("pro")}
                      className={appPricingModalPlanCtaClasses({
                        disabled: isPlanDisabled("pro"),
                        variant:
                          isLoggedIn && isCurrentPlan("pro")
                            ? "currentPlan"
                            : "primary",
                      })}
                    >
                      {getButtonText("pro")}
                    </button>
                  </div>
                </motion.div>
              ) : null}

              {/* Business Plan */}
              {isPricingPlanAvailable("business") ? (
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 }}
                >
                  <div
                    className={`relative rounded-[16px] bg-[#141822] border border-[#222836] hover:border-[#2f394d] p-5 sm:p-6 h-full flex flex-col transition-all shadow-lg ${isPlanDisabled("business") ? "opacity-80" : ""}`}
                  >
                    {/* Header */}
                    <div className="mb-4">
                      <div className="flex items-center gap-3 mb-1.5">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center flex-shrink-0">
                          <BriefcaseBusinessIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-white tracking-tight">
                            {t("plans.business.name")}
                          </h3>
                          <p className="text-purple-400 text-xs font-medium truncate">
                            {t("plans.business.forTradingTeams")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="mb-4 text-center">
                      {isPricingLoaded ? (
                        <>
                          <div className="mb-1">
                            <PricingPerPeriodLine
                              variant="modal"
                              amountDollars={
                                isYearly
                                  ? `$ ${(pricing.businessYearly / 12).toFixed(0)}`
                                  : `$ ${pricing.businessMonthly.toFixed(0)}`
                              }
                              periodLabel={t("months")}
                            />
                          </div>
                          {isYearly && (
                            <p className="text-xs text-[#8e95a2]">
                              $ {pricing.businessYearly.toFixed(0)} billed annually
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500"></div>
                        </div>
                      )}
                      <p className="text-[#8e95a2] text-xs mt-2 min-h-[36px] leading-relaxed">
                        {t("plans.business.modalDescription")}
                      </p>
                    </div>

                    {/* Features */}
                    <div className="mb-6 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-3">
                        What&apos;s included
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-start text-xs text-[#d1d5db]">
                          <PlanCheck color="purple" />
                          <span>500 Credits / month</span>
                        </div>
                        <div className="flex items-start text-xs text-[#d1d5db]">
                          <PlanCheck color="purple" />
                          <span>20 Conversation Threads</span>
                        </div>

                        <AnimatePresence>
                          {showBusinessFeatures && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{
                                duration: 0.3,
                                ease: [0.4, 0, 0.2, 1],
                              }}
                              className="space-y-2 overflow-hidden"
                            >
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Full library + collaboration</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Unlimited script saving</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Full backtesting & debugging</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Team collaboration</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Dedicated account manager</span>
                              </div>
                              <div className="flex items-start text-xs text-[#d1d5db]">
                                <PlanCheck color="purple" />
                                <span>Extra credits available</span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <button
                        onClick={() =>
                          setShowBusinessFeatures(!showBusinessFeatures)
                        }
                        className="text-xs mt-3.5 text-left font-medium text-purple-400 hover:text-purple-300 transition-colors inline-flex items-center gap-1"
                      >
                        {showBusinessFeatures ? (
                          <span>See less</span>
                        ) : (
                          <span>7+ more business features included</span>
                        )}
                      </button>
                    </div>

                    {/* Button */}
                    <button
                      onClick={() => handlePlanClick("business")}
                      disabled={isPlanDisabled("business")}
                      className={appPricingModalPlanCtaClasses({
                        disabled: isPlanDisabled("business"),
                        variant:
                          isLoggedIn && isCurrentPlan("business")
                            ? "currentPlan"
                            : "primary",
                      })}
                    >
                      {getButtonText("business")}
                    </button>
                  </div>
                </motion.div>
              ) : null}

              {/* Enterprise Plan */}
              {isPricingPlanAvailable("enterprise") ? (
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.16 }}
                >
                  <div
                    className={`relative rounded-[16px] bg-[#141822] border border-[#1b3a2a] hover:border-[#24523b] p-5 sm:p-6 h-full flex flex-col transition-all shadow-lg ${isPlanDisabled("enterprise") ? "opacity-80" : ""}`}
                  >
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-950/90 text-emerald-400 text-center px-3 py-0.5 rounded-full text-[10px] font-semibold border border-emerald-500/40 uppercase tracking-wider">
                      New
                    </div>

                    {/* Header */}
                    <div className="mb-4">
                      <div className="flex items-center gap-3 mb-1.5">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                          <RocketIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-bold text-white tracking-tight">
                            {t("plans.enterprise.name")}
                          </h3>
                          <p className="text-emerald-400 text-xs font-medium truncate">
                            {t("plans.enterprise.forInstitutions")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="mb-4 text-center">
                      {isPricingLoaded ? (
                        <>
                          <div className="mb-1">
                            <PricingPerPeriodLine
                              variant="modal"
                              amountDollars={
                                isYearly
                                  ? `$ ${(pricing.enterpriseYearly / 12).toFixed(0)}`
                                  : `$ ${pricing.enterpriseMonthly.toFixed(0)}`
                              }
                              periodLabel={t("months")}
                            />
                          </div>
                          {isYearly && (
                            <p className="text-xs text-[#8e95a2]">
                              $ {pricing.enterpriseYearly.toFixed(0)} billed annually
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="flex justify-center py-4">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-500"></div>
                        </div>
                      )}
                      <p className="text-[#8e95a2] text-xs mt-2 min-h-[36px] leading-relaxed">
                        {t("plans.enterprise.modalDescription")}
                      </p>
                    </div>

                    {/* Features */}
                    <div className="mb-6 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-3">
                        {t("plans.enterprise.whatsIncluded")}
                      </div>
                      <div className="space-y-2">
                        {ENTERPRISE_APP_MODAL_SUMMARY_FEATURES.map(
                          (feature) => {
                            const label = t(
                              `plans.enterprise.features.${feature.key}` as any,
                            );
                            if (feature.section) {
                              return (
                                <div key={feature.key} className="pt-1.5">
                                  <p className="text-white text-xs font-semibold">
                                    {label}
                                  </p>
                                </div>
                              );
                            }
                            return (
                              <div
                                key={feature.key}
                                className="flex items-start text-xs text-[#d1d5db]"
                              >
                                <PlanCheck color="emerald" comingSoon={feature.comingSoon} />
                                <span className="flex flex-wrap items-center gap-1.5">
                                  <span>{label}</span>
                                  {feature.comingSoon ? (
                                    <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-blue-300">
                                      {t("plans.enterprise.comingSoon")}
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                            );
                          },
                        )}

                        <AnimatePresence>
                          {showEnterpriseFeatures && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{
                                duration: 0.3,
                                ease: [0.4, 0, 0.2, 1],
                              }}
                              className="space-y-2 overflow-hidden"
                            >
                              {ENTERPRISE_APP_MODAL_EXTRA_FEATURES.map(
                                (feature) => {
                                  const label = t(
                                    `plans.enterprise.features.${feature.key}` as any,
                                  );
                                  if (feature.section) {
                                    return (
                                      <div key={feature.key} className="pt-1.5">
                                        <p className="text-white text-xs font-semibold">
                                          {label}
                                        </p>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div
                                      key={feature.key}
                                      className="flex items-start text-xs text-[#d1d5db]"
                                    >
                                      <PlanCheck color="emerald" comingSoon={feature.comingSoon} />
                                      <span className="flex flex-wrap items-center gap-1.5">
                                        <span>{label}</span>
                                        {feature.comingSoon ? (
                                          <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-wide text-blue-300">
                                            {t("plans.enterprise.comingSoon")}
                                          </span>
                                        ) : null}
                                      </span>
                                    </div>
                                  );
                                },
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {ENTERPRISE_APP_MODAL_EXTRA_FEATURES.length > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setShowEnterpriseFeatures(!showEnterpriseFeatures)
                          }
                          className="text-xs mt-3.5 text-left font-medium text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1"
                        >
                          {showEnterpriseFeatures ? (
                            <span>See less</span>
                          ) : (
                            <span>
                              {ENTERPRISE_APP_MODAL_EXTRA_FEATURES.length}+ more
                              enterprise features
                            </span>
                          )}
                        </button>
                      ) : null}
                    </div>

                    {/* Button */}
                    <button
                      onClick={() => handlePlanClick("enterprise")}
                      disabled={isPlanDisabled("enterprise")}
                      className={appPricingModalPlanCtaClasses({
                        disabled: isPlanDisabled("enterprise"),
                        variant:
                          isLoggedIn && isCurrentPlan("enterprise")
                            ? "currentPlan"
                            : "primary",
                      })}
                    >
                      {getButtonText("enterprise")}
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </div>

            {/* View full pricing details */}
            <div className="text-center mt-6">
              <a
                href="/pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#8e95a2] hover:text-[#60a5fa] transition-colors"
              >
                <span>View full pricing details</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
