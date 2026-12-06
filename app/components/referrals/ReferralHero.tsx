"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuthCheck } from "@/app/lib/authUtils";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import { ROUTES, routeHelpers } from "@/lib/routes";

const ReferralHero: React.FC = () => {
  const { isAuthenticated } = useAuthCheck();
  const { getTranslation } = useSafeTranslation("Referrals.hero");
  const referralDashboard = ROUTES.REFERRAL_DASHBOARD;
  const signupHref = routeHelpers.signupRedirect(referralDashboard);
  const loginHref = routeHelpers.loginRedirect(referralDashboard);

  return (
    <section className="relative w-full flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,rgba(0,0,0,0.1)_0%,rgba(0,17,255,0.1)_100%)] pt-24 pb-16 sm:pt-32 sm:pb-20 lg:pt-40 lg:pb-24">
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col items-center text-center">
        <h1 className="text-3xl md:text-5xl lg:text-6xl lg:max-w-6xl font-extrabold text-[#FCFAFA] mb-6 md:mb-8 leading-tight">
          {getTranslation("title", "PineGen AI Referral Program")}
        </h1>

        <p className="md:text-xl lg:text-2xl text-base text-[#FCFAFA] font-normal w-full max-w-[950px] mx-auto mb-12 sm:mb-16 lg:mb-20 leading-7 md:leading-8 lg:leading-10 text-center md:text-justify md:[text-align-last:center]">
          {getTranslation(
            "description",
            "Invite traders. Earn free PineGen AI credits. Share your referral link with friends, trading communities, or team members. When they join PineGen AI, verify their email, and start using the platform, you earn bonus credits automatically.",
          )}
        </p>

        <div className="flex flex-col items-center gap-4 sm:gap-5">
          <Link
            href={isAuthenticated ? referralDashboard : signupHref}
            className="inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-[#3541ED] text-white text-base sm:text-lg font-semibold rounded-[24px] hover:bg-[#3541ED]/90 transition-all duration-200"
          >
            {getTranslation("cta", "Get Your Referral Link")}
            <ArrowRight className="w-5 h-5" />
          </Link>

          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="text-[#FCFAFA] text-lg font-semibold hover:text-[#767EF6] transition-colors duration-200 cursor-pointer"
          >
            {getTranslation("howItWorks", "How It Works")}
          </a>
        </div>

        <p className="mt-10 sm:mt-12 lg:mt-14 text-base leading-6 font-semibold text-center  flex flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-1">
          <span className="text-[#767EF6]">
            {getTranslation("alreadyHaveAccount", "Already have an account?")}
          </span>
          <Link
            href={isAuthenticated ? referralDashboard : loginHref}
            className="text-[#FCFAFA] underline underline-offset-2 decoration-[#FCFAFA] hover:text-white hover:decoration-white transition-colors"
          >
            {getTranslation(
              "loginDashboard",
              "Log in to view your referral dashboard",
            )}
          </Link>
        </p>
      </div>
    </section>
  );
};

export default ReferralHero;
