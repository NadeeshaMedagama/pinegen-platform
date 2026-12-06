"use client";

import React, { useEffect, useState } from "react";
import { GemIcon, BriefcaseBusinessIcon, RocketIcon, NotepadText, AlertCircle, RefreshCw } from "lucide-react";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import { format } from "date-fns";

interface PackageDetails {
  package: "hobby" | "pro" | "business" | "enterprise";
  numberOfAICodeGenerations: number;
  numberOfThreads: number;
  activatedDate?: string;
  billingType?: "monthly" | "yearly";
  extraAICodeGenerations: number;
  extraAICodeGenerationsSpent: number;
  totalExtraCreditsPurchased: number;
  aiGenLimit: number;
  cancelAtPeriodEnd: boolean;
  subscriptionCanceled: boolean;
  nextQuotaResetDate?: string;
  nextBillDate?: string;
}

interface ReferralCurrentPackageCardProps {
  userEmail: string;
}

const ReferralCurrentPackageCard: React.FC<ReferralCurrentPackageCardProps> = ({ userEmail }) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.currentPackage");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<PackageDetails | null>(null);

  const fetchPackageDetails = async () => {
    if (!userEmail) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/user-packages?email=${encodeURIComponent(userEmail)}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch package details");
      }
      const data = await response.json();
      setDetails(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : getTranslation("fetchError", "Failed to load package details. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPackageDetails();
  }, [userEmail]);

  if (loading) {
    return (
      <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-5 sm:p-6 md:p-8 animate-pulse mb-8 sm:mb-10 lg:mb-12">
        <div className="h-8 w-48 bg-[#4A5565] rounded-md mb-6" />
        <div className="space-y-4">
          <div className="h-6 w-full max-w-sm bg-[#4A5565]/50 rounded-md" />
          <div className="h-6 w-full max-w-md bg-[#4A5565]/50 rounded-md" />
        </div>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 sm:p-8 md:p-10 flex flex-col items-center justify-center text-center gap-4 mb-10 sm:mb-12 lg:mb-14">
        <AlertCircle className="w-8 h-8 text-red-400" />
        <p className="text-red-300 text-sm">{error || "Could not load package details"}</p>
        <button
          onClick={() => { void fetchPackageDetails(); }}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg transition-colors text-sm font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          {getTranslation("retry", "Retry")}
        </button>
      </div>
    );
  }

  const getPlanName = (pkg: string) => {
    switch (pkg) {
      case "pro":
        return getTranslation("planPro", "Pro");
      case "business":
        return getTranslation("planBusiness", "Business");
      case "enterprise":
        return getTranslation("planEnterprise", "Enterprise");
      default:
        return getTranslation("planHobby", "Basic / Free");
    }
  };

  const getPlanIcon = (pkg: string) => {
    switch (pkg) {
      case "pro":
        return <GemIcon className="w-7 h-7 text-[#767EF6]" />;
      case "business":
        return <BriefcaseBusinessIcon className="w-7 h-7 text-[#767EF6]" />;
      case "enterprise":
        return <RocketIcon className="w-7 h-7 text-[#767EF6]" />;
      default:
        return <NotepadText className="w-7 h-7 text-[#767EF6]" />;
    }
  };

  const planName = getPlanName(details.package);
  const Icon = getPlanIcon(details.package);
  const isPaid = details.package !== "hobby";

  const formatDate = (isoString?: string) => {
    if (!isoString) return null;
    try {
      return format(new Date(isoString), "MMM d, yyyy");
    } catch {
      return null;
    }
  };

  const nextBillDate = formatDate(details.nextBillDate);
  const nextQuotaResetDate = formatDate(details.nextQuotaResetDate);

  const usagePercent = Math.min(100, Math.round((details.numberOfAICodeGenerations / (details.aiGenLimit || 1)) * 100));

  return (
    <section className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-5 sm:p-6 md:p-8 mb-8 sm:mb-10 lg:mb-12 overflow-hidden">
      <h2
        className="text-[#FCFAFA] font-medium mb-6 sm:mb-8 text-left text-xl sm:text-2xl"
      >
        {getTranslation("title", "Current Package")}
      </h2>

      <div className="flex flex-col gap-8 items-start justify-between w-full">
        <div className="w-full space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#262626] border border-[#333] flex items-center justify-center shrink-0">
              {Icon}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-2xl font-bold text-white">{planName}</h3>
                {details.subscriptionCanceled && (
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-300 border border-red-500/30">
                    {getTranslation("statusCanceled", "Canceled")}
                  </span>
                )}
                {details.cancelAtPeriodEnd && !details.subscriptionCanceled && (
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {getTranslation("statusCanceling", "Canceling at period end")}
                  </span>
                )}
              </div>
              <p className="text-[#D7D6D6] text-sm mt-1 font-medium">
                {isPaid && details.billingType === "yearly"
                  ? getTranslation("billingYearly", "Billed annually")
                  : isPaid
                  ? getTranslation("billingMonthly", "Billed monthly")
                  : getTranslation("freeTier", "Free Tier")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
              <p className="text-[#D7D6D6] text-xs uppercase tracking-wider font-semibold mb-2">
                {getTranslation("creditsUsed", "AI Code Generations")}
              </p>
              <div className="flex items-end justify-between mb-3">
                <span className="text-2xl font-semibold text-white">
                  {details.numberOfAICodeGenerations} <span className="text-[#8a8a9e] text-base font-normal">/ {details.aiGenLimit}</span>
                </span>
                <span className="text-sm font-medium text-[#8a8a9e]">{usagePercent}%</span>
              </div>
              <div className="w-full bg-[#2A2A2A] rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${usagePercent >= 90 ? 'bg-red-500' : usagePercent >= 75 ? 'bg-amber-500' : 'bg-[#3541ED]'}`} 
                  style={{ width: `${usagePercent}%` }} 
                />
              </div>
            </div>

            <div className="bg-[#1a1a1a] rounded-xl p-4 border border-[#2a2a2a]">
              <p className="text-[#D7D6D6] text-xs uppercase tracking-wider font-semibold mb-2">
                {getTranslation("threadsUsed", "Chat Threads")}
              </p>
              <div className="text-2xl font-semibold text-white flex items-end">
                {details.numberOfThreads}
              </div>
            </div>
          </div>

          {(nextBillDate || nextQuotaResetDate) && (
            <div className="flex items-center gap-3 text-sm text-[#a3a3a3] bg-[#1a1a1a] px-4 py-3 rounded-xl border border-[#2a2a2a]">
              <AlertCircle className="w-4 h-4 text-[#8a8a9e] shrink-0" />
              <span>
                {nextBillDate && !details.cancelAtPeriodEnd
                  ? getTranslation("nextBilling", "Your next billing date is {date}", { date: nextBillDate })
                  : nextQuotaResetDate
                  ? getTranslation("nextQuotaReset", "Your quota resets on {date}", { date: nextQuotaResetDate })
                  : details.cancelAtPeriodEnd && nextBillDate
                  ? getTranslation("cancelsOn", "Your subscription ends on {date}", { date: nextBillDate })
                  : null}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ReferralCurrentPackageCard;
