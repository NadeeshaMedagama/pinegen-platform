"use client";

import React, { useState, useEffect } from "react";
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheck,
  FiFileText,
  FiGift,
  FiHeadphones,
  FiHeart,
  FiMail,
  FiX,
} from "react-icons/fi";
import { LuCrown, LuGraduationCap } from "react-icons/lu";
import type { AffiliateDashboardData } from "@/lib/affiliates/types";
import { useAuthCheck } from "@/app/lib/authUtils";

interface AffiliateBenefitsViewProps {
  data: AffiliateDashboardData;
  onOpenTerms?: () => void;
  onOpenSupport?: () => void;
  onOpenResources?: () => void;
}

export default function AffiliateBenefitsView({
  data,
  onOpenTerms,
  onOpenSupport,
  onOpenResources,
}: AffiliateBenefitsViewProps) {
  const { user } = useAuthCheck();
  const currentUserEmail =
    (data?.partner?.email && data.partner.email !== "partner@example.com"
      ? data.partner.email
      : user?.email) ||
    data?.partner?.email ||
    "";

  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showSponsorshipModal, setShowSponsorshipModal] = useState(false);
  const [sponsorshipEmail, setSponsorshipEmail] = useState(currentUserEmail);
  const [sponsorshipMessage, setSponsorshipMessage] = useState("");
  const [sponsorshipSent, setSponsorshipSent] = useState(false);
  const [isSubmittingSponsorship, setIsSubmittingSponsorship] = useState(false);
  const [sponsorshipError, setSponsorshipError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUserEmail && (!sponsorshipEmail || sponsorshipEmail === "partner@example.com")) {
      setSponsorshipEmail(currentUserEmail);
    }
  }, [currentUserEmail, sponsorshipEmail]);

  const handleOpenSponsorshipModal = () => {
    if (!sponsorshipEmail || sponsorshipEmail === "partner@example.com") {
      setSponsorshipEmail(currentUserEmail);
    }
    setSponsorshipError(null);
    setShowSponsorshipModal(true);
  };

  const handleSponsorshipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sponsorshipEmail.trim() || !sponsorshipMessage.trim()) return;

    setIsSubmittingSponsorship(true);
    setSponsorshipError(null);

    try {
      const res = await fetch("/api/affiliates/sponsorship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: sponsorshipEmail.trim(),
          message: sponsorshipMessage.trim(),
          partnerName: data?.partner?.name || "",
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          json.error || "Failed to submit sponsorship inquiry. Please try again."
        );
      }

      setSponsorshipSent(true);
      setTimeout(() => {
        setShowSponsorshipModal(false);
        setSponsorshipSent(false);
        setSponsorshipMessage("");
        if (currentUserEmail) {
          setSponsorshipEmail(currentUserEmail);
        }
      }, 2500);
    } catch (err: any) {
      setSponsorshipError(
        err?.message || "An error occurred while submitting. Please try again."
      );
    } finally {
      setIsSubmittingSponsorship(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-6xl">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Benefits
        </h1>
        <p className="text-xs sm:text-sm text-[#9CA3AF]">
          Everything included in your PineGen AI Influencer Partner Program.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-[#181720]/40  border border-[#3541ED]/30  relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
          <div className="text-5xl sm:text-6xl font-black text-[#5D6BFA] tracking-tight shrink-0  ">
            30%
          </div>

          <div className="space-y-2 flex-1 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Recurring Commission, For 6 Months
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
              You earn 30% of the subscription revenue from every paying customer
              you refer - every month, for the first 6 months of their
              subscription, not just their first payment. Tracked for 60 days
              from the first click, paid out monthly.
            </p>
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="text-xs font-semibold text-[#5D6BFA] hover:text-[#8B93FF] flex items-center gap-1 transition-colors pt-1 cursor-pointer"
            >
              <span>See full commission terms</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <LuCrown className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Free Pro Account
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                You get a complimentary PineGen AI Pro account for as long as
                your partnership is active - full access to every feature.
              </p>
            </div>
          </div>

          <div className="w-full py-2 px-3.5 rounded-xl bg-[#161c2d] border border-[#3541ED]/15 text-[11px] font-medium text-[#5D6BFA] flex items-center gap-1.5">
            <FiCheck className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Active — Full Pro Access</span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiGift className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Bonus Signup Credits
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Anyone who signs up through your link gets 15 free credits
                instead of the standard 5 - three times the usual amount.
              </p>
            </div>
          </div>

          <div className="w-full py-2 px-3.5 rounded-xl bg-[#161c2d] border border-[#3541ED]/15 text-[11px] font-medium text-[#5D6BFA]">
            15 credits · 3x standard
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <LuGraduationCap className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Training & Onboarding
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Dedicated online onboarding session covering the platform,
                content strategy, and what converts best for your audience.
              </p>
            </div>
          </div>

          <div className="w-full py-2 px-3.5 rounded-xl bg-[#161c2d] border border-[#3541ED]/15 text-[11px] font-medium text-[#5D6BFA] flex items-center gap-1.5">
            <FiCheck className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Included at no cost</span>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiHeart className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Custom Sponsorship Deals
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Reserved for select partners - dedicated sponsorship packages
                tailored to your content format, audience size, and platform.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenSponsorshipModal}
            className="w-full py-2 px-3.5 rounded-xl bg-[#161c2d] hover:bg-[#1e2740] border border-[#3541ED]/15 hover:border-[#3541ED]/30 text-[11px] font-semibold text-[#5D6BFA] hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>Inquire About Sponsorship</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#1a2035] border border-[#3541ED]/20 flex items-center justify-center text-[#5D6BFA]">
              <FiHeadphones className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Priority Partner Support
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Dedicated support channel exclusively for affiliate partners. Faster
                response times and first access to new features.
              </p>
            </div>
          </div>

          <div className="w-full py-2 px-3.5 rounded-xl bg-[#161c2d] border border-[#3541ED]/15 text-[11px] font-medium text-[#5D6BFA] flex items-center gap-1.5">
            <FiCheck className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>24/7 Priority Access</span>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 rounded-2xl bg-[#181720] border border-white/5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#21202c] border border-white/5 flex items-center justify-center text-[#9CA3AF] shrink-0">
            <FiFileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
              Partner Agreement
            </h4>
            <p className="text-xs text-[#6B7280] truncate">
              Full terms, including promotional restrictions (Section 2.2)
              referenced in Support
            </p>
          </div>
        </div>

        {onOpenResources ? (
          <button
            type="button"
            onClick={onOpenResources}
            className="text-xs font-semibold text-[#5D6BFA] hover:text-white flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <span>View in Resources</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <a
            href="/resources"
            className="text-xs font-semibold text-[#5D6BFA] hover:text-white flex items-center gap-1 shrink-0 transition-colors"
          >
            <span>View in Resources</span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-2xl bg-[#181720] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-white">
              Affiliate Commission Terms
            </h3>
            <div className="text-xs text-[#9CA3AF] space-y-3 leading-relaxed">
              <p>
                1. <strong>30% Recurring Commission:</strong> You earn 30% of
                each referral's subscription revenue for the first 6 active
                consecutive billing months.
              </p>
              <p>
                2. <strong>Attribution Window:</strong> Referral cookies persist
                for 60 days following the first link click.
              </p>
              <p>
                3. <strong>Payment Schedule:</strong> Payouts are reviewed and
                disbursed on the 15th of every month for cleared earnings.
              </p>
              <p>
                4. <strong>30-Day Clearance:</strong> Commissions clear 30 days
                post-sale to account for refunds and chargeback protection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#3541ED] text-white text-xs font-semibold hover:bg-[#2A34C7] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {showSponsorshipModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setShowSponsorshipModal(false)}
        >
          <div
            className="relative w-full max-w-[480px] rounded-3xl bg-[#12111a] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowSponsorshipModal(false)}
              className="absolute top-6 right-6 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer p-1"
              aria-label="Close modal"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="space-y-3">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#1b2140] border border-[#3541ED]/20 text-[11px] font-bold text-[#5D6BFA] tracking-wider uppercase">
                CUSTOM SPONSORSHIP
              </div>
              <h3 className="text-2xl font-bold text-white tracking-tight">
                Inquire About Sponsorship
              </h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">
                Tell us about your audience and what kind of partnership you&apos;re
                looking for.
              </p>
            </div>

            {sponsorshipSent ? (
              <div className="py-8 text-center text-sm text-[#10B981] font-semibold space-y-2">
                <FiCheck className="w-8 h-8 mx-auto" />
                <p>Thank you! Our affiliate manager will get in touch shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSponsorshipSubmit} className="space-y-5">
                {sponsorshipError && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                    <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                    <span>{sponsorshipError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-[#E5E7EB] mb-2">
                    Your Email
                  </label>
                  <div className="relative flex items-center">
                    <FiMail className="absolute left-3.5 w-4 h-4 text-[#5D6BFA] pointer-events-none" />
                    <input
                      type="email"
                      required
                      maxLength={254}
                      placeholder="alex.johnson@example.com"
                      value={sponsorshipEmail}
                      onChange={(e) => setSponsorshipEmail(e.target.value)}
                      disabled={isSubmittingSponsorship}
                      className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-[#181724] border border-white/10 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#5D6BFA] transition-colors disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#E5E7EB] mb-2">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={3000}
                    placeholder="Tell us about your audience size, platform, and what kind of sponsorship you have in mind..."
                    value={sponsorshipMessage}
                    onChange={(e) => setSponsorshipMessage(e.target.value)}
                    disabled={isSubmittingSponsorship}
                    className="w-full px-4 py-3 rounded-xl bg-[#181724] border border-white/10 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#5D6BFA] transition-colors resize-none leading-relaxed disabled:opacity-60"
                  />
                </div>

                <div className="border-t border-white/5 pt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSponsorshipModal(false)}
                    disabled={isSubmittingSponsorship}
                    className="px-5 py-2.5 rounded-xl bg-[#181724] hover:bg-[#201f30] border border-white/10 text-sm font-medium text-[#D1D5DB] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingSponsorship}
                    className="px-5 py-2.5 rounded-xl bg-[#3541ED] hover:bg-[#2A34C7] text-sm font-semibold text-white transition-colors flex items-center gap-2 cursor-pointer shadow-md shadow-[#3541ED]/25 disabled:opacity-60"
                  >
                    {isSubmittingSponsorship ? (
                      <>
                        <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Enquiry</span>
                        <FiArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
