"use client";

import React, { useEffect, useState, useCallback } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import TopLinkBanner from "./TopLinkBanner";
import StatCards from "./StatCards";
import EarningsChart from "./EarningsChart";
import NextPayoutCard from "./NextPayoutCard";
import ReferralActivityTable from "./ReferralActivityTable";
import LinkCard from "./LinkCard";
import QuickLinksGrid from "./QuickLinksGrid";
import GettingStartedCard from "./GettingStartedCard";
import PerformanceView from "./PerformanceView";
import LinkView from "./LinkView";
import BenefitsView from "./BenefitsView";
import ResourcesView from "./ResourcesView";
import SupportView from "./SupportView";
import WithdrawModal from "./WithdrawModal";
import ShareModal from "./ShareModal";
import MonthlyTableModal from "./MonthlyTableModal";
import type { AffiliateDashboardData } from "@/lib/affiliates/types";

export default function AffiliateDashboardClient() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AffiliateDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  const [activeSection, setActiveSection] = useState<string>("dashboard");

  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncSectionFromUrl = () => {
      const hash = window.location.hash.replace("#", "").toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const target = (params.get("tab") || params.get("section") || hash).toLowerCase();
      const valid = ["dashboard", "performance", "affiliate-link", "benefits", "resources", "support"];
      if (valid.includes(target)) {
        setActiveSection(target);
      }
    };
    syncSectionFromUrl();
    window.addEventListener("hashchange", syncSectionFromUrl);
    return () => window.removeEventListener("hashchange", syncSectionFromUrl);
  }, []);

  const handleSelectSection = (section: string) => {
    setActiveSection(section);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${section}`);
    }
  };

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRequiresAuth(false);
    try {
      const res = await fetch("/api/affiliates/me", {
        credentials: "include",
        cache: "no-store",
      });

      if (res.status === 401) {
        setRequiresAuth(true);
        return;
      }

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        throw new Error(errorJson.error || "Failed to load dashboard");
      }

      const resData: AffiliateDashboardData = await res.json();
      setData(resData);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  if (requiresAuth) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return (
      <div className="pt-[84px] min-h-screen bg-[#0D0C10] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[#3541ED]/30 border-t-[#3541ED] rounded-full animate-spin" />
          <span className="text-xs text-[#9CA3AF] font-medium">
            Redirecting to login...
          </span>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    if (error) {
      return (
        <div className="pt-[84px] min-h-screen bg-[#0D0C10] text-white flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[#181720] border border-red-500/20 text-center space-y-4">
            <p className="text-sm text-red-400 font-medium">
              {error || "Unable to load dashboard data."}
            </p>
            <button
              type="button"
              onClick={() => void fetchDashboardData()}
              className="px-5 py-2 rounded-xl bg-[#21202c] hover:bg-[#2c2b3d] text-xs font-semibold text-white transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="pt-[84px] min-h-screen bg-[#0D0C10] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[#3541ED]/30 border-t-[#3541ED] rounded-full animate-spin" />
          <span className="text-xs text-[#9CA3AF] font-medium">
            Loading Partner Dashboard...
          </span>
        </div>
      </div>
    );
  }

  const {
    partner,
    metrics,
    nextPayout,
    affiliateLink,
    earningsOverview,
    recentActivity,
    isEmptyState,
  } = data;

  return (
    <div className="pt-[84px] min-h-screen bg-[#0D0C10] text-[#FCFAFA] flex flex-col lg:flex-row">

      <Sidebar
        partnerName={partner.name}
        partnerRole={partner.role}
        avatarInitial={partner.avatarInitial}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenSupport={() => handleSelectSection("support")}
      />

      <div className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(ellipse_at_top_center,rgba(109,40,217,0.25)_0%,rgba(109,40,217,0)_70%)] bg-no-repeat">
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
          {activeSection === "dashboard" && (
            <>

              <Header
                partnerName={partner.name}
                joinedDate={partner.joinedDate}
                partnerStatus={partner.status}
                affiliateLink={affiliateLink.fullUrl}
                onRequestWithdrawal={() => setWithdrawModalOpen(true)}
              />


              {isEmptyState && (
                <TopLinkBanner
                  affiliateUrl={affiliateLink.fullUrl}
                  onOpenShareOptions={() => setShareModalOpen(true)}
                />
              )}


              <StatCards
                totalEarnings={metrics.totalEarnings}
                totalEarningsTrend={metrics.totalEarningsTrend}
                pendingCommission={metrics.pendingCommission}
                pendingNote={metrics.pendingNote}
                activeReferrals={metrics.activeReferrals}
                activeReferralsTrend={metrics.activeReferralsTrend}
                clickToSignupRate={metrics.clickToSignupRate}
                rateNote={metrics.rateNote}
                isEmptyState={isEmptyState}
              />


              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 space-y-6">

                  <EarningsChart
                    data={earningsOverview || []}
                    isEmptyState={isEmptyState}
                    onViewHistory={() => handleSelectSection("performance")}
                  />

                  <ReferralActivityTable
                    activities={recentActivity || []}
                    isEmptyState={isEmptyState}
                    onViewAll={() => handleSelectSection("performance")}
                  />

                  {!isEmptyState && (
                    <QuickLinksGrid
                      onOpenAffiliateLink={() => handleSelectSection("affiliate-link")}
                      onOpenResources={() => handleSelectSection("resources")}
                      onOpenBenefits={() => handleSelectSection("benefits")}
                      onOpenSupport={() => handleSelectSection("support")}
                    />
                  )}
                </div>

                <div className="lg:col-span-4 space-y-6">
                  <NextPayoutCard
                    amount={nextPayout.amount}
                    scheduledDate={nextPayout.scheduledDate}
                    minPayout={nextPayout.minPayout}
                    progressPercentage={nextPayout.progressPercentage}
                    readyToWithdraw={nextPayout.readyToWithdraw}
                    payoutMethod={nextPayout.payoutMethod}
                    commissionRate={nextPayout.commissionRate}
                    duration={nextPayout.duration}
                    isEmptyState={isEmptyState}
                    onRequestWithdrawal={() => setWithdrawModalOpen(true)}
                  />

                  <LinkCard
                    shortUrl={affiliateLink.shortUrl}
                    fullUrl={affiliateLink.fullUrl}
                    totalClicks={affiliateLink.totalClicks}
                    conversions={affiliateLink.conversions}
                    conversionRate={affiliateLink.conversionRate}
                    isEmptyState={isEmptyState}
                  />
                </div>
              </div>

              {isEmptyState && (
                <GettingStartedCard
                  onViewActivity={() => setActiveSection("performance")}
                />
              )}
            </>
          )}

          {activeSection === "performance" && (
            <PerformanceView
              data={data}
              onRefresh={() => void fetchDashboardData()}
            />
          )}

          {activeSection === "affiliate-link" && (
            <LinkView data={data} />
          )}

          {activeSection === "benefits" && (
            <BenefitsView
              data={data}
              onOpenResources={() => handleSelectSection("resources")}
              onOpenSupport={() => handleSelectSection("support")}
            />
          )}

          {activeSection === "resources" && <ResourcesView />}

          {activeSection === "support" && (
            <SupportView onOpenFaq={() => handleSelectSection("resources")} />
          )}
        </main>
      </div>

      <WithdrawModal
        open={withdrawModalOpen}
        onClose={() => setWithdrawModalOpen(false)}
        availableBalance={nextPayout.amount || 0}
        partnerEmail={partner.email}
        partnerName={partner.name}
        onWithdrawSuccess={() => void fetchDashboardData()}
      />

      <ShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        affiliateUrl={affiliateLink.fullUrl}
        referralCode={affiliateLink.code}
      />

      <MonthlyTableModal
        open={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        earnings={earningsOverview || []}
        isEmptyState={isEmptyState}
      />
    </div>
  );
}
