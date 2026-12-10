
import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { usePathname, useSearchParams } from "next/navigation";
import AuthFlow from "../auth/AuthFlow";
import { useTranslations } from "next-intl";
import logger from "@/lib/logger";
import { ROUTES, routeHelpers } from "@/lib/routes";

import {
  getUserSubscriptionSlot,
  isPricingCandidateCurrent,
  isPricingCandidateDisabled,
} from "@/lib/pricingPlanRules";
import PricingCard from "../pricing/PricingCard";
import Image from "next/image";
import GhostBtn from "../GhostBtn";
import getConfig from "@/app/utils/config";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { usePricingPlanCmsById } from "@/app/hooks/usePricingPlanCmsById";
import { usePricingCms } from "@/app/contexts/PricingCmsContext";
import { pricingCardCmsDerived } from "@/lib/cms/pricing-card-cms-props";
import { ENTERPRISE_PRICING_CONFIG } from "@/config/enterprise-pricing";
import {
  resolveUserSubscriptionSnapshot,
  shouldRedirectToAppAfterLoginIntent,
  shouldRedirectToAppWithoutCheckout,
  tryStartPaddleCheckout,
} from "@/lib/paidCheckoutFlow";
import {
  getAvailablePricingPlansDetails,
  isPricingPlanAvailable,
} from "@/app/lib/centralizedPricingPlans";
import { calculateDisplayPricing } from "@/lib/pricing/cardPrices";
import type { PricingCurrencyContext } from "../pricing/pricingCurrencyContext";
import { isGccLandingPath } from "@/app/lib/gccLandingPath";

//icons
const PAYMENT_METHODS = [
  { id: 1, name: "Visa", icon: "/images/payment-methods/1.webp" },
  { id: 2, name: "PayPal", icon: "/images/payment-methods/2.webp" },
  { id: 3, name: "Mastercard", icon: "/images/payment-methods/3.webp" },
  { id: 4, name: "American Express", icon: "/images/payment-methods/4.webp" },
  { id: 5, name: "Discover", icon: "/images/payment-methods/5.webp" },
  { id: 6, name: "Maestro", icon: "/images/payment-methods/6.webp" },
  { id: 7, name: "Bank Transfer", icon: "/images/payment-methods/7.webp" },
  { id: 8, name: "UnionPay", icon: "/images/payment-methods/8.webp" },
  { id: 9, name: "Apple Pay", icon: "/images/payment-methods/9.webp" },
  { id: 10, name: "Google Pay", icon: "/images/payment-methods/10.webp" },
  { id: 11, name: "JCB", icon: "/images/payment-methods/11.webp" },
  { id: 12, name: "Diners Club", icon: "/images/payment-methods/12.webp" },
  { id: 13, name: "Cash App Pay", icon: "/images/payment-methods/13.webp" },
  { id: 14, name: "Link", icon: "/images/payment-methods/14.webp" },
  { id: 15, name: "Bitcoin", icon: "/images/payment-methods/15.webp" },
];

// card content
const plans = [
  {
    key: "hobby",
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
    key: "pro",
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
    key: "business",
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
    key: "enterprise",
    features: ENTERPRISE_PRICING_CONFIG.features,
    subTitleKey: "forInstitutions",
  },
];

interface PricingData {
  proMonthly: number;
  proYearly: number;
  businessMonthly: number;
  businessYearly: number;
  enterpriseMonthly: number;
  enterpriseYearly: number;
}

type PlanKey = "hobby" | "pro" | "business" | "enterprise";
type BillingCycle = "monthly" | "yearly";

const DEFAULT_PRICING = {
  proMonthly: 20,
  proYearly: 192,
  businessMonthly: 55,
  businessYearly: 528,
  enterpriseMonthly: ENTERPRISE_PRICING_CONFIG.monthly,
  enterpriseYearly: ENTERPRISE_PRICING_CONFIG.yearly,
};

function HeroPricingSectionInner({
  currencyContext = null,
}: {
  currencyContext?: PricingCurrencyContext | null;
}) {
  const t = useTranslations("Pricing");
  const pricingCms = usePricingCms();
  const planCmsById = usePricingPlanCmsById();
  const pathname = usePathname() || "/";
  const isGccLandingPage = isGccLandingPath(pathname);
  const searchParams = useSearchParams();
  const { getLocalizedRoute } = useLocalizedRoute();


  const [isYearly, setIsYearly] = useState(false);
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
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [userPackage, setUserPackage] = useState<PlanKey | null>(null);
  const [billingType, setBillingType] = useState<BillingCycle>("monthly");

  const checkoutInProgressRef = useRef(false);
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
    async function fetchUser() {
      setIsCheckingAuth(true);

      try {
        if (typeof window === "undefined") {
          setIsCheckingAuth(false);
          return;
        }

        const resetUserState = () => {
          setIsLoggedIn(false);
          setEmail("");
          setUserPackage(null);
          setBillingType("monthly");
        };

        const res = await fetch("/api/auth/user", {
          method: "GET",
          credentials: "include",
        });

        if (!res.ok) {
          resetUserState();
          return;
        }

        const data = await res.json();
        if (!data.user?.email) {
          resetUserState();
          return;
        }

        setIsLoggedIn(true);
        setEmail(data.user.email);

        const packageType: PlanKey =
          data.user.package === "pro" ||
            data.user.package === "business" ||
            data.user.package === "enterprise"
            ? data.user.package
            : "hobby";
        setUserPackage(packageType);

        try {
          // We still need package metadata because billing cycle determines whether
          // a candidate plan is the current plan or a downgrade.
          const pkgRes = await fetch(
            `${apiUrl}/user-packages?email=${encodeURIComponent(data.user.email)}`,
          );
          if (pkgRes.ok) {
            const pkgJson = await pkgRes.json();
            const pkgData = pkgJson?.data ?? pkgJson ?? null;
            const effectivePackage: PlanKey =
              pkgData.package === "pro" ||
                pkgData.package === "business" ||
                pkgData.package === "enterprise"
                ? pkgData.package
                : "hobby";
            setUserPackage(effectivePackage);
            setBillingType(
              pkgData?.billingType === "yearly" ? "yearly" : "monthly",
            );
            setIsYearly(pkgData?.billingType === "yearly");
          }
        } catch (error) {
          logger.error(
            "Error fetching package info",
            error instanceof Error ? error : new Error(String(error)),
            {
              component: "HeroPricingSection",
              function: "fetchUser",
            },
          );
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          logger.error("Error in fetchUser", err, {
            component: "HeroPricingSection",
            function: "fetchUser",
          });
        }
        setIsLoggedIn(false);
        setEmail("");
        setUserPackage(null);
        setBillingType("monthly");
      } finally {
        setIsCheckingAuth(false);
      }
    }

    fetchPricing();
    fetchUser();
  }, []);

  const fetchPricing = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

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
      if (error instanceof Error && error.name !== "AbortError") {
        logger.error("Error fetching pricing", error, {
          component: "HeroPricingSection",
          function: "fetchPricing",
        });
      }
      setIsPricingLoaded(true);
    }
  };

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

      if (tryStartPaddleCheckout({ plan: "pro", intentYearly: yearly, email })) {
        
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
            component: "HeroPricingSection",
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
          component: "HeroPricingSection",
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
        tryStartPaddleCheckout({ plan: "business", intentYearly: yearly, email })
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
          component: "HeroPricingSection",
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
          component: "HeroPricingSection",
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

  const subscriptionSlot = getUserSubscriptionSlot(
    isLoggedIn,
    userPackage,
    billingType,
  );

  const isPlanDisabled = (plan: PlanKey) =>
    isPricingCandidateDisabled(subscriptionSlot, plan, isYearly);

  const isCurrentPlan = (plan: PlanKey) =>
    isPricingCandidateCurrent(subscriptionSlot, plan, isYearly);

  const handlePlanSelection = async (plan: PlanKey) => {
    // Matching the full pricing page behavior: clicking the active plan should
    // take the user into the app instead of sending them through checkout again.
    if (!isPricingPlanAvailable(plan)) return;
    if (isCurrentPlan(plan)) {
      window.location.href = ROUTES.APP;
      return;
    }
    if (isPlanDisabled(plan)) return;

    await initiateCheckout(plan);
  };

  const handleAuthSuccess = async () => {
    setShowAuthModal(false);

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
        { component: "HeroPricingSection", function: "handleAuthSuccess" },
      );
    }
  };

  const initiateCheckout = async (
    plan: "hobby" | "pro" | "business" | "enterprise",
    retryCount = 0,
  ) => {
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
            await new Promise((r) => setTimeout(r, 250));
          }

          if (userRes && userRes.ok) {
            checkoutInProgressRef.current = false;
            
            window.location.href = ROUTES.APP;
            return;
          }
        } catch (err) {
          logger.error(
            "Error validating session before app redirect",
            err instanceof Error ? err : new Error(String(err)),
            {
              component: "HeroPricingSection",
              function: "initiateCheckout",
              plan: "hobby",
            },
          );
        }
        checkoutInProgressRef.current = false;
      }

      if (isCheckingAuth && retryCount < 10) {
        checkoutInProgressRef.current = true;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return initiateCheckout(plan, retryCount + 1);
      }

      if (!isLoggedIn) {
        checkoutInProgressRef.current = false;
        const billing = isYearly ? "yearly" : "monthly";
        const returnUrl =
          plan === "hobby"
            ? ROUTES.APP
            : `${pathname}?plan=${plan}&billing=${billing}`;
        window.location.href = routeHelpers.loginRedirect(returnUrl);
        return;
      }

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
      checkoutInProgressRef.current = false;
      logger.error(
        "Error in initiateCheckout",
        error instanceof Error ? error : new Error(String(error)),
        { component: "HeroPricingSection", function: "initiateCheckout", plan },
      );
      setErrorMessage("An error occurred. Please try again.");
    }
  };

  useEffect(() => {
    const plan = searchParams.get("plan");
    const billing = searchParams.get("billing");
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
  }, [searchParams]);

  useEffect(() => {
    if (isCheckingAuth || !isLoggedIn || !email?.includes("@")) return;
    if (!isPricingLoaded) return;

    const plan = searchParams.get("plan");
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

    const billingParam = searchParams.get("billing");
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
    isCheckingAuth,
    isLoggedIn,
    email,
    isPricingLoaded,
    searchParams,
    isYearly,
    apiUrl,
  ]);

  const colsMap = {
    1: "xl:grid-cols-1 xl:max-w-80",
    2: "xl:grid-cols-2 xl:max-w-2xl",
    3: "xl:grid-cols-3 xl:max-w-5xl",
    4: "xl:grid-cols-4 xl:max-w-[1380px]",
    5: "xl:grid-cols-5 xl:max-w-full",
    6: "xl:grid-cols-6 xl:max-w-full",
    7: "xl:grid-cols-7 xl:max-w-full",
    8: "xl:grid-cols-8 xl:max-w-full"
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
    <section className={"relative bg-[#191919] py-20 overflow-hidden"}>
      <>
        {showAuthModal && (
          <Suspense fallback={null}>
            <AuthFlow
              onClose={() => setShowAuthModal(false)}
              onAuthSuccess={handleAuthSuccess}
            />
          </Suspense>
        )}

        <div className="relative z-10 w-full mx-auto px-4 sm:px-6 md:px-8  lg:pl-[90px] lg:pr-[65px] ">
          <div className="text-center">
            <m.h2
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-3 sm:mb-4 md:mb-6 text-2xl md:text-3xl lg:text-[40px] !leading-8 md:!leading-10 lg:!leading-[55px] text-center mx-auto"
              style={{
                fontStyle: "normal",
                fontWeight: 800,
              }}
            >
              <div className="text-[#767EF6]">
                {pricingCms?.pricingSectionTitle?.trim() || t("title")}
              </div>
            </m.h2>

            <m.p
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-center text-[#FCFAFA] mb-3 sm:mb-4 md:mb-6 max-w-[890px] mx-auto px-4 
              md:text-lg lg:text-[24px] whitespace-pre-line !leading-6 md:!leading-7 lg:!leading-[40px]"
              style={{
                fontWeight: 600,
              }}
            >
              {pricingCms?.pricingSectionDescription?.trim() ||
                t("description")}
            </m.p>
            {currencyContext?.disclaimer && (
              <p className="mt-1 text-center text-md font-medium text-[#F5D547]">
                ( {currencyContext.disclaimer} )
              </p>
            )}
          </div>

          {errorMessage && (
            <p className="text-center text-red-400 text-sm mt-4">
              {errorMessage}
            </p>
          )}
          {loadingPlan && (
            <p className="text-center text-[#F5F5F5]/60 text-sm mt-2">
              {t("loading")}
            </p>
          )}

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex justify-center mt-6 sm:mt-8 md:mt-12 w-full"
          >
            <div className="bg-[#191919] rounded-full p-1 flex border border-[#767EF6]">
              {/* Monthly */}
              <button
                onClick={() => setIsYearly(false)}
                className={`px-8 py-2 rounded-full text-sm font-medium transition-all flex items-center justify-center ${!isYearly
                  ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                  : "text-[#F5F5F5]"
                  }`}
              >
                {t("toggle.monthly")}
              </button>

              {/* Yearly */}
              <button
                onClick={() => setIsYearly(true)}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex flex-wrap items-center justify-center gap-2 ${isYearly
                  ? "bg-gradient-to-r from-[#000000] to-[#2A2B30] text-[#767EF6] border border-[#767EF6]"
                  : "text-[#F5F5F5]"
                  }`}
              >
                <p>{t("toggle.yearly")}</p>

                <p className="px-[6px] py-[2px] rounded-md text-black text-xs bg-gradient-to-r from-[#A2C3FF] to-[#E0E7F4]">
                  {t("toggle.save")}
                </p>
              </button>
            </div>
          </m.div>

          <div className={`grid w-full grid-cols-1 sm:grid-cols-2 ${colsMap[pricingGridColumnKey]} gap-5 md:gap-6 lg:gap-8 mt-12 sm:mt-24 mx-auto`}>
            {plans.map((plan, index) => {
              const ov = planCmsById.get(plan.key);
              const cmsCard = pricingCardCmsDerived(
                plan.key,
                ov,
                plan.features,
                (key) => t(key as any),
              );

              return isPricingPlanAvailable(plan.key) && (
                <m.div
                  className="min-h-full w-full min-w-0"
                  key={plan.key}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.15,
                  }}
                >
                  <PricingCard
                    planKey={plan.key}
                    onSelect={(selectedPlan) =>
                      void handlePlanSelection(selectedPlan as PlanKey)
                    }
                    features={cmsCard.features}
                    isPricingLoaded={isPricingLoaded}
                    isYearly={isYearly}
                    pricing={displayPricing}
                    currencySymbol={displayCurrencySymbol}
                    mostPopularLabel={plan.key === "pro"}
                    topBadgeLabel={
                      plan.key === "enterprise" ? "New" : undefined
                    }
                    highlightCard={plan.key === "enterprise" || plan.key === "pro"}
                    highlightVariant={plan.key === "pro" ? "blue" : "green"}
                    subTitleKey={plan.subTitleKey}
                    disabled={isPlanDisabled(plan.key as PlanKey)}
                    ctaVariant={
                      isLoggedIn && isCurrentPlan(plan.key as PlanKey)
                        ? "currentPlan"
                        : "primary"
                    }
                    buttonTextOverride={
                      isLoggedIn && isCurrentPlan(plan.key as PlanKey)
                        ? t("currentPlan")
                        : plan.key === "enterprise"
                          ? t("plans.enterprise.getStarted")
                          : undefined
                    }
                    customTitle={
                      cmsCard.customTitle ??
                      (plan.key === "enterprise"
                        ? t("plans.enterprise.name")
                        : undefined)
                    }
                    customSubtitle={
                      cmsCard.customSubtitle ??
                      (plan.key === "enterprise"
                        ? t("plans.enterprise.forInstitutions")
                        : undefined)
                    }
                    customDescription={
                      cmsCard.customDescription ??
                      (plan.key === "enterprise" && !cmsCard.customTitle
                        ? t("plans.enterprise.description")
                        : undefined)
                    }
                    customFeatureLabels={cmsCard.customFeatureLabels}
                    comingSoonLabel={t("plans.enterprise.comingSoon")}
                  />
                </m.div>
              )
            })}

          </div>

          {!isGccLandingPage && (
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="w-full flex items-center justify-center mt-12"
            >
              <GhostBtn
                route={getLocalizedRoute(ROUTES.PRICING)}
                fallbackText="Compare All Features"
                translationKey="CompareAllFeaturesBtn"
                translationNamespace="Pricing"
              />
            </m.div>
          )}

          <m.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="font-semibold text-[#F5F5F5] text-center mt-14 md:text-lg lg:text-xl"
          >
            {t("paymentsText1")}
            <span className="text-[#767EF6]">{t("paymentsText2")}</span>
          </m.h2>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="max-w-[720px] mx-auto flex items-center justify-center flex-wrap gap-3 mt-14"
          >
            {PAYMENT_METHODS.map((item) => {
              return (
                <div key={item.id}>
                  <Image
                    src={item.icon}
                    alt={item.name}
                    width={80}
                    height={80}
                    className="sm:h-12 h-8 w-auto"
                  />
                </div>
              );
            })}
          </m.div>
        </div>
      </>
    </section>
    </LazyMotion>
  );
}

export default function HeroPricingSection({
  currencyContext = null,
}: {
  currencyContext?: PricingCurrencyContext | null;
}) {
  return (
    <Suspense fallback={null}>
      <HeroPricingSectionInner currencyContext={currencyContext} />
    </Suspense>
  );
}
