"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { LazyMotion, domAnimation, m } from "framer-motion";
import AuthFlow from "../auth/AuthFlow";
import { useTranslations } from "next-intl";
import getConfig from "../../utils/config";
import logger from "@/lib/logger";
import { ROUTES, routeHelpers } from "@/lib/routes";

import {
  getUserSubscriptionSlot,
  isPricingCandidateCurrent,
  isPricingCandidateDisabled,
} from "@/lib/pricingPlanRules";
import {
  resolveUserSubscriptionSnapshot,
  shouldRedirectToAppAfterLoginIntent,
  shouldRedirectToAppWithoutCheckout,
  tryStartPaddleCheckout,
} from "@/lib/paidCheckoutFlow";
import { loadStripe } from "@stripe/stripe-js";
import {
  ENTERPRISE_PRICING_CONFIG,
  ENTERPRISE_LIMITS,
} from "@/config/enterprise-pricing";
import PricingCard from "./PricingCard";
import {
  getAvailablePricingPlansDetails,
  isPricingPlanAvailable,
} from "@/app/lib/centralizedPricingPlans";
import { usePricingPlanCmsById } from "@/app/hooks/usePricingPlanCmsById";
import { usePricingCms } from "@/app/contexts/PricingCmsContext";
import { pricingCardCmsDerived } from "@/lib/cms/pricing-card-cms-props";
import { calculateDisplayPricing } from "@/lib/pricing/cardPrices";

function SectionLayoutFallback({ minHeight }: { minHeight: number }) {
  return (
    <div className="w-full bg-[#191919]" style={{ minHeight }} aria-hidden />
  );
}

// Below-the-fold sections - dynamic import to reduce initial JS bundle on /pricing.
const ComparisionTable = dynamic(() => import("./ComparisionTable"), {
  loading: () => <SectionLayoutFallback minHeight={960} />,
});
const PricingFAQ = dynamic(() => import("./PricingFAQ"), {
  loading: () => <SectionLayoutFallback minHeight={640} />,
});
const StartBuilding = dynamic(() => import("../landing/startBuilding"), {
  loading: () => <SectionLayoutFallback minHeight={360} />,
});

// Payment Method Modal component
const PaymentMethodModal = ({
  showModal,
  setShowModal,
  onSelectPaymentMethod,
  selectedPlan,
  isYearly,
  autoRenewal,
  setAutoRenewal,
  showAutoRenewalCheckbox,
}: {
  showModal: boolean;
  setShowModal: (show: boolean) => void;
  onSelectPaymentMethod: (method: "card") => void;
  selectedPlan: "hobby" | "pro" | "business" | "enterprise" | null;
  isYearly: boolean;
  autoRenewal: boolean;
  setAutoRenewal: (val: boolean) => void;
  showAutoRenewalCheckbox: boolean;
}) => {
  const t = useTranslations("Pricing");

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "unset";
      };
    }
  }, [showModal]);

  const planName =
    selectedPlan === "pro"
      ? t("modal.plans.pro")
      : selectedPlan === "business"
        ? t("modal.plans.business")
        : selectedPlan === "enterprise"
          ? t("modal.plans.enterprise")
          : t("modal.plans.hobby");

  if (!showModal) return null;

  return (
    <m.div
      className="fixed inset-0 min-h-[100dvh] bg-black/90 backdrop-blur-md flex items-center justify-center z-[100100] p-4 overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: 0.2,
        ease: [0.16, 1, 0.3, 1],
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShowModal(false);
        }
      }}
      style={{ willChange: "opacity" }}
    >
      <m.div
        className="bg-[#131212] rounded-2xl max-w-lg w-full max-h-[90dvh] border border-gray-800 relative overflow-hidden flex-shrink-0 my-auto"
        initial={{ scale: 0.95, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 10 }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 30,
          mass: 0.8,
        }}
        onClick={(e) => e.stopPropagation()}
        style={{ willChange: "transform, opacity" }}
      >
        {/* Gradient Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-cyan-500/5 pointer-events-none" />

        {/* Close Button */}
        <m.button
          onClick={() => setShowModal(false)}
          className="absolute top-4 right-4 z-10 text-[#F5F5F5] hover:text-[#FCFAFA] p-2 hover:bg-gray-800/50 rounded-lg"
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 25,
          }}
        >
          <svg
            width="20"
            height="20"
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
        </m.button>

        <div className="relative p-8 overflow-y-auto max-h-[85vh]">
          {/* Header */}
          <m.div
            className="mb-8"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 25,
              delay: 0.05,
            }}
          >
            <m.h3
              className="text-2xl font-bold mb-2 text-[#FCFAFA]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.3 }}
            >
              {t("modal.title")}
            </m.h3>
            <m.div
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 25,
                delay: 0.15,
              }}
            >
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 text-purple-300">
                {planName}
              </span>
              <span className="text-[#F5F5F5] text-sm">
                {isYearly ? t("modal.annual") : t("modal.monthly")}
              </span>
            </m.div>
          </m.div>

          {/* Payment Options */}
          <div className="grid grid-cols-1 gap-4 mb-6">
            {/* Card Payment Option */}
            <m.button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSelectPaymentMethod("card");
              }}
              className="group relative rounded-xl bg-black/40 backdrop-blur-sm border border-gray-700 p-6 text-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-purple-500/50 hover:bg-gradient-to-r hover:from-purple-500/10 hover:to-violet-500/10"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.1,
                type: "spring",
                stiffness: 400,
                damping: 25,
              }}
              whileTap={{
                scale: 0.98,
                transition: {
                  type: "spring",
                  stiffness: 600,
                  damping: 30,
                },
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Icon Container */}
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-purple-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-[#FCFAFA] mb-1">
                      {t("modal.paymentMethods.card.title")}
                    </h4>
                    <p className="text-sm text-[#F5F5F5]">
                      {t("modal.paymentMethods.card.description")}
                    </p>
                  </div>
                </div>
                <m.div
                  className="text-[#F5F5F5] group-hover:text-[#767EF6]"
                  whileHover={{ x: 3 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                  }}
                >
                  <svg
                    className="w-5 h-5 transition-colors duration-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </m.div>
              </div>
            </m.button>

            {/* Auto Renewal Checkbox */}
            {showAutoRenewalCheckbox && (
              <m.div
                className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-b from-[#303137] to-[#000000] border border-gray-700"
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  delay: 0.15,
                  type: "spring",
                  stiffness: 400,
                  damping: 25,
                }}
                style={{ willChange: "transform, opacity" }}
              >
                <input
                  type="checkbox"
                  id="autoRenewal"
                  checked={autoRenewal}
                  onChange={(e) => setAutoRenewal(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-[#767EF6] bg-gradient-to-b from-[#303137] to-[#000000] text-[#767EF6] focus:ring-[#767EF6] focus:ring-2 accent-[#767EF6]"
                />
                <label
                  htmlFor="autoRenewal"
                  className="text-sm text-[#FCFAFA] cursor-pointer"
                >
                  <span className="font-medium">
                    {t("modal.autoRenewal.label")}
                  </span>
                  <span className="block text-xs text-[#F5F5F5] mt-1">
                    {t("modal.autoRenewal.description")}
                  </span>
                </label>
              </m.div>
            )}
          </div>

          {/* Footer Note */}
          <m.p
            className="text-xs text-[#F5F5F5] text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          >
            {t("modal.securityNote")}
          </m.p>
        </div>
      </m.div>
    </m.div>
  );
};

// Interface for pricing data
interface PricingData {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
  enterpriseMonthly: number;
  enterpriseYearly: number;
}

// Default pricing values as fallback
const DEFAULT_PRICING = {
  proMonthly: 20,
  proYearly: 192,
  businessMonthly: 55,
  businessYearly: 528,
  enterpriseMonthly: ENTERPRISE_PRICING_CONFIG.monthly,
  enterpriseYearly: ENTERPRISE_PRICING_CONFIG.yearly,
};

// Loading component
const PricingLoading = () => {
  const t = useTranslations("Pricing");
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#767EF6]"></div>
      <p className="mt-4 text-[#F5F5F5]">{t("loading")}</p>
    </div>
  );
};

import type { PricingFaqDisplayItem } from "./PricingFAQ";

interface PricingSectionProps {
  showComparisonTable?: boolean;
  showExtraGenerations?: boolean;
  showQuotaReset?: boolean;
  showSubscriptionManagement?: boolean;
  fullPage?: boolean; // When true, shows all features (for /pricing route)
  currencyContext?: {
    currency: string;
    currencySymbol: string;
    exchangeRate: number;
    disclaimer: string;
  } | null;
  faqItems?: readonly PricingFaqDisplayItem[];
}

const PricingSection = ({
  showComparisonTable = false,
  showExtraGenerations = false,
  showQuotaReset = false,
  showSubscriptionManagement = false,
  fullPage = false,
  currencyContext = null,
  faqItems,
}: PricingSectionProps = {}) => {
  const t = useTranslations("Pricing");
  const pricingCms = usePricingCms();
  const planCmsById = usePricingPlanCmsById();
  const [isYearly, setIsYearly] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<
    "hobby" | "pro" | "business" | "enterprise" | null
  >(null);
  const [pricing, setPricing] = useState<PricingData>(DEFAULT_PRICING);
  const [isPricingLoaded, setIsPricingLoaded] = useState(false);
  const [autoRenewal, setAutoRenewal] = useState(false);

  // Full page features (only when fullPage is true)
  const [isLoadingUser, setIsLoadingUser] = useState(fullPage);
  const [userPackage, setUserPackage] = useState<
    "hobby" | "pro" | "business" | "enterprise" | null
  >(null);
  const [aiCodeGenLimitReached, setAiCodeGenLimitReached] = useState(false);
  const [threadLimitReached, setThreadLimitReached] = useState(false);
  const [renewalDue, setRenewalDue] = useState(false);
  const [nextBillingDate, setNextBillingDate] = useState(null);
  const [showExtraGenModal, setShowExtraGenModal] = useState(false);
  const [extraGenAmount, setExtraGenAmount] = useState("");
  const [extraGenCalculated, setExtraGenCalculated] = useState(0);
  const [extraGenError, setExtraGenError] = useState("");
  const [extraGenLoading, setExtraGenLoading] = useState(false);
  const [showExtraGenPaymentModal, setShowExtraGenPaymentModal] =
    useState(false);
  const [billingType, setBillingType] = useState<"monthly" | "yearly" | null>(
    null,
  );
  const [showQuotaResetNotification, setShowQuotaResetNotification] =
    useState(false);
  const [showSubscriptionWarning, setShowSubscriptionWarning] = useState(false);
  const [subscriptionWarningMessage, setSubscriptionWarningMessage] =
    useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  // Ref to prevent concurrent checkout calls
  const checkoutInProgressRef = useRef(false);
  const staticPricingViewTrackedRef = useRef(false);
  const checkoutFromReturnUrlConsumedRef = useRef(false);
  const handleProPlanClickRef = useRef<
    (billingOverride?: "monthly" | "yearly") => Promise<void>
  >(() => Promise.resolve());
  const handleBusinessPlanClickRef = useRef<
    (billingOverride?: "monthly" | "yearly") => Promise<void>
  >(() => Promise.resolve());
  const handleEnterprisePlanClickRef = useRef<
    (billingOverride?: "monthly" | "yearly") => Promise<void>
  >(() => Promise.resolve());

  const apiUrl = getConfig().BACKEND_URL;

  useEffect(() => {
    if (!fullPage || staticPricingViewTrackedRef.current) return;
    staticPricingViewTrackedRef.current = true;
  }, [fullPage]);

  // On standalone pricing page, ping auth once so session cookie is confirmed/refreshed (e.g. after Google → set-session → /pricing)
  useEffect(() => {
    if (!fullPage || typeof window === "undefined") return;
    fetch("/api/auth/user", {
      method: "GET",
      credentials: "include",
      headers: { "Cache-Control": "no-cache, no-store, must-revalidate" },
    }).catch(() => {});
  }, [fullPage]);

  // Check if the user is logged in and fetch pricing
  useEffect(() => {
    async function fetchUser() {
      setIsCheckingAuth(true);
      if (fullPage) {
        setIsLoadingUser(true);
      }

      try {
        // Check if we're in a browser environment
        if (typeof window === "undefined") {
          setIsCheckingAuth(false);
          return;
        }

        // Auth cookies are HTTP-only; the API is the source of truth for session state.
        const res = await fetch("/api/auth/user", {
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) {
          setIsLoggedIn(false);
          setEmail("");
          return;
        }

        const data = await res.json();
        if (!data.user?.email) {
          setIsLoggedIn(false);
          setEmail("");
          return;
        }

        setIsLoggedIn(true);
        setEmail(data.user.email);

        // Full page: Fetch detailed user package info
        if (fullPage) {
          const packageType =
            data.user.package === "pro" ||
            data.user.package === "business" ||
            data.user.package === "enterprise"
              ? data.user.package
              : "hobby";
          setUserPackage(packageType);
          setSelectedPlan(packageType);

          try {
            const pkgRes = await fetch(
              `${apiUrl}/user-packages?email=${encodeURIComponent(data.user.email)}`,
            );
            if (pkgRes.ok) {
              const pkgJson = await pkgRes.json();
              const pkgData = pkgJson?.data ?? pkgJson ?? null;
              if (pkgData) {
                const effectivePackage =
                  pkgData.package === "pro" ||
                  pkgData.package === "business" ||
                  pkgData.package === "enterprise"
                    ? pkgData.package
                    : "hobby";
                setUserPackage(effectivePackage);
                const aiCodeGenLimit =
                  {
                    hobby: 5,
                    pro: 50,
                    business: 500,
                    enterprise: ENTERPRISE_LIMITS.creditsPerMonth,
                  }[effectivePackage] || 5;
                const threadLimit =
                  {
                    hobby: 1,
                    pro: 5,
                    business: 20,
                    enterprise: ENTERPRISE_LIMITS.threadCeiling,
                  }[effectivePackage] || 1;
                setAiCodeGenLimitReached(
                  (pkgData.numberOfAICodeGenerations || 0) >= aiCodeGenLimit,
                );
                setThreadLimitReached(
                  (pkgData.numberOfThreads || 0) >= threadLimit,
                );
                setBillingType(
                  pkgData?.billingType === "yearly" ? "yearly" : "monthly",
                );
                setIsYearly(pkgData?.billingType === "yearly");

                if (
                  pkgData.activatedDate &&
                  (effectivePackage === "pro" ||
                    effectivePackage === "business" ||
                    effectivePackage === "enterprise")
                ) {
                  const activated = new Date(pkgData.activatedDate);
                  const billingType = pkgData.billingType || "monthly";
                  const nextBilling = new Date(activated);
                  if (billingType === "yearly") {
                    nextBilling.setFullYear(activated.getFullYear() + 1);
                  } else {
                    nextBilling.setMonth(activated.getMonth() + 1);
                  }
                  const now = new Date();
                  setNextBillingDate(nextBilling);
                  setRenewalDue(now >= nextBilling);
                }

                if (pkgData.showQuotaResetNotification) {
                  setShowQuotaResetNotification(true);
                  fetch("/api/user-packages/clear-quota-reset-notification", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: data.user.email }),
                  });
                }
              }
            }
          } catch (err) {
            logger.error(
              "Error fetching package info",
              err instanceof Error ? err : new Error(String(err)),
              { component: "PricingSection", function: "fetchUser" },
            );
          }
        }
      } catch (err) {
        // Network error or other issue - assume not logged in
        // Only log if it's not an AbortError (which is expected)
        if (err instanceof Error && err.name !== "AbortError") {
          logger.error("Error in fetchUser", err, {
            component: "PricingSection",
            function: "fetchUser",
          });
        }
        setIsLoggedIn(false);
        setEmail("");
      } finally {
        setIsCheckingAuth(false);
        if (fullPage) {
          setIsLoadingUser(false);
        }
      }

      // Always fetch pricing data regardless of auth status
      fetchPricing();
    }

    // Fetch pricing immediately on mount (in parallel with user data) for faster loading
    fetchPricing();
    fetchUser();
  }, [fullPage]);

  // Function to fetch pricing from API - Optimized for fast loading
  const fetchPricing = async () => {
    try {
      // Start fetching immediately with optimized settings
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch("/api/pricing", {
        method: "GET",
        signal: controller.signal,
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (data.success && data.pricing) {
        setPricing(data.pricing);
      }
      setIsPricingLoaded(true);
    } catch (error) {
      // Only log if it's not an AbortError (timeout or user navigation)
      if (error instanceof Error && error.name !== "AbortError") {
        logger.error("Error fetching pricing", error, {
          component: "PricingSection",
          function: "fetchPricing",
        });
      }
      // Use default pricing on error so UI doesn't stay in loading state
      setIsPricingLoaded(true);
    }
  };

  // Handle successful authentication - continue with payment flow
  const handleAuthSuccess = async () => {
    // Close auth modal
    setShowAuthModal(false);

    // Fetch user info to get email
    try {
      const res = await fetch("/api/auth/user", {
        method: "GET",
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user?.email) {
          setIsLoggedIn(true);
          setEmail(data.user.email);

          // If we have a selected plan, redirect appropriately
          if (selectedPlan === "hobby") {
            window.location.href = ROUTES.APP;
          } else if (
            selectedPlan &&
            (selectedPlan === "pro" ||
              selectedPlan === "business" ||
              selectedPlan === "enterprise")
          ) {
            setEmail(data.user.email);
            const intentYearly = isYearly;
            const goApp = await shouldRedirectToAppAfterLoginIntent({
              apiBaseUrl: apiUrl,
              email: data.user.email,
              intentPlan: selectedPlan,
              intentYearly,
              authPackageFallback: data.user?.package,
            });
            if (goApp) {
              window.location.href = ROUTES.APP;
              return;
            }
            if (selectedPlan === "pro") {
              handleProPlanClick();
            } else if (selectedPlan === "business") {
              handleBusinessPlanClick();
            } else {
              handleEnterprisePlanClick();
            }
          }
        }
      }
    } catch (err) {
      logger.error(
        "Error fetching user after auth",
        err instanceof Error ? err : new Error(String(err)),
        { component: "PricingSection", function: "handleAuthSuccess" },
      );
    }
  };

  // Function to initiate plan selection - go directly to unified checkout
  const initiateCheckout = async (
    plan: "hobby" | "pro" | "business" | "enterprise",
    retryCount = 0,
  ) => {
    // Prevent concurrent calls (only on first call, not retries)
    if (checkoutInProgressRef.current && retryCount === 0) {
      return;
    }

    if (!isPricingPlanAvailable(plan)) {
      return;
    }

    try {
      setErrorMessage(null);
      setSelectedPlan(plan);

      if (plan === "hobby") {
        checkoutInProgressRef.current = true;
        try {
          // Validate and refresh session before redirect so auth cookie is present
          // when /app loads (fixes Google sign-in → pricing → Basic → logged-out issue)
          const checkSession = () =>
            fetch("/api/auth/user", {
              method: "GET",
              credentials: "include",
              headers: {
                "Cache-Control": "no-cache, no-store, must-revalidate",
              },
            });

          let userRes: Response | null = null;
          for (let attempt = 0; attempt < 3; attempt++) {
            userRes = await checkSession();
            if (userRes.ok || userRes.status !== 401) {
              break;
            }
            // If 401, wait a bit and retry (cookie may have just been set)
            await new Promise((r) => setTimeout(r, 250));
          }

          if (userRes && userRes.ok) {
            checkoutInProgressRef.current = false;

            window.location.href = ROUTES.APP;
            return;
          }
          // Not logged in: fall through to redirect to login?returnUrl=/app
        } catch (err) {
          logger.error(
            "Error validating session before app redirect",
            err instanceof Error ? err : new Error(String(err)),
            {
              component: "PricingSection",
              function: "initiateCheckout",
              plan: "hobby",
            },
          );
          // Fall through to redirect to login with returnUrl
        }
        checkoutInProgressRef.current = false;
      }

      // Wait for auth check to complete before deciding (max 10 retries = 1 second)
      if (isCheckingAuth && retryCount < 10) {
        checkoutInProgressRef.current = true;
        // Auth check is still in progress, wait a bit and retry
        await new Promise((resolve) => setTimeout(resolve, 100));
        return initiateCheckout(plan, retryCount + 1);
      }

      // If not logged in, redirect to login page with returnUrl (same flow as Basic)
      if (!isLoggedIn) {
        checkoutInProgressRef.current = false;
        const billing = isYearly ? "yearly" : "monthly";
        const returnUrl =
          plan === "hobby"
            ? ROUTES.APP
            : `${ROUTES.PAYMENT}?plan=${plan}&billing=${billing}`;
        window.location.href = routeHelpers.loginRedirect(returnUrl);
        return;
      }

      // If logged in, go directly to unified checkout page
      checkoutInProgressRef.current = false;
      const billing = isYearly ? "yearly" : "monthly";

      if (plan === "pro") {
        await handleProPlanClick();
      } else if (plan === "business") {
        await handleBusinessPlanClick();
      } else if (plan === "enterprise") {
        await handleEnterprisePlanClick();
      } else {
        window.location.href = ROUTES.APP;
      }
    } catch (error) {
      // Reset ref on any error
      checkoutInProgressRef.current = false;
      logger.error(
        "Error in initiateCheckout",
        error instanceof Error ? error : new Error(String(error)),
        { component: "PricingSection", function: "initiateCheckout", plan },
      );
      setErrorMessage("An error occurred. Please try again.");
    }
  };

  // Handle Pro Plan checkout
  const handleProPlanClick = async (billingOverride?: "monthly" | "yearly") => {
    try {
      setErrorMessage(null);

      if (!isPricingPlanAvailable("pro")) return;

      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }

      const yearly =
        billingOverride !== undefined ? billingOverride === "yearly" : isYearly;

      setLoadingPlan("pro");

      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      const pkg = snap?.package ?? userPackage;
      const bill = snap?.billing ?? billingType ?? "monthly";
      if (pkg == null) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }
      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: pkg,
          userBilling: bill,
          intentPlan: "pro",
          intentYearly: yearly,
        })
      ) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        tryStartPaddleCheckout({ plan: "pro", intentYearly: yearly, email })
      ) {
        return;
      }

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "subscription",
          productName: `Pro Plan (${yearly ? "Annual" : "Monthly"})`,
          productPrice: yearly ? pricing.proYearly : pricing.proMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          plan: "pro",
          billing: yearly ? "yearly" : "monthly",
          autoRenewal: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        logger.error(
          "Backend error creating checkout session",
          new Error(errorData.error || "Failed to create checkout session"),
          {
            component: "PricingSection",
            function: "handleProPlanClick",
            responseStatus: response.status,
            errorData,
          },
        );
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error("No checkout URL returned from checkout session");
      }
      window.location.assign(data.url);
    } catch (err) {
      logger.error(
        "Error during Pro plan checkout",
        err instanceof Error ? err : new Error(String(err)),
        {
          component: "PricingSection",
          function: "handleProPlanClick",
          plan: "pro",
        },
      );
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  // Handle Business Plan checkout
  const handleBusinessPlanClick = async (
    billingOverride?: "monthly" | "yearly",
  ) => {
    try {
      setErrorMessage(null);

      if (!isPricingPlanAvailable("business")) return;

      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }

      const yearly =
        billingOverride !== undefined ? billingOverride === "yearly" : isYearly;

      setLoadingPlan("business");

      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      const pkg = snap?.package ?? userPackage;
      const bill = snap?.billing ?? billingType ?? "monthly";
      if (pkg == null) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }
      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: pkg,
          userBilling: bill,
          intentPlan: "business",
          intentYearly: yearly,
        })
      ) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        tryStartPaddleCheckout({
          plan: "business",
          intentYearly: yearly,
          email,
        })
      ) {
        return;
      }

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "subscription",
          productName: `Business Plan (${yearly ? "Annual" : "Monthly"})`,
          productPrice: yearly
            ? pricing.businessYearly
            : pricing.businessMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          plan: "business",
          billing: yearly ? "yearly" : "monthly",
          autoRenewal: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error("No checkout URL returned from checkout session");
      }
      window.location.assign(data.url);
    } catch (err) {
      logger.error(
        "Error during Business plan checkout",
        err instanceof Error ? err : new Error(String(err)),
        {
          component: "PricingSection",
          function: "handleBusinessPlanClick",
          plan: "business",
        },
      );
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  const handleEnterprisePlanClick = async (
    billingOverride?: "monthly" | "yearly",
  ) => {
    try {
      setErrorMessage(null);

      if (!isPricingPlanAvailable("enterprise")) return;

      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }

      const yearly =
        billingOverride !== undefined ? billingOverride === "yearly" : isYearly;

      setLoadingPlan("enterprise");

      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      const pkg = snap?.package ?? userPackage;
      const bill = snap?.billing ?? billingType ?? "monthly";
      if (pkg == null) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }
      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: pkg,
          userBilling: bill,
          intentPlan: "enterprise",
          intentYearly: yearly,
        })
      ) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        tryStartPaddleCheckout({
          plan: "enterprise",
          intentYearly: yearly,
          email,
        })
      ) {
        return;
      }

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "subscription",
          productName: `Enterprise Plan (${yearly ? "Annual" : "Monthly"})`,
          productPrice: yearly
            ? pricing.enterpriseYearly
            : pricing.enterpriseMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          plan: "enterprise",
          billing: yearly ? "yearly" : "monthly",
          autoRenewal: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create checkout session");
      }

      const data = await response.json();

      if (!data.url) {
        throw new Error("No checkout URL returned from checkout session");
      }
      window.location.assign(data.url);
    } catch (err) {
      logger.error(
        "Error during Enterprise plan checkout",
        err instanceof Error ? err : new Error(String(err)),
        {
          component: "PricingSection",
          function: "handleEnterprisePlanClick",
          plan: "enterprise",
        },
      );
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  handleProPlanClickRef.current = handleProPlanClick;
  handleBusinessPlanClickRef.current = handleBusinessPlanClick;
  handleEnterprisePlanClickRef.current = handleEnterprisePlanClick;

  // Sync toggle + selection from URL (e.g. /pricing?plan=pro&billing=yearly after login)
  useEffect(() => {
    if (!fullPage || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("plan");
    const billing = params.get("billing");
    if (billing === "yearly" || billing === "monthly") {
      setIsYearly(billing === "yearly");
    }
    if (
      plan === "pro" ||
      plan === "business" ||
      plan === "hobby" ||
      plan === "enterprise"
    ) {
      if (isPricingPlanAvailable(plan)) {
        setSelectedPlan(plan);
      }
    }
  }, [fullPage]);

  // Logged-in user returning from login: resume checkout only when intent is an upgrade
  useEffect(() => {
    if (!fullPage) return;
    if (isCheckingAuth || !isLoggedIn || !email?.includes("@")) return;
    if (!isPricingLoaded) return;

    const params = new URLSearchParams(
      typeof window !== "undefined" ? window.location.search : "",
    );
    const plan = params.get("plan");
    if (plan !== "pro" && plan !== "business" && plan !== "enterprise") {
      checkoutFromReturnUrlConsumedRef.current = false;
      return;
    }

    const stripCheckoutParams = () => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      url.searchParams.delete("plan");
      url.searchParams.delete("billing");
      const qs = url.searchParams.toString();
      window.history.replaceState(
        {},
        "",
        url.pathname + (qs ? `?${qs}` : "") + url.hash,
      );
    };

    if (!isPricingPlanAvailable(plan)) {
      stripCheckoutParams();
      checkoutFromReturnUrlConsumedRef.current = false;
      return;
    }

    if (checkoutFromReturnUrlConsumedRef.current) return;
    checkoutFromReturnUrlConsumedRef.current = true;

    const billingParam = params.get("billing");
    const billingOverride: "monthly" | "yearly" | undefined =
      billingParam === "yearly"
        ? "yearly"
        : billingParam === "monthly"
          ? "monthly"
          : undefined;

    const intentYearly =
      billingOverride !== undefined ? billingOverride === "yearly" : isYearly;

    let cancelled = false;

    void (async () => {
      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      if (cancelled) return;

      stripCheckoutParams();

      if (!snap) {
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: snap.package,
          userBilling: snap.billing,
          intentPlan: plan,
          intentYearly,
        })
      ) {
        window.location.href = ROUTES.APP;
        return;
      }

      if (plan === "pro") {
        void handleProPlanClickRef.current(billingOverride);
      } else if (plan === "business") {
        void handleBusinessPlanClickRef.current(billingOverride);
      } else {
        void handleEnterprisePlanClickRef.current(billingOverride);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    fullPage,
    isCheckingAuth,
    isLoggedIn,
    email,
    isPricingLoaded,
    isYearly,
    apiUrl,
  ]);

  // Helper functions for full page features
  const getPricePerGen = () => {
    if (userPackage === "business") {
      return pricing.businessMonthly / 500;
    }
    if (userPackage === "pro") {
      return pricing.proMonthly / 50;
    }
    if (userPackage === "enterprise") {
      return pricing.enterpriseMonthly / ENTERPRISE_LIMITS.creditsPerMonth;
    }
    return 0;
  };

  const handleExtraGenAmountChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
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
    } catch (e: any) {
      setExtraGenError(e.message || "Failed to start payment.");
    }
    setExtraGenLoading(false);
  };

  // Update checkout handlers to show subscription warning if needed
  const handleProPlanClickWithWarning = async () => {
    try {
      setErrorMessage(null);
      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }
      setLoadingPlan("pro");

      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      const pkg = snap?.package ?? userPackage;
      const bill = snap?.billing ?? billingType ?? "monthly";
      if (pkg == null) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }
      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: pkg,
          userBilling: bill,
          intentPlan: "pro",
          intentYearly: isYearly,
        })
      ) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        tryStartPaddleCheckout({ plan: "pro", intentYearly: isYearly, email })
      ) {
        return;
      }

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: `Pro Plan (${isYearly ? "Annual" : "Monthly"})`,
          productPrice: isYearly ? pricing.proYearly : pricing.proMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          plan: "pro",
          billing: isYearly ? "yearly" : "monthly",
          autoRenewal: autoRenewal,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.hasActiveSubscription && fullPage) {
          setSubscriptionWarningMessage(errorData.error);
          setShowSubscriptionWarning(true);
          setLoadingPlan(null);
          return;
        }
        throw new Error(errorData.error || "Failed to create checkout session");
      }
      const data = await response.json();
      if (!data.id)
        throw new Error("No session ID returned from checkout session");
      const stripe = await loadStripe(getConfig().STRIPE_PUBLISHABLE_KEY);
      if (!stripe) throw new Error("Failed to load Stripe");

      const result = await stripe.redirectToCheckout({ sessionId: data.id });
      if (result.error) throw new Error(result.error.message);
    } catch (err) {
      logger.error(
        "Error during Pro plan checkout with warning",
        err instanceof Error ? err : new Error(String(err)),
        {
          component: "PricingSection",
          function: "handleProPlanClickWithWarning",
          plan: "pro",
        },
      );
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  const handleBusinessPlanClickWithWarning = async () => {
    try {
      setErrorMessage(null);
      if (!email || !email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        return;
      }
      setLoadingPlan("business");

      const snap = await resolveUserSubscriptionSnapshot(apiUrl, email);
      const pkg = snap?.package ?? userPackage;
      const bill = snap?.billing ?? billingType ?? "monthly";
      if (pkg == null) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }
      if (
        shouldRedirectToAppWithoutCheckout({
          userPackage: pkg,
          userBilling: bill,
          intentPlan: "business",
          intentYearly: isYearly,
        })
      ) {
        setLoadingPlan(null);
        window.location.href = ROUTES.APP;
        return;
      }

      if (
        tryStartPaddleCheckout({
          plan: "business",
          intentYearly: isYearly,
          email,
        })
      ) {
        return;
      }

      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: `Business Plan (${isYearly ? "Annual" : "Monthly"})`,
          productPrice: isYearly
            ? pricing.businessYearly
            : pricing.businessMonthly,
          productDiscount: 0,
          origin: window.location.origin,
          email: email,
          plan: "business",
          billing: isYearly ? "yearly" : "monthly",
          autoRenewal: autoRenewal,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.hasActiveSubscription && fullPage) {
          setSubscriptionWarningMessage(errorData.error);
          setShowSubscriptionWarning(true);
          setLoadingPlan(null);
          return;
        }
        throw new Error(errorData.error || "Failed to create checkout session");
      }
      const data = await response.json();
      if (!data.id)
        throw new Error("No session ID returned from checkout session");
      const stripe = await loadStripe(getConfig().STRIPE_PUBLISHABLE_KEY);
      if (!stripe) throw new Error("Failed to load Stripe");

      const result = await stripe.redirectToCheckout({ sessionId: data.id });
      if (result.error) throw new Error(result.error.message);
    } catch (err) {
      logger.error(
        "Error during Business plan checkout with warning",
        err instanceof Error ? err : new Error(String(err)),
        {
          component: "PricingSection",
          function: "handleBusinessPlanClickWithWarning",
          plan: "business",
        },
      );
      setErrorMessage(
        (err as Error).message || "An error occurred during checkout",
      );
      setLoadingPlan(null);
    }
  };

  const subscriptionSlot = getUserSubscriptionSlot(
    isLoggedIn,
    userPackage,
    billingType ?? "monthly",
  );

  const isPlanDisabled = (plan: "hobby" | "pro" | "business" | "enterprise") =>
    isPricingCandidateDisabled(subscriptionSlot, plan, isYearly);

  const isCurrentPlan = (plan: "hobby" | "pro" | "business" | "enterprise") =>
    isPricingCandidateCurrent(subscriptionSlot, plan, isYearly);

  const handlePlanButtonClick = (
    plan: "hobby" | "pro" | "business" | "enterprise",
  ) => {
    if (!isPricingPlanAvailable(plan)) return;
    if (isCurrentPlan(plan)) {
      window.location.href = ROUTES.APP;
      return;
    }
    if (isPlanDisabled(plan)) return;

    void initiateCheckout(plan);
  };

  const handlePlanCardClick = (
    plan: "hobby" | "pro" | "business" | "enterprise",
  ) => {
    if (!isPricingPlanAvailable(plan)) return;
    if (isCurrentPlan(plan)) {
      window.location.href = ROUTES.APP;
      return;
    }
    if (isPlanDisabled(plan)) return;
    initiateCheckout(plan);
  };

  const pricingPlans = [
    {
      key: "hobby" as const,
      features: [
        { key: "credits" },
        { key: "threads" },
        { key: "promptBuilder" },
        { key: "creditHistory" },
        { key: "backtesting" },
        { key: "support" },
      ],
      subTitleKey: "forBeginners",
    },
    {
      key: "pro" as const,
      features: [
        { key: "credits" },
        { key: "threads" },
        { key: "promptBuilder" },
        { key: "creditHistory" },
        { key: "backtesting" },
        { key: "debugging" },
        { key: "support" },
        { key: "threadDelete" },
        { key: "extraCredits" },
      ],
      subTitleKey: "forActiveTraders",
    },
    {
      key: "business" as const,
      features: [
        { key: "credits" },
        { key: "threads" },
        { key: "promptBuilder" },
        { key: "creditHistory" },
        { key: "backtesting" },
        { key: "debugging" },
        { key: "support" },
        { key: "threadManagement" },
        { key: "extraCredits" },
      ],
      subTitleKey: "forTradingTeams",
    },
    {
      key: "enterprise" as const,
      features: ENTERPRISE_PRICING_CONFIG.features,
      subTitleKey: "forInstitutions",
    },
  ];

  const handlePlanSelection = (
    plan: "hobby" | "pro" | "business" | "enterprise",
  ) => {
    if (!isPricingPlanAvailable(plan)) return;
    if (isCurrentPlan(plan)) {
      window.location.href = ROUTES.APP;
      return;
    }
    if (isPlanDisabled(plan)) return;
    void initiateCheckout(plan);
  };

  const colsMap = {
    1: "xl:grid-cols-1 xl:max-w-80",
    2: "xl:grid-cols-2 xl:max-w-2xl",
    3: "xl:grid-cols-3 xl:max-w-5xl",
    4: "xl:grid-cols-4 xl:max-w-[1380px]",
    5: "xl:grid-cols-5 xl:max-w-full",
    6: "xl:grid-cols-6 xl:max-w-full",
    7: "xl:grid-cols-7 xl:max-w-full",
    8: "xl:grid-cols-8 xl:max-w-full",
  };

  const { numberOfPlans } = getAvailablePricingPlansDetails();
  const pricingGridColumnKey = Math.max(1, Math.min(8, numberOfPlans || 1));

  const displayPricing = useMemo(
    () => calculateDisplayPricing(pricing, currencyContext),
    [pricing, currencyContext],
  );

  const displayCurrencySymbol = currencyContext?.currencySymbol ?? "$";

  return (
    <LazyMotion features={domAnimation}>
      <div
        className={`${fullPage ? "bg-[#191919] lg:pt-48 md:pt-32 pt-24" : "relative"}  ${fullPage ? "" : "bg-[#191919] py-10 overflow-hidden"}`}
      >
        {/* Quota Reset Notification - Only show in full page mode */}
        {fullPage && showQuotaResetNotification && (
          <div className="fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded z-50 flex items-center">
            <span>{t("notifications.quotaReset")}</span>
            <button
              onClick={() => setShowQuotaResetNotification(false)}
              className="ml-4 underline"
            >
              {t("notifications.dismiss")}
            </button>
          </div>
        )}

        {/* Main content - no loading skeleton */}
        <React.Fragment>
          {/* Email entry flow (AuthFlow) - opens EmailEntry step only, no separate auth modal */}
          {showAuthModal && (
            <React.Suspense fallback={null}>
              <AuthFlow
                onClose={() => setShowAuthModal(false)}
                onAuthSuccess={handleAuthSuccess}
              />
            </React.Suspense>
          )}

          <div className="relative z-10 w-full mx-auto px-4 sm:px-6 md:px-8  lg:pl-[90px] lg:pr-[65px] pb-10 sm:pb-20">
            {/* Section Header */}
            <div className="text-center mb-10">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-[#FCFAFA] mb-6 leading-tight">
                <span className="">
                  {pricingCms?.pricingSectionTitle?.trim() || t("title")}
                </span>
              </h1>
              <p className="text-lg md:text-xl font-semibold text-[#FCFAFA] max-w-3xl mx-auto">
                {pricingCms?.pricingSectionDescription?.trim() ||
                  t("description")}
              </p>
              {currencyContext?.disclaimer && (
                <p className="mt-1 text-center text-md font-medium text-[#F5D547]">
                  ( {currencyContext.disclaimer} )
                </p>
              )}
            </div>

            {/* Pricing Toggle */}
            <div className="flex justify-center mb-12">
              <div className="bg-[#191919] rounded-[150px] p-1 inline-flex border border-[#767EF6] ">
                <button
                  className={`px-6 py-2 rounded-[150px] text-sm font-medium transition-all ${
                    !isYearly
                      ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                      : "text-[#F5F5F5]"
                  }`}
                  onClick={() => setIsYearly(false)}
                >
                  {t("toggle.monthly")}
                </button>
                <button
                  className={`px-6 py-2 rounded-[150px] text-sm font-medium transition-all flex flex-wrap items-center justify-center gap-2 ${
                    isYearly
                      ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                      : "text-[#F5F5F5]"
                  }`}
                  onClick={() => setIsYearly(true)}
                >
                  <span>{t("toggle.yearly")}</span>
                  <span className="px-[6px] py-[2px] rounded-md text-black text-xs bg-gradient-to-r from-[#A2C3FF] to-[#E0E7F4]">
                    {t("toggle.save")}
                  </span>
                </button>
              </div>
            </div>

            {/* Pricing Cards */}
            <div
              className={`grid w-full max-w-sm sm:max-w-3xl md:max-w-5xl lg:max-w-6xl ${colsMap[pricingGridColumnKey]} mx-auto grid-cols-1 sm:grid-cols-2 gap-5 md:gap-6 lg:gap-8`}
            >
              {pricingPlans.map((plan) => {
                const ov = planCmsById.get(plan.key);
                const cmsCard = pricingCardCmsDerived(
                  plan.key,
                  ov,
                  plan.features,
                  (key) => t(key as any),
                );

                return (
                  isPricingPlanAvailable(plan.key) && (
                    <div className="min-h-full w-full" key={plan.key}>
                      <PricingCard
                        key={plan.key}
                        planKey={plan.key}
                        onSelect={(selectedPlan) =>
                          handlePlanSelection(
                            selectedPlan as
                              | "hobby"
                              | "pro"
                              | "business"
                              | "enterprise",
                          )
                        }
                        features={cmsCard.features}
                        subTitleKey={plan.subTitleKey}
                        isPricingLoaded={isPricingLoaded}
                        isYearly={isYearly}
                        pricing={displayPricing}
                        currencySymbol={displayCurrencySymbol}
                        disabled={isPlanDisabled(plan.key)}
                        mostPopularLabel={plan.key === "pro"}
                        topBadgeLabel={
                          plan.key === "enterprise" ? "New" : undefined
                        }
                        highlightCard={
                          plan.key === "pro" || plan.key === "enterprise"
                        }
                        highlightVariant={plan.key === "pro" ? "blue" : "green"}
                        ctaVariant={
                          isLoggedIn && isCurrentPlan(plan.key)
                            ? "currentPlan"
                            : "primary"
                        }
                        buttonTextOverride={
                          isLoggedIn && isCurrentPlan(plan.key)
                            ? t("currentPlan")
                            : undefined
                        }
                        customTitle={cmsCard.customTitle}
                        customSubtitle={cmsCard.customSubtitle}
                        customDescription={cmsCard.customDescription}
                        customFeatureLabels={cmsCard.customFeatureLabels}
                        comingSoonLabel={t("plans.enterprise.comingSoon")}
                      />
                    </div>
                  )
                );
              })}
            </div>
          </div>

          {/* Full Page Features - Only show when fullPage is true */}
          {fullPage && (
            <div className="container mx-auto px-4 py-0">
              {/* Extra Generations Section */}
              {userPackage &&
                (userPackage === "pro" || userPackage === "business") &&
                aiCodeGenLimitReached &&
                !renewalDue && (
                  <div className="w-full flex justify-center mt-10">
                    <div className="bg-gradient-to-b from-[#303137] to-[#000000] rounded-[40px] p-8 flex flex-col items-center max-w-xl w-full">
                      <h3 className="text-xl font-bold text-[#FCFAFA] mb-2">
                        {t("extraCredits.title")}
                      </h3>
                      <p className="text-[#F5F5F5] mb-4 text-center">
                        {t("extraCredits.description")}
                      </p>
                      <button
                        className="px-6 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium text-sm hover:opacity-90 transition-opacity"
                        onClick={() => setShowExtraGenModal(true)}
                      >
                        {t("extraCredits.button")}
                      </button>
                    </div>
                  </div>
                )}

              {/* Comparison Table Section */}
              <ComparisionTable
                subscriptionSlot={subscriptionSlot}
                isYearly={isYearly}
                comparisonDefaultPlan={userPackage ?? "hobby"}
                initiateCheckout={initiateCheckout}
              />

              {/* Pricing FAQ Section */}
              <PricingFAQ items={faqItems} />

              {/* Start Building Banner*/}
              <StartBuilding quoteKey="pricing" className="" />

              {/* Extra Generations Modal */}
              {showExtraGenModal && (
                <div
                  className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 overflow-y-auto"
                  onClick={() => {
                    setShowExtraGenModal(false);
                    setExtraGenAmount("");
                    setExtraGenCalculated(0);
                    setExtraGenError("");
                  }}
                >
                  <div
                    className="bg-gradient-to-b from-[#303137] to-[#000000] rounded-[20px] max-w-md w-full p-8 border border-gray-800 relative"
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
                      Enter the amount you want to spend. You'll see how many
                      extra generations you'll get.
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
                        You will get <b>{extraGenCalculated}</b> extra AI code
                        generations.
                      </div>
                    )}
                    {extraGenError && (
                      <div className="mb-4 text-red-500 text-sm">
                        {extraGenError}
                      </div>
                    )}
                    <button
                      className="w-full bg-[#3541ED] text-[#FCFAFA] rounded-[150px] py-3 font-medium hover:opacity-90 transition-opacity"
                      disabled={
                        extraGenLoading ||
                        !extraGenAmount ||
                        extraGenCalculated <= 0
                      }
                      onClick={() => {
                        setShowExtraGenModal(false);
                        setShowExtraGenPaymentModal(true);
                      }}
                    >
                      {extraGenLoading
                        ? "Processing..."
                        : "Continue to Payment"}
                    </button>
                  </div>
                </div>
              )}

              {/* Payment Method Modal for Extra Generations */}
              <PaymentMethodModal
                showModal={showExtraGenPaymentModal}
                setShowModal={setShowExtraGenPaymentModal}
                onSelectPaymentMethod={(method) => {
                  setShowExtraGenPaymentModal(false);
                  if (method === "card") {
                    handleBuyExtraGenerations();
                  }
                }}
                selectedPlan={userPackage}
                isYearly={false}
                autoRenewal={autoRenewal}
                setAutoRenewal={setAutoRenewal}
                showAutoRenewalCheckbox={false}
              />

              {/* Subscription Warning Modal */}
              {showSubscriptionWarning && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-50 p-4 overflow-y-auto">
                  <div className="bg-gradient-to-b from-[#303137] to-[#000000] p-8 rounded-[40px] text-center max-w-md w-full border border-gray-700">
                    <h2 className="text-xl font-bold mb-4 text-[#FCFAFA]">
                      Active Subscription Detected
                    </h2>
                    <p className="mb-6 text-[#F5F5F5]">
                      {subscriptionWarningMessage}
                    </p>
                    {cancelSuccess ? (
                      <div className="mb-4 text-green-400 font-semibold">
                        Your subscription has been canceled. Now you can
                        continue.
                      </div>
                    ) : (
                      <button
                        className="px-6 py-3 rounded-[150px] bg-[#3541ED] text-[#FCFAFA] font-medium hover:opacity-90 transition-opacity w-full"
                        onClick={async () => {
                          setCancelLoading(true);
                          setCancelSuccess(false);
                          try {
                            const res = await fetch(
                              "/api/subscription/cancel",
                              {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ email }),
                              },
                            );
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
                        {cancelLoading
                          ? "Processing..."
                          : "Cancel Subscription"}
                      </button>
                    )}
                    <button
                      className="px-6 py-3 rounded-[150px] bg-transparent border border-[#767EF6] text-[#F5F5F5] hover:text-[#767EF6] font-medium mt-4 w-full hover:opacity-90 transition-opacity"
                      onClick={() => setShowSubscriptionWarning(false)}
                      disabled={cancelLoading}
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </React.Fragment>
      </div>
    </LazyMotion>
  );
};

export default PricingSection;
