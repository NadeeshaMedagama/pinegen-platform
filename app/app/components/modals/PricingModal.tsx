"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BadgeAlert, NotepadText } from "lucide-react";
import LandingCheck from "../../../components/LandingCheck";
import { FiX } from "react-icons/fi";
import { PricingEmailModal } from "./PricingEmailModal";
import { formatDate } from "../../utils/dateHelpers";
import getConfig from "@/app/utils/config";

import { useTranslations } from "next-intl";
import { PricingPerPeriodLine } from "app/components/pricing/PricingPerPeriodLine";

export interface PricingData {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
}

// Default pricing values as fallback
export const DEFAULT_PRICING = {
  proMonthly: 20,
  proYearly: 192,
  businessMonthly: 55,
  businessYearly: 528,
};

// Main Pricing Modal Component
export const PricingModal = ({
  showModal,
  setShowModal,
  userEmail,
  isLoggedIn,
  apiUrl,
  showExtraCreditsSection = false,
  onPlanSelected,
  onCreditPurchaseSelected,
}: {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  userEmail: string;
  isLoggedIn: boolean;
  apiUrl: string;
  showExtraCreditsSection?: boolean;
  onPlanSelected?: (
    plan: "pro" | "business",
    billingType: "monthly" | "yearly",
    email: string,
  ) => void;
  onCreditPurchaseSelected?: (
    amount: number,
    generations: number,
    email: string,
    packageType: string,
  ) => void;
}) => {
  const t = useTranslations("Pricing");
  const [isYearly, setIsYearly] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [email, setEmail] = useState(userEmail || "");
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<
    "hobby" | "pro" | "business" | null
  >(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [pricing, setPricing] = useState<PricingData>(DEFAULT_PRICING);
  const [isPricingLoaded, setIsPricingLoaded] = useState(false);
  const [userPackage, setUserPackage] = useState<
    "hobby" | "pro" | "business" | null
  >(null);
  const [isHobbyDisabled, setIsHobbyDisabled] = useState(false);
  const [aiCodeGenLimitReached, setAiCodeGenLimitReached] = useState(false);
  const [threadLimitReached, setThreadLimitReached] = useState(false);
  const [renewalDue, setRenewalDue] = useState(false);
  const [nextBillingDate, setNextBillingDate] = useState(null);
  const [showExtraGenModal, setShowExtraGenModal] = useState(false);
  const [extraGenAmount, setExtraGenAmount] = useState("");
  const [extraGenCalculated, setExtraGenCalculated] = useState(0);
  const [extraGenError, setExtraGenError] = useState("");
  const [extraGenLoading, setExtraGenLoading] = useState(false);
  const [billingType, setBillingType] = useState<"monthly" | "yearly" | null>(
    null,
  );
  const [autoRenewal, setAutoRenewal] = useState(false);
  const [showQuotaReset, setShowQuotaReset] = useState(false);
  const [showSubscriptionWarning, setShowSubscriptionWarning] = useState(false);
  const [numberOfAICodeGenerations, setNumberOfAICodeGenerations] = useState(0);
  const [baseAICodeGenLimit, setBaseAICodeGenLimit] = useState(0);
  const [subscriptionWarningMessage, setSubscriptionWarningMessage] =
    useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [selectedComparisonPlan, setSelectedComparisonPlan] = useState<
    "hobby" | "pro" | "business"
  >("hobby");

  // Fetch pricing and user data when modal opens
  useEffect(() => {
    if (showModal) {
      
      setEmail(userEmail);
      fetchUserData();
      fetchPricing();
    }
  }, [showModal, userEmail]);

  // Function to fetch pricing from API
  const fetchPricing = async () => {
    try {
      const response = await fetch("/api/pricing", {
        method: "GET",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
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

  // Fetch user data
  const fetchUserData = async () => {
    if (!isLoggedIn || !userEmail) return;

    try {
      const res = await fetch("/api/auth/user", { method: "GET" });
      if (res.ok) {
        const data = await res.json();
        if (data.user?.email) {
          const email = data.user.email;

          // Fetch user package type (client-side) using the provided pattern
          const pkgRes = await fetch(
            `${apiUrl}/user-packages?email=${encodeURIComponent(email)}`,
            { cache: "no-store" }, // avoid stale values
          );
          if (pkgRes.ok) {
            const json = await pkgRes.json();
            // handle found:false safely - try json.data first, then fall back to json directly
            const pkg = json?.data ?? json ?? null;
            const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();

            // Set user package and Basic disabled state based on fetched package
            if (plan === "pro" || plan === "business") {
              setUserPackage(plan);
              setSelectedPlan(plan);
              setIsHobbyDisabled(true);
            } else {
              setUserPackage("hobby");
              setSelectedPlan("hobby");
              setIsHobbyDisabled(false);
            }

            // Use the fetched package type for all calculations
            const packageType = plan;
            const aiCodeGenLimit =
              {
                hobby: 5,
                pro: 50,
                business: 500,
                enterprise: 2500,
                test: Number.MAX_SAFE_INTEGER,
              }[packageType] || 5;
            const threadLimit =
              {
                hobby: 1,
                pro: 5,
                business: 20,
                enterprise: Number.MAX_SAFE_INTEGER,
                test: Number.MAX_SAFE_INTEGER,
              }[packageType] || 1;
            setBaseAICodeGenLimit(aiCodeGenLimit);
            setNumberOfAICodeGenerations(pkg?.numberOfAICodeGenerations || 0);
            setAiCodeGenLimitReached(
              packageType !== "test" &&
                (pkg?.numberOfAICodeGenerations ?? 0) >= aiCodeGenLimit,
            );
            setThreadLimitReached(
              packageType !== "test" &&
                (pkg?.numberOfThreads ?? 0) >= threadLimit,
            );
            setBillingType(pkg?.billingType || "monthly");

            // Toggle pricing view to match user's active billingType
            if (pkg?.billingType === "yearly") {
              setIsYearly(true);
            } else {
              setIsYearly(false);
            }

            // Check for renewal due
            if (
              pkg?.activatedDate &&
              (packageType === "pro" || packageType === "business")
            ) {
              const activated = new Date(pkg.activatedDate);
              const billingType = pkg.billingType || "monthly";
              const nextBilling = new Date(activated);
              if (billingType === "yearly") {
                nextBilling.setFullYear(activated.getFullYear() + 1);
              } else {
                nextBilling.setMonth(activated.getMonth() + 1);
              }
              const now = new Date();
              setNextBillingDate(nextBilling);
              setRenewalDue(now >= nextBilling);
            } else {
              setRenewalDue(false);
              setNextBillingDate(null);
            }

            // also read flags off json.data or json
            if (pkg?.showQuotaResetNotification) {
              setShowQuotaReset(true);
              // Clear the flag in the backend (fire-and-forget)
              fetch(`${apiUrl}/user-packages/clear-quota-reset-notification`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
              });
            }
          }
        }
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
    }
  };

  // Handle continue button click in email modal
  const handleModalContinue = () => {
    setAttemptedSubmit(true);

    if (!email || !email.includes("@")) {
      setErrorMessage("Please enter a valid email address");
      return;
    }

    // If onPlanSelected callback is provided, skip payment method modal and go directly to checkout
    if (
      onPlanSelected &&
      selectedPlan &&
      (selectedPlan === "pro" || selectedPlan === "business")
    ) {
      const billing = isYearly ? "yearly" : "monthly";
      
      onPlanSelected(selectedPlan, billing, email);
      setShowEmailModal(false);
      setShowModal(false);
      return;
    }

    // Otherwise, use the old flow - proceed directly with card payment
    setShowEmailModal(false);
    // Proceed directly with card payment (only payment method available)
    if (selectedPlan === "pro") {
      handleProPlanClick();
    } else if (selectedPlan === "business") {
      handleBusinessPlanClick();
    }
  };

  // Function to initiate plan selection
  const initiateCheckout = (plan: "hobby" | "pro" | "business") => {
    setErrorMessage(null);
    setSelectedPlan(plan);

    // If Basic plan is selected (free plan), just close the modal
    if (plan === "hobby") {
      setShowModal(false);
      return;
    }

    // If onPlanSelected callback is provided, use it to open CheckoutModal directly
    // Skip payment method selection modal
    if (onPlanSelected && (plan === "pro" || plan === "business")) {
      const billing = isYearly ? "yearly" : "monthly";
      const emailValue = email || userEmail || "";

      // If not logged in, show email modal first
      if (!isLoggedIn && !emailValue) {
        setShowEmailModal(true);
        return;
      }

      // Directly open checkout modal with selected plan
      
      onPlanSelected(plan, billing, emailValue || userEmail);
      setShowModal(false);
      return;
    }

    // Otherwise, use the old flow (for backward compatibility)
    if (isLoggedIn) {
      // Proceed directly with card payment (only payment method available)
      if (plan === "pro") {
        handleProPlanClick();
      } else if (plan === "business") {
        handleBusinessPlanClick();
      }
    } else {
      setShowEmailModal(true);
    }
  };

  // Handle Pro Plan checkout
  const handleProPlanClick = async () => {
    try {
      setErrorMessage(null);

      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }

      setLoadingPlan("pro");

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productName: `Pro Plan (${isYearly ? "Annual" : "Monthly"})`,
          productPrice: isYearly ? pricing.proYearly : pricing.proMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          autoRenewal: autoRenewal,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.hasActiveSubscription) {
          setSubscriptionWarningMessage(errorData.error);
          setShowSubscriptionWarning(true);
          setLoadingPlan(null);
          return;
        }
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error("No checkout URL returned from checkout session");
      }
      window.location.assign(data.url);
    } catch (err) {
      console.error("Error:", err);
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  // Handle Business Plan checkout
  const handleBusinessPlanClick = async () => {
    try {
      setErrorMessage(null);

      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }

      setLoadingPlan("business");

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productName: `Business Plan (${isYearly ? "Annual" : "Monthly"})`,
          productPrice: isYearly
            ? pricing.businessYearly
            : pricing.businessMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          autoRenewal: autoRenewal,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.hasActiveSubscription) {
          setSubscriptionWarningMessage(errorData.error);
          setShowSubscriptionWarning(true);
          setLoadingPlan(null);
          return;
        }
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error("No checkout URL returned from checkout session");
      }
      window.location.assign(data.url);
    } catch (err) {
      console.error("Error:", err);
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  // Helper to get price per generation
  const getPricePerGen = () => {
    if (userPackage === "business") {
      return pricing.businessMonthly / 500;
    }
    if (userPackage === "pro") {
      return pricing.proMonthly / 50;
    }
    return 0;
  };

  const handleExtraGenAmountChange = (e) => {
    const value = e.target.value.replace(/[^0-9.]/g, "");
    setExtraGenAmount(value);
    const dollars = parseFloat(value);
    const pricePerGen = getPricePerGen();
    if (!isNaN(dollars) && dollars > 0 && pricePerGen > 0) {
      setExtraGenCalculated(Math.floor(dollars / pricePerGen));
    } else {
      setExtraGenCalculated(0);
    }
  };

  const handleBuyExtraGenerations = async () => {
    // If onCreditPurchaseSelected callback is provided, use it to open CheckoutModal
    if (onCreditPurchaseSelected && extraGenCalculated > 0 && extraGenAmount) {
      onCreditPurchaseSelected(
        parseFloat(extraGenAmount),
        extraGenCalculated,
        email || userEmail,
        userPackage || "pro",
      );
      setShowModal(false); // Close pricing modal
      setShowExtraGenModal(false); // Close extra gen modal
      return;
    }

    // Otherwise, use the old redirect flow (for backward compatibility)
    setExtraGenLoading(true);
    setExtraGenError("");
    try {
      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "extra-generations",
          email,
          amount: parseFloat(extraGenAmount),
          generations: extraGenCalculated,
          package: userPackage,
          origin: window.location.origin,
          autoRenewal: autoRenewal,
        }),
      });
      const data = await response.json();
      if (!data.url) throw new Error("No checkout URL returned");
      window.location.assign(data.url);
    } catch (e) {
      setExtraGenError((e as Error).message || "Failed to start payment.");
    }
    setExtraGenLoading(false);
  };

  if (!showModal) return null;

  return (
    <div
      className="fixed inset-0 min-h-[100dvh] bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100100] p-4 overflow-hidden"
      onClick={() => setShowModal(false)}
      data-modal="true"
    >
      <div
        className="bg-black/90 backdrop-blur-md text-white rounded-2xl sm:rounded-3xl relative flex flex-col w-full max-w-sm sm:max-w-2xl md:max-w-4xl lg:max-w-6xl xl:max-w-7xl max-h-[90dvh] border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Close Button */}
        <div className="flex items-center justify-between px-3 sm:px-6 py-3 border-b border-white/10 bg-black/90 backdrop-blur-md flex-shrink-0">
          <h2 className="text-lg sm:text-xl font-semibold text-white">
            Pricing Plans
          </h2>
          <button
            onClick={() => setShowModal(false)}
            className="text-gray-400 hover:text-white focus:outline-none transition-colors rounded-full w-8 h-8 flex items-center justify-center hover:bg-gray-800/50"
            aria-label="Close pricing modal"
          >
            <FiX size={20} />
          </button>
        </div>

        <div
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6 relative overscroll-contain"
          style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
        >
          {/* Quota Reset Notification */}
          {showQuotaReset && (
            <div className="mb-4 bg-green-600 text-white px-4 py-2 rounded flex items-center justify-between text-sm">
              <span>
                Your subscription has been renewed and your quota has been
                reset!
              </span>
              <button
                onClick={() => setShowQuotaReset(false)}
                className="ml-4 underline text-sm"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Pricing Toggle */}
          <div className="flex justify-center mb-6">
            <div className="bg-gradient-to-r from-[#000000] to-[#2A2B30] rounded-full p-1 inline-flex border border-[#767EF6]">
              <button
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                  !isYearly
                    ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                    : "text-[#F5F5F5] hover:text-[#767EF6]"
                }`}
                onClick={() => setIsYearly(false)}
              >
                MONTHLY
              </button>
              <button
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                  isYearly
                    ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                    : "text-[#F5F5F5] hover:text-[#767EF6]"
                }`}
                onClick={() => setIsYearly(true)}
              >
                YEARLY (SAVE 20%)
              </button>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {!isPricingLoaded ? (
              <>
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="relative rounded-xl bg-black/40 backdrop-blur-sm border border-gray-800 p-8 flex flex-col"
                  >
                    <div className="flex flex-col items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#767EF6]"></div>
                      <p className="mt-4 text-[#F5F5F5] text-sm">Loading...</p>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <>
                {/* Basic Plan */}
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 40, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.6,
                    delay: 0,
                    ease: "easeOut",
                  }}
                  viewport={{ once: false, amount: 0.3 }}
                >
                  <div className="relative rounded-[40px] bg-gradient-to-b from-[#303137] to-[#000000] p-8 h-full flex flex-col">
                    {/* Header with Icon and Plan Name */}
                    <div className="mb-6 min-h-[80px]">
                      <div className="flex items-start gap-3 mb-2">
                        <NotepadText className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />
                        <div>
                          <h3 className="text-3xl font-bold text-[#FCFAFA]">
                            Basic
                          </h3>
                          <p className="text-[#767EF6] text-sm mt-1">
                            For Beginners
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price - Centered */}
                    <div className="mb-4 text-center min-h-[120px]">
                      <div className="text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold text-[#FCFAFA] mb-2">
                        Free
                      </div>
                      <p className="text-[#F5F5F5] text-sm text-center">
                        Explore PineGen AI with basic features and limited AI
                        generations
                      </p>
                    </div>

                    {/* What's Included Section */}
                    <div className="mb-4">
                      <h4 className="text-[#FCFAFA] text-sm font-medium mb-3">
                        What's included:
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-white text-sm flex items-center gap-2">
                            5 Credits / month
                            <span className="relative group/info inline-flex items-center">
                              <BadgeAlert className="w-4 h-4 text-gray-400 hover:text-gray-300 cursor-help transition-colors" />
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-black/95 backdrop-blur-md text-white text-xs rounded-lg border border-white/20 opacity-0 group-hover/info:opacity-100 transition-opacity duration-200 pointer-events-none z-50 min-w-[200px]">
                                <div className="font-semibold mb-3 text-center text-sm">
                                  How credits are used
                                </div>
                                <div className="space-y-2 text-left">
                                  <div className="flex justify-between items-center">
                                    <span>Code / Fix</span>
                                    <span className="font-medium text-gray-300">
                                      1.0
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Explain</span>
                                    <span className="font-medium text-gray-300">
                                      0.5
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Chat / Ask</span>
                                    <span className="font-medium text-gray-300">
                                      0.25
                                    </span>
                                  </div>
                                </div>
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/95"></div>
                              </div>
                            </span>
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-white text-sm">
                            1 Conversation Thread
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-white text-sm">
                            Basic Pine Script templates
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-white text-sm">
                            Email (Limited) + live chat
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Get Started Button */}
                    <div className="lg:mt-auto md:mt-auto mt-20">
                      <button
                        onClick={() => initiateCheckout("hobby")}
                        className="w-full mb-5 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium text-[18px] hover:opacity-90 transition-opacity"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                </motion.div>

                {/* Pro Plan */}
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 40, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.15,
                    ease: "easeOut",
                  }}
                  viewport={{ once: false, amount: 0.3 }}
                >
                  <div className="relative rounded-[40px] bg-gradient-to-b from-[#303137] to-[#000000] p-8 h-full flex flex-col">
                    {/* Header with Icon and Plan Name */}
                    <div className="mb-6 min-h-[80px]">
                      <div className="flex items-start gap-3 mb-2">
                        <NotepadText className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />
                        <div>
                          <h3 className="text-3xl font-bold text-[#FCFAFA]">
                            Pro
                          </h3>
                          <p className="text-[#767EF6] text-sm mt-1">
                            For Active Traders
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price - Centered */}
                    <div className="mb-4 text-center min-h-[120px]">
                      <AnimatePresence mode="wait">
                        {!isPricingLoaded ? (
                          <motion.div
                            key="loading"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ duration: 0.3 }}
                            className="flex items-center justify-center py-4"
                          >
                            <div className="relative w-8 h-8">
                              <div className="absolute inset-0 border-4 border-[#303137] rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-transparent border-t-[#767EF6] rounded-full animate-spin"></div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="price"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.5,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                          >
                            <div className="mb-2">
                              <PricingPerPeriodLine
                                amountDollars={
                                  isYearly
                                    ? `$ ${(pricing.proYearly / 12).toFixed(0)}`
                                    : `$ ${pricing.proMonthly.toFixed(0)}`
                                }
                                periodLabel={t("months")}
                              />
                            </div>
                            {isYearly && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2, duration: 0.4 }}
                                className="text-xs text-[#F5F5F5]"
                              >
                                $ {pricing.proYearly.toFixed(0)} billed annually
                              </motion.div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <p className="text-[#F5F5F5] text-sm text-center mt-2">
                        For traders who regularly build and test strategies with
                        advanced templates and debugging
                      </p>
                    </div>

                    {/* What's Included Section */}
                    <div className="mb-4">
                      <h4 className="text-[#FCFAFA] text-sm font-medium mb-3">
                        What's included:
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm flex items-center gap-2">
                            50 Credits / month
                            <span className="relative group/info inline-flex items-center">
                              <BadgeAlert className="w-4 h-4 text-gray-400 hover:text-gray-300 cursor-help transition-colors" />
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-black/95 backdrop-blur-md text-white text-xs rounded-lg border border-white/20 opacity-0 group-hover/info:opacity-100 transition-opacity duration-200 pointer-events-none z-50 min-w-[200px]">
                                <div className="font-semibold mb-3 text-center text-sm">
                                  How credits are used
                                </div>
                                <div className="space-y-2 text-left">
                                  <div className="flex justify-between items-center">
                                    <span>Code / Fix</span>
                                    <span className="font-medium text-gray-300">
                                      1.0
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Explain</span>
                                    <span className="font-medium text-gray-300">
                                      0.5
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Chat / Ask</span>
                                    <span className="font-medium text-gray-300">
                                      0.25
                                    </span>
                                  </div>
                                </div>
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/95"></div>
                              </div>
                            </span>
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            5 Conversation Thread
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Advanced templates + custom strategies
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Script Save (Included)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Backtesting & Preview (Full)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Code Explanation & Debugging
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Priority Email + live chat
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Extra Generations (Available)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Get Started Button */}
                    <div className="lg:mt-auto md:mt-auto mt-20">
                      <button
                        onClick={() => initiateCheckout("pro")}
                        className="w-full mb-5 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium text-[18px] hover:opacity-90 transition-opacity"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                </motion.div>

                {/* Business Plan */}
                <motion.div
                  className="relative group"
                  initial={{ opacity: 0, y: 40, scale: 0.95 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.3,
                    ease: "easeOut",
                  }}
                  viewport={{ once: false, amount: 0.3 }}
                >
                  <div className="relative rounded-[40px] bg-gradient-to-b from-[#303137] to-[#000000] p-8 h-full flex flex-col">
                    {/* Header with Icon and Plan Name */}
                    <div className="mb-6 min-h-[80px]">
                      <div className="flex items-start gap-3 mb-2">
                        <NotepadText className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />
                        <div>
                          <h3 className="text-3xl font-bold text-[#FCFAFA]">
                            Business
                          </h3>
                          <p className="text-[#767EF6] text-sm mt-1">
                            {t("plans.business.forTradingTeams")}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Price - Centered */}
                    <div className="mb-4 text-center min-h-[120px]">
                      <AnimatePresence mode="wait">
                        {!isPricingLoaded ? (
                          <motion.div
                            key="loading"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ duration: 0.3 }}
                            className="flex items-center justify-center py-4"
                          >
                            <div className="relative w-8 h-8">
                              <div className="absolute inset-0 border-4 border-[#303137] rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-transparent border-t-[#767EF6] rounded-full animate-spin"></div>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="price"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.5,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                          >
                            <div className="mb-2">
                              <PricingPerPeriodLine
                                amountDollars={
                                  isYearly
                                    ? `$ ${(pricing.businessYearly / 12).toFixed(0)}`
                                    : `$ ${pricing.businessMonthly.toFixed(0)}`
                                }
                                periodLabel={t("months")}
                              />
                            </div>
                            {isYearly && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2, duration: 0.4 }}
                                className="text-xs text-[#F5F5F5]"
                              >
                                $ {pricing.businessYearly.toFixed(0)} billed
                                annually
                              </motion.div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <p className="text-[#F5F5F5] text-sm text-center mt-2">
                        {t("plans.business.description")}
                      </p>
                    </div>

                    {/* What's Included Section */}
                    <div className="mb-4">
                      <h4 className="text-[#FCFAFA] text-sm font-medium mb-3">
                        What's included:
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm flex items-center gap-2">
                            500 Credits / month
                            <span className="relative group/info inline-flex items-center">
                              <BadgeAlert className="w-4 h-4 text-gray-400 hover:text-gray-300 cursor-help transition-colors" />
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-4 py-3 bg-black/95 backdrop-blur-md text-white text-xs rounded-lg border border-white/20 opacity-0 group-hover/info:opacity-100 transition-opacity duration-200 pointer-events-none z-50 min-w-[200px]">
                                <div className="font-semibold mb-3 text-center text-sm">
                                  How credits are used
                                </div>
                                <div className="space-y-2 text-left">
                                  <div className="flex justify-between items-center">
                                    <span>Code / Fix</span>
                                    <span className="font-medium text-gray-300">
                                      1.0
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Explain</span>
                                    <span className="font-medium text-gray-300">
                                      0.5
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span>Chat / Ask</span>
                                    <span className="font-medium text-gray-300">
                                      0.25
                                    </span>
                                  </div>
                                </div>
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-black/95"></div>
                              </div>
                            </span>
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            20 Conversation Threads
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Full library + Team collaboration
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Script Save (Unlimited)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Backtesting & Preview (Full + Shared)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Code Explanation & Debugging
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Priority Email + Live Chat
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Extra Generations (Available)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Team Collaboration (Included)
                          </span>
                        </div>
                        <div className="flex items-start">
                          <LandingCheck className="mr-3 mt-0.5" />
                          <span className="text-[#FCFAFA] text-sm">
                            Dedicated Account Manager
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Get Started Button */}
                    <div className="lg:mt-20 md:mt-10 mt-20">
                      <button
                        onClick={() => initiateCheckout("business")}
                        className="w-full mb-5 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium text-[18px] hover:opacity-90 transition-opacity"
                      >
                        Get Started
                      </button>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </div>

          {/* Extra Generations Section */}
          {userPackage &&
            (userPackage === "pro" || userPackage === "business") &&
            (showExtraCreditsSection ||
              (aiCodeGenLimitReached && !renewalDue) ||
              numberOfAICodeGenerations >= baseAICodeGenLimit * 0.3) && (
              <div className="w-full mb-6">
                <div className="bg-gradient-to-b from-[#303137] to-[#000000] rounded-[40px] p-6">
                  <h3 className="text-base font-bold text-[#FCFAFA] mb-2">
                    Need More Credits ?
                  </h3>
                  <p className="text-[#F5F5F5] mb-3 text-sm">
                    You've reached your limit. Buy extra credits.
                  </p>
                  <button
                    className="w-full px-4 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium text-sm hover:opacity-90 transition-opacity"
                    onClick={() => setShowExtraGenModal(true)}
                  >
                    Buy Extra Credits
                  </button>
                </div>
              </div>
            )}

          {/* Scroll indicator */}
          <div className="text-center mt-8 mb-20">
            <div className="inline-flex flex-col items-center text-gray-500 animate-bounce">
              <span className="text-xs mb-1">
                Scroll for detailed comparison
              </span>
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </div>
          </div>

          {/* Comparison Table - Shows when scrolling */}
          <div className="mt-16 pt-8 border-t border-white/10">
            <div className="text-center mb-6">
              <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[#FCFAFA] mb-2">
                {t("comparison.title")}
              </h3>
              <p className="md:text-[24px] text-[18px] text-[#F5F5F5]">
                {t("comparison.subtitle")}
              </p>
            </div>

            {/* Mobile Plan Toggle */}
            <div className="flex justify-center gap-2 mb-4 md:hidden">
              <button
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors
                  ${selectedComparisonPlan === "hobby" ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]" : "bg-transparent text-[#F5F5F5] border border-[#767EF6]"}
                `}
                onClick={() => setSelectedComparisonPlan("hobby")}
              >
                Basic
              </button>
              <button
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors
                  ${selectedComparisonPlan === "pro" ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]" : "bg-transparent text-[#F5F5F5] border border-[#767EF6]"}
                `}
                onClick={() => setSelectedComparisonPlan("pro")}
              >
                Pro
              </button>
              <button
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors
                  ${selectedComparisonPlan === "business" ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]" : "bg-transparent text-[#F5F5F5] border border-[#767EF6]"}
                `}
                onClick={() => setSelectedComparisonPlan("business")}
              >
                Business
              </button>
            </div>

            {/* Sticky Header Table */}
            <div className="sticky top-[-25px] z-50    mb-6 -mx-3 sm:-mx-4 md:-mx-6 px-3 sm:px-4 md:px-6">
              <div className="bg-gradient-to-b from-[#000000] to-[#1D1E21] rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-white/80">
                    <thead>
                      <tr className="text-[#FCFAFA] text-sm font-normal bg-[#212225]">
                        <th className="w-[22%] text-left p-7 font-semibold">
                          Features
                        </th>
                        <th className="w-[26%] text-center p-4">
                          <div className="font-semibold text-base text-[#FCFAFA]">
                            Basic
                          </div>
                          <div className="mt-1 flex justify-center">
                            <PricingPerPeriodLine
                              variant="compact"
                              amountDollars="$ 0"
                              periodLabel={t("months")}
                            />
                          </div>
                        </th>
                        <th className="w-[26%] text-center p-4">
                          <div className="font-semibold text-base text-[#FCFAFA]">
                            Pro
                          </div>
                          <div className="mt-1 flex justify-center">
                            <PricingPerPeriodLine
                              variant="compact"
                              amountDollars={
                                isYearly
                                  ? `$ ${(pricing.proYearly / 12).toFixed(0)}`
                                  : `$ ${pricing.proMonthly.toFixed(0)}`
                              }
                              periodLabel={t("months")}
                            />
                          </div>
                        </th>
                        <th className="w-[26%] text-center p-4">
                          <div className="font-semibold text-base text-[#FCFAFA]">
                            Business
                          </div>
                          <div className="mt-1 flex justify-center">
                            <PricingPerPeriodLine
                              variant="compact"
                              amountDollars={
                                isYearly
                                  ? `$ ${(pricing.businessYearly / 12).toFixed(0)}`
                                  : `$ ${pricing.businessMonthly.toFixed(0)}`
                              }
                              periodLabel={t("months")}
                            />
                          </div>
                        </th>
                      </tr>
                    </thead>
                  </table>
                </div>
              </div>
            </div>

            <div className="bg-[#131212] rounded-3xl overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-white/80">
                    <tbody className="text-sm text-white/70">
                      {[
                        ["Credits / Month", "5", "50", "500"],
                        ["Conversation Threads", "1", "5", "20"],
                        [
                          "Access to Templates",
                          "Basic Pine Script templates",
                          "Advanced templates + custom strategies",
                          "Full library + team collaboration",
                        ],
                        ["Script Saving & Management", "?", "?", "?"],
                        ["AI Chat Refinement", "?", "?", "?"],
                        ["Code Explanation & Debugging", "?", "?", "?"],
                        [
                          "Backtesting & Preview",
                          "Limited",
                          "Full",
                          "Full + Team sharing",
                        ],
                        ["Multi-Indicator Support", "?", "?", "?"],
                        ["Multi-Timeframe Logic", "?", "?", "?"],
                        [
                          "Support Level",
                          "Email (limited) + live chat",
                          "Priority email + live chat",
                          "Priority email + live chat",
                        ],
                        ["Team Collaboration", "?", "?", "?"],
                        ["Extra Credits Purchase", "?", "?", "?"],
                        ["Multi-Language Interface", "?", "?", "?"],
                        ["Payment Method (Card)", "?", "?", "?"],
                        ["Risk Management", "?", "?", "?"],
                        ["Dedicated Account Manager", "?", "?", "?"],
                      ].map(([feature, hobby, pro, business], idx) => (
                        <tr
                          key={idx}
                          className="border-b border-white/5 hover:bg-white/5 transition-colors"
                        >
                          <td className="p-4 text-[#FCFAFA] font-medium sticky left-0 bg-[#131212] z-30">
                            {feature}
                          </td>
                          <td className="p-4 text-center">
                            {hobby === "?" ? (
                              <LandingCheck className="mx-auto" />
                            ) : hobby === "?" ? (
                              <span className="text-gray-500">-</span>
                            ) : (
                              <span className="text-[#FCFAFA]">{hobby}</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {pro === "?" ? (
                              <LandingCheck className="mx-auto" />
                            ) : pro === "?" ? (
                              <span className="text-gray-500">-</span>
                            ) : (
                              <span className="text-[#FCFAFA]">{pro}</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {business === "?" ? (
                              <LandingCheck className="mx-auto" />
                            ) : business === "?" ? (
                              <span className="text-gray-500">-</span>
                            ) : (
                              <span className="text-[#FCFAFA]">{business}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Vertical List */}
              <div className="block md:hidden">
                <div className="text-white text-base font-semibold mb-3 p-4">
                  {selectedComparisonPlan === "hobby" && "Basic (Free)"}
                  {selectedComparisonPlan === "pro" && "Pro"}
                  {selectedComparisonPlan === "business" && "Business"}
                </div>
                <ul className="divide-y divide-white/10">
                  {[
                    {
                      label: "Credits / month",
                      values: { hobby: "5", pro: "50", business: "500" },
                    },
                    {
                      label: "Conversation Threads",
                      values: { hobby: "1", pro: "5", business: "20" },
                    },
                    {
                      label: "Access to Templates",
                      values: {
                        hobby: "Basic Pine Script templates",
                        pro: "Advanced templates + custom strategies",
                        business: "Full library + team collaboration",
                      },
                    },
                    {
                      label: "Script Saving & Management",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "AI Chat Refinement",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Code Explanation & Debugging",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Backtesting & Preview",
                      values: {
                        hobby: "Limited",
                        pro: "Full",
                        business: "Full + Team sharing",
                      },
                    },
                    {
                      label: "Multi-Indicator Support",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Multi-Timeframe Logic",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Support Level",
                      values: {
                        hobby: "Email (limited) + live chat",
                        pro: "Priority email + live chat",
                        business: "Priority email + live chat",
                      },
                    },
                    {
                      label: "Team Collaboration",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Extra Credits Purchase",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Multi-Language Interface",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Payment Method (Card)",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Risk Management",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                    {
                      label: "Dedicated Account Manager",
                      values: { hobby: "?", pro: "?", business: "?" },
                    },
                  ].map((item, idx) => (
                    <li
                      key={idx}
                      className="flex justify-between py-3 px-4 text-sm"
                    >
                      <span className="text-[#FCFAFA]">{item.label}</span>
                      <span className="text-[#FCFAFA] font-medium">
                        {item.values[selectedComparisonPlan] === "?" ? (
                          <LandingCheck />
                        ) : item.values[selectedComparisonPlan] === "?" ? (
                          <span className="text-gray-500">-</span>
                        ) : (
                          item.values[selectedComparisonPlan]
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-modals */}
      <PricingEmailModal
        showModal={showEmailModal}
        email={email}
        setEmail={setEmail}
        errorMessage={errorMessage}
        attemptedSubmit={attemptedSubmit}
        setErrorMessage={setErrorMessage}
        setAttemptedSubmit={setAttemptedSubmit}
        setShowModal={setShowEmailModal}
        handleContinue={handleModalContinue}
        loadingPlan={loadingPlan}
      />

      {/* Extra Generations Modal */}
      {showExtraGenModal && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4"
          data-modal="true"
          onClick={() => {
            setShowExtraGenModal(false);
            setExtraGenAmount("");
            setExtraGenCalculated(0);
            setExtraGenError("");
          }}
        >
          <div
            className="bg-gradient-to-b from-[#303137] to-[#000000] rounded-[40px] max-w-md w-full p-8 border border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                setShowExtraGenModal(false);
                setExtraGenAmount("");
                setExtraGenCalculated(0);
                setExtraGenError("");
              }}
              className="absolute top-4 right-4 text-[#F5F5F5] hover:text-[#FCFAFA]"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M18 6L6 18M6 6L18 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <h3 className="text-xl font-medium mb-4 text-[#FCFAFA]">
              Buy Extra Credits
            </h3>
            <p className="text-[#F5F5F5] mb-4">
              Enter the amount you want to spend. You'll see how many extra
              credits you'll get.
            </p>
            <input
              type="number"
              min="1"
              step="0.01"
              value={extraGenAmount}
              onChange={handleExtraGenAmountChange}
              placeholder="Enter amount (USD)"
              className="w-full bg-gradient-to-b from-[#303137] to-[#000000] border border-gray-700 rounded-lg px-4 py-3 text-[#FCFAFA] mb-4"
            />
            {extraGenCalculated > 0 && (
              <div className="mb-4 text-green-400 text-sm">
                You will get <b>{extraGenCalculated}</b> extra credits
              </div>
            )}
            {extraGenError && (
              <div className="mb-4 text-red-500 text-sm">{extraGenError}</div>
            )}
            <button
              className="w-full bg-[#3541ED] text-[#FCFAFA] rounded-[150px] py-3 font-medium hover:opacity-90 transition-opacity"
              disabled={
                extraGenLoading || !extraGenAmount || extraGenCalculated <= 0
              }
              onClick={() => {
                setShowExtraGenModal(false);
                // Proceed directly with card payment (only payment method available)
                handleBuyExtraGenerations();
              }}
            >
              {extraGenLoading ? "Processing..." : "Continue to Payment"}
            </button>
          </div>
        </div>
      )}

      {/* Subscription Warning Modal */}
      {showSubscriptionWarning && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-[100]" data-modal="true">
          <div className="bg-gradient-to-b from-[#303137] to-[#000000] p-6 rounded-[40px] text-center max-w-md w-full border border-gray-700">
            <h2 className="text-lg font-bold mb-2 text-[#FCFAFA]">
              Active Subscription Detected
            </h2>
            <p className="mb-4 text-[#F5F5F5]">{subscriptionWarningMessage}</p>
            {cancelSuccess ? (
              <div className="mb-4 text-green-400 font-semibold">
                Your subscription has been canceled. Now you can continue.
              </div>
            ) : (
              <button
                className="px-4 py-2 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-semibold mb-2 w-full"
                onClick={async () => {
                  setCancelLoading(true);
                  setCancelSuccess(false);
                  try {
                    const res = await fetch("/api/subscription/cancel", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ email }),
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      
                      setCancelSuccess(true);
                      setTimeout(() => {
                        setShowSubscriptionWarning(false);
                        window.location.reload();
                      }, 6000);
                    } else {
                      setSubscriptionWarningMessage(
                        data.error || "Failed to cancel subscription.",
                      );
                    }
                  } catch {
                    setSubscriptionWarningMessage(
                      "Failed to cancel subscription.",
                    );
                  }
                  setCancelLoading(false);
                }}
                disabled={cancelLoading}
              >
                {cancelLoading ? "Processing..." : "Cancel Subscription"}
              </button>
            )}
            <button
              className="px-4 py-2 rounded-[150px] border border-[#767EF6] text-[#F5F5F5] font-semibold mt-2 w-full"
              onClick={() => setShowSubscriptionWarning(false)}
              disabled={cancelLoading}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
