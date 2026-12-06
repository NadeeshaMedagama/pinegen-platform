"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { fetchUserAuth } from "@/app/lib/authUtils";
import getConfig from "@/app/utils/config";
import { ROUTES, routeHelpers } from "@/lib/routes";
import {
  fetchUserBillingPackage,
  shouldRedirectToAppWithoutCheckout,
  tryStartPaddleCheckout,
} from "@/lib/paidCheckoutFlow";
import ReferralCurrentPackageCard from "./ReferralCurrentPackageCard";
import ReferralDashboardHeader from "./ReferralDashboardHeader";
import ReferralDashboardTopBar from "./ReferralDashboardTopBar";
import ReferralEarnCard from "./ReferralEarnCard";
import ReferralStepsGrid from "./ReferralStepsGrid";
import ReferralStatsSection, { type ReferralStats } from "./ReferralStatsSection";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import { useLocale } from "@/app/lib/useLocale";
import type { ReferralDetailStats } from "@/lib/referral/getReferralDetails";
import type { ReferralMeResponse } from "@/lib/referral/referralMeTypes";

const AppPricingModal = dynamic(
  () =>
    import("@/app/app/components/modals/AppPricingModal").then((mod) => ({
      default: mod.AppPricingModal,
    })),
  { ssr: false },
);

/** Thrown when /api/referral/me returns 401 so the UI keeps loading during redirect. */
class ReferralSessionExpiredError extends Error {
  override name = "ReferralSessionExpiredError";
}

const SESSION_REDIRECT_FALLBACK_MS = 6000;

const EMPTY_DETAIL_STATS: ReferralDetailStats = {
  linkClicks: 0,
  signups: 0,
  verifiedUsers: 0,
  proReferrals: 0,
  businessReferrals: 0,
  creditsEarned: 0,
};

const ReferralDashboardClient: React.FC = () => {
  const router = useRouter();
  const locale = useLocale();
  const { getTranslation } = useSafeTranslation("Referrals.dashboard");
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [referralLink, setReferralLink] = useState("");
  const [stats, setStats] = useState<ReferralStats>({
    totalCredits: 0,
    availableCredits: 0,
    pendingCredits: 0,
  });
  const [detailStats, setDetailStats] =
    useState<ReferralDetailStats>(EMPTY_DETAIL_STATS);
  const [referredUsers, setReferredUsers] = useState<
    ReferralMeResponse["users"]
  >([]);
  const [usersPagination, setUsersPagination] = useState<
    ReferralMeResponse["pagination"]
  >({ page: 1, total: 0, pageSize: 5 });
  const [usersPage, setUsersPage] = useState(1);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [usersLoadWarning, setUsersLoadWarning] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [profileName, setProfileName] = useState<string | undefined>();
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [sessionRedirectFallback, setSessionRedirectFallback] = useState(false);

  const apiUrl = getConfig().BACKEND_URL;
  const sessionRedirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const sessionSignInLinkRef = useRef<HTMLAnchorElement>(null);
  const loadGenerationRef = useRef(0);
  const committedPageRef = useRef(1);
  const authReadyRef = useRef(false);
  const bootstrapDoneRef = useRef(false);

  const handlePlanSelected = useCallback(
    (
      plan: "pro" | "business" | "enterprise",
      billingType: "monthly" | "yearly",
      email: string,
    ) => {
      setShowPricingModal(false);

      void (async () => {
        try {
          const intentYearly = billingType === "yearly";
          const sub = await fetchUserBillingPackage(apiUrl, email);
          const userPkg = sub?.package ?? "hobby";
          const userBill = sub?.billingType ?? "monthly";

          if (
            shouldRedirectToAppWithoutCheckout({
              userPackage: userPkg,
              userBilling: userBill,
              intentPlan: plan,
              intentYearly,
            })
          ) {
            return;
          }

          if (
            tryStartPaddleCheckout({
              plan,
              intentYearly,
              email,
              returnPath: ROUTES.REFERRAL_DASHBOARD,
            })
          ) {
            return;
          }

          const response = await fetch("/api/auth/checkout-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "subscription",
              productName: `${
                plan === "business"
                  ? "Business"
                  : plan === "enterprise"
                    ? "Enterprise"
                    : "Pro"
              } Plan (${billingType === "yearly" ? "Annual" : "Monthly"})`,
              productPrice: 0,
              productDiscount: 0,
              origin: window.location.origin,
              email,
              plan,
              billing: billingType,
              autoRenewal: true,
              returnPath: ROUTES.REFERRAL_DASHBOARD,
            }),
          });

          const data = await response.json();
          if (!response.ok || !data?.url) {
            throw new Error(data?.error || "Failed to start Stripe checkout.");
          }

          window.location.assign(data.url);
        } catch {
          const qp = new URLSearchParams({
            type: "subscription",
            plan,
            billing: billingType,
            email,
            from: ROUTES.REFERRAL_DASHBOARD,
          });
          window.location.assign(`/payment-failed?${qp.toString()}`);
        }
      })();
    },
    [apiUrl],
  );

  const applyReferralMeResponse = useCallback((data: ReferralMeResponse) => {
    if (!data.usersOnly) {
      if (data.referralLink) setReferralLink(data.referralLink);
      if (data.stats) {
        setStats({
          totalCredits: data.stats.totalCredits ?? 0,
          availableCredits: data.stats.availableCredits ?? 0,
          pendingCredits: data.stats.pendingCredits ?? 0,
        });
      }
      if (data.detailStats) {
        setDetailStats(data.detailStats);
      }
    }
    if (data.errors?.users) {
      setUsersLoadWarning(
        getTranslation(
          "usersLoadWarning",
          "Could not load your referral list. Your stats and link are still available.",
        ),
      );
    } else {
      setReferredUsers(data.users ?? []);
      if (data.pagination) {
        setUsersPagination(data.pagination);
      }
      setUsersLoadWarning("");
    }
    setLoadError("");
  }, [getTranslation]);

  const scheduleSignupRedirect = useCallback(
    (generation: number) => {
      setUsersLoading(false);
      setLoading(true);
      setSessionRedirectFallback(false);
      setLoadError("");
      router.replace(routeHelpers.signupRedirect(ROUTES.REFERRAL_DASHBOARD));
      if (sessionRedirectTimerRef.current) {
        clearTimeout(sessionRedirectTimerRef.current);
      }
      sessionRedirectTimerRef.current = setTimeout(() => {
        if (generation !== loadGenerationRef.current) return;
        setSessionRedirectFallback(true);
        setLoadError(
          getTranslation(
            "sessionExpired",
            "Your session has expired. Please sign in again to view your referral dashboard.",
          ),
        );
      }, SESSION_REDIRECT_FALLBACK_MS);
    },
    [getTranslation, router],
  );

  const loadReferralData = useCallback(
    async (page: number, signal?: AbortSignal) => {
      const url =
        page > 1
          ? `/api/referral/me?page=${page}&usersOnly=1`
          : "/api/referral/me";
      const res = await fetch(url, {
        credentials: "include",
        cache: "no-store",
        signal,
      });
      if (res.status === 401) {
        throw new ReferralSessionExpiredError();
      }
      if (!res.ok) {
        throw new Error("Failed to load referral dashboard");
      }
      return (await res.json()) as ReferralMeResponse;
    },
    [],
  );

  useEffect(() => {
    if (!sessionRedirectFallback) return;
    sessionSignInLinkRef.current?.focus();
  }, [sessionRedirectFallback]);

  useEffect(() => {
    return () => {
      if (sessionRedirectTimerRef.current) {
        clearTimeout(sessionRedirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    authReadyRef.current = false;
    bootstrapDoneRef.current = false;
    committedPageRef.current = 1;
    setUsersPage(1);
    setSessionRedirectFallback(false);
  }, [locale]);

  useEffect(() => {
    const controller = new AbortController();
    const generation = ++loadGenerationRef.current;
    let cancelled = false;
    const isBootstrap = !bootstrapDoneRef.current;
    const isPageOnly = bootstrapDoneRef.current && usersPage > 1;

    async function run() {
      if (isBootstrap) {
        setLoading(true);
      } else if (isPageOnly) {
        setUsersLoading(true);
      } else {
        setUsersLoading(true);
      }
      setLoadError("");
      setUsersLoadWarning("");

      let redirectingToSignup = false;

      if (!authReadyRef.current) {
        const auth = await fetchUserAuth(true);
        if (cancelled || generation !== loadGenerationRef.current) return;

        if (!auth.isAuthenticated) {
          redirectingToSignup = true;
          scheduleSignupRedirect(generation);
          return;
        }

        setUserEmail(auth.user?.email ?? "");
        setProfileName(auth.user?.profileName);
        authReadyRef.current = true;
      }

      try {
        const data = await loadReferralData(usersPage, controller.signal);
        if (cancelled || generation !== loadGenerationRef.current) {
          return;
        }

        applyReferralMeResponse(data);
        if (!data.errors?.users) {
          committedPageRef.current = usersPage;
        } else if (usersPage !== committedPageRef.current) {
          setUsersPage(committedPageRef.current);
        }
        bootstrapDoneRef.current = true;
      } catch (error) {
        if (cancelled || generation !== loadGenerationRef.current) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (error instanceof ReferralSessionExpiredError) {
          redirectingToSignup = true;
          scheduleSignupRedirect(generation);
          return;
        }

        if (bootstrapDoneRef.current && usersPage !== committedPageRef.current) {
          setUsersPage(committedPageRef.current);
          setUsersLoadWarning(
            getTranslation(
              "usersPageError",
              "Could not load this page of referrals. Showing your last loaded page.",
            ),
          );
          return;
        }

        setLoadError(
          getTranslation(
            "loadError",
            "Could not load your referral data. Please refresh the page.",
          ),
        );
      } finally {
        if (generation === loadGenerationRef.current && !redirectingToSignup) {
          setLoading(false);
          setUsersLoading(false);
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    applyReferralMeResponse,
    getTranslation,
    loadReferralData,
    locale,
    scheduleSignupRedirect,
    usersPage,
  ]);

  const handleUsersPageChange = (nextPage: number) => {
    setUsersPage(nextPage);
  };

  const handleSendInvite = async (email: string) => {
    setInviteLoading(true);
    try {
      const res = await fetch("/api/referral/invite", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.status === 401) {
        ++loadGenerationRef.current;
        authReadyRef.current = false;
        void router.replace(
          routeHelpers.signupRedirect(ROUTES.REFERRAL_DASHBOARD),
        );
        throw new Error(
          getTranslation(
            "sessionExpired",
            "Your session has expired. Please sign in again to view your referral dashboard.",
          ),
        );
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to send invitation");
      }
    } finally {
      setInviteLoading(false);
    }
  };

  const showEarnCard = Boolean(referralLink) || !loadError;

  if (loading) {
    return (
      <div key={locale} className="min-h-screen bg-[#0a0a0a] text-[#FCFAFA]">
        <ReferralDashboardTopBar onUpgradePlan={() => setShowPricingModal(true)} />
        <AppPricingModal
          showModal={showPricingModal}
          setShowModal={setShowPricingModal}
          userEmail={userEmail}
          isLoggedIn={Boolean(userEmail)}
          apiUrl={apiUrl}
          onPlanSelected={handlePlanSelected}
        />
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] gap-4 px-6 text-center">
          {!sessionRedirectFallback ? (
            <div
              className="animate-spin w-10 h-10 border-2 border-[#3541ED]/30 border-t-[#3541ED] rounded-full"
              aria-hidden
            />
          ) : null}
          {sessionRedirectFallback && loadError ? (
            <div
              role="alert"
              aria-live="polite"
              className="max-w-md text-sm text-red-300"
            >
              {loadError}
              <div className="mt-4">
                <a
                  ref={sessionSignInLinkRef}
                  href={routeHelpers.signupRedirect(ROUTES.REFERRAL_DASHBOARD)}
                  className="text-[#767EF6] hover:text-[#3541ED] font-medium underline"
                >
                  {getTranslation("sessionExpiredSignIn", "Sign in")}
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div key={locale} className="min-h-screen bg-[#0a0a0a] text-[#FCFAFA]">
      <ReferralDashboardTopBar
        userEmail={userEmail}
        profileName={profileName}
        onUpgradePlan={() => setShowPricingModal(true)}
      />
      <AppPricingModal
        showModal={showPricingModal}
        setShowModal={setShowPricingModal}
        userEmail={userEmail}
        isLoggedIn
        apiUrl={apiUrl}
        onPlanSelected={handlePlanSelected}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-8 sm:pb-16 md:pt-8 md:pb-16 lg:pt-5 lg:pb-20 xl:pt-4">
        <ReferralDashboardHeader />

        <div className="flex flex-col gap-26 sm:gap-20 lg:gap-26">
          {loadError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {loadError}
            </div>
          ) : null}

          {showEarnCard ? (
            <ReferralEarnCard
              referralLink={referralLink}
              onSendInvite={handleSendInvite}
              inviteLoading={inviteLoading}
            />
          ) : null}

          {userEmail ? (
            <ReferralCurrentPackageCard userEmail={userEmail} />
          ) : null}

          <ReferralStepsGrid className="mt-10 sm:mt-10 lg:mt-24" />

          <ReferralStatsSection
            stats={stats}
            detailStats={detailStats}
            users={referredUsers}
            pagination={usersPagination}
            onPageChange={handleUsersPageChange}
            usersLoadWarning={usersLoadWarning}
            usersLoading={usersLoading}
          />
        </div>
      </div>
    </div>
  );
};

export default ReferralDashboardClient;
