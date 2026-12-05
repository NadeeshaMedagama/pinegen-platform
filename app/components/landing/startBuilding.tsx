"use client";

import React from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useTranslations } from "next-intl";
import Link from "next/link";
import StartFreeTrialButton from "../StartFreeTrialButton";
import { useAuthCheck } from "@/app/lib/authUtils";
import { ROUTES, routeHelpers } from "@/lib/routes";
import { useLandingCms } from "@/app/contexts/LandingCmsContext";
import { usePricingCms } from "@/app/contexts/PricingCmsContext";

interface StartBuildingProps {
  bgColor?: string;
  quoteKey?: string;
  className?: string;
  titleOverride?: string;
  descriptionOverride?: string;
  buttonTextOverride?: string;
}

const StartBuilding: React.FC<StartBuildingProps> = ({
  bgColor = "#191919",
  quoteKey,
  className,
  titleOverride,
  descriptionOverride,
  buttonTextOverride,
}) => {
  const t = useTranslations("StartBuilding");
  const cms = useLandingCms();
  const pricingCms = usePricingCms();
  const { isAuthenticated } = useAuthCheck();
  const referralDashboard = ROUTES.REFERRAL_DASHBOARD;
  const signupHref = routeHelpers.signupRedirect(referralDashboard);

  // Helper function to get translation with fallback
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    if (
      translated === `StartBuilding.${key}` ||
      translated.startsWith("StartBuilding.")
    ) {
      return fallback;
    }
    return translated;
  };

  return (
    <LazyMotion features={domAnimation}>
      <>
        {
          // Only for Landing page
          (quoteKey === "landing") &&
          <section
            className="relative w-full flex flex-col items-center justify-center overflow-hidden py-20">
            {/* Main Content Container () */}
            <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 h-full flex flex-col justify-center">
              {/*Gradient Background*/}
              <m.div
                initial={{ opacity: 0, y: -20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="bg-gradient-to-b from-[#000000] to-[#323339] rounded-[25px] py-14 md:py-18 lg:px-0 px-8">
                {/* Headline */}
                <h2 className="mb-3 sm:mb-4 md:mb-6 max-w-[760px] text-2xl md:text-3xl lg:text-[40px] !leading-8 md:!leading-10 lg:!leading-[55px] text-[#767EF6] text-center mx-auto"
                  style={{
                    fontStyle: "normal",
                    fontWeight: 800
                  }}
                >
                  {cms?.startBuildingSectionTitle?.trim() ||
                    getTranslation("title", "Start Building TradingView Strategies with PineGen AI Today")}
                </h2>

                {/* Descriptive Text */}
                <p className="text-center text-[#FCFAFA] mb-6 sm:mb-8 md:mb-10 lg:mb-12 max-w-2xl mx-auto px-8 md:text-lg lg:text-2xl"
                  style={{
                    lineHeight: "1.5",
                    fontWeight: 600,
                  }}
                >
                  {cms?.startBuildingSectionDescription?.trim() ||
                    getTranslation(`descriptions.${quoteKey}`, "Turn trading ideas into validated Pine Script Code")}
                </p>

                {/* Get Started Button */}
                <StartFreeTrialButton
                  className="flex items-center justify-center md:mt-0 mt-5"
                  animationDelay={0.4}
                  translationKey="buttonText"
                  translationNamespace="StartBuilding"
                  fallbackText="Get Started"
                  labelOverride={cms?.startBuildingSectionCtaText?.trim() || undefined}
                />
              </m.div>
            </div>
          </section >
        }



        {
          // Referral page CTA
          quoteKey === "referrals" && (
            <section
              className={`relative w-full flex flex-col items-center justify-center overflow-hidden bg-[#191919] py-12 sm:py-16 lg:py-20 ${className ?? ""}`}
            >
              <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
                <div className="rounded-xl sm:rounded-2xl   bg-[linear-gradient(180deg,rgba(53,65,237,0.08)_0%,rgba(0,0,0,0)_100%)] px-6 py-12 sm:px-10 sm:py-14 md:py-16 lg:py-20 text-center">
                  <h2 className="text-2xl md:text-3xl lg:text-[36px] font-bold text-[#FFFFFF] leading-tight mb-6 md:mb-8">
                    {getTranslation(
                      "referrals.title",
                      "Free PineGen AI credits, no extra work.",
                    )}
                  </h2>

                  <p className="text-base md:text-xl text-[#FFFFFF] font-normal leading-relaxed max-w-[37rem] sm:max-w-xs md:max-w-sm lg:max-w-[37rem] mx-auto mb-10 sm:mb-12 lg:mb-14">
                    {getTranslation(
                      "referrals.description",
                      "Share your referral link and earn credits when new users join PineGen AI.",
                    )}
                  </p>

                  <div className="flex items-center justify-center">
                    <Link
                      href={isAuthenticated ? referralDashboard : signupHref}
                      className="inline-flex items-center justify-center px-8 sm:px-10 py-3.5 sm:py-4 bg-[#3541ED] text-white text-base sm:text-lg font-semibold rounded-[25px] hover:bg-[#3541ED]/90 transition-colors duration-200"
                    >
                      {getTranslation("buttonText", "Get Started")}
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )
        }

        {
          // Pricing page
          quoteKey === "pricing" &&
          <section
            className={`relative w-full flex flex-col items-center justify-center overflow-hidden py-10 sm:py-20 pb-20 sm:pb-40 ${className}`}>
            {/* Main Content Container () */}
            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 h-full flex flex-col justify-center">
              {/*Gradient Background*/}
              <div className="bg-gradient-to-b from-[#000000] to-[#323339] rounded-[25px] py-14 md:py-18 lg:px-0 px-8">
                {/* Headline */}
                <h2 className="mb-3 sm:mb-4 md:mb-6 max-w-[760px] text-2xl md:text-3xl lg:text-[40px] !leading-8 md:!leading-10 lg:!leading-[55px] text-[#767EF6] text-center mx-auto"
                  style={{
                    fontStyle: "normal",
                    fontWeight: 800
                  }}
                >
                  {pricingCms?.startBuildingSectionTitle?.trim() ||
                    getTranslation(
                      "pricing.title",
                      "Start Building Your Strategy Today",
                    )}
                </h2>

                {/* Descriptive Text */}
                <p className="text-center text-[#FCFAFA] mb-6 sm:mb-8 md:mb-10 lg:mb-12 max-w-[600px] mx-auto px-8 md:text-lg lg:text-2xl"
                  style={{
                    lineHeight: "1.5",
                    fontWeight: 600,
                  }}
                >
                  {pricingCms?.startBuildingSectionDescription?.trim() ||
                    getTranslation(
                      "pricing.description",
                      "Convert complex natural language prompts into Error-free code. No coding. No confusion.",
                    )}
                </p>

                {/* Get Started Button */}
                <StartFreeTrialButton
                  className="flex items-center justify-center md:mt-0 mt-5"
                  animationDelay={0.4}
                  translationKey="buttonText"
                  translationNamespace="StartBuilding"
                  fallbackText="Get Started"
                  labelOverride={
                    pricingCms?.startBuildingSectionCtaText?.trim() || undefined
                  }
                />
              </div>
            </div>
          </section >
        }


        {
          // For other places
          !["landing", "pricing", "referrals"].includes(quoteKey) &&
          <section
            className="relative w-full flex flex-col items-center justify-center overflow-hidden py-20 mb-10 md:mb-20"
            style={{ backgroundColor: bgColor }}
          >
            {/* Main Content Container () */}
            <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 h-full flex flex-col items-center justify-center">
              {/* Headline */}
              <m.h2
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="text-center mb-2  md:mb-10 text-[24px] leading-10 md:leading-[50px] md:text-[38px] max-w-3xl mx-auto"
                style={{
                  fontStyle: "normal",
                  fontWeight: 800,
                }}
              >
                <div className="text-[#767EF6]">
                  {titleOverride?.trim() ||
                    getTranslation(
                      "title",
                      "Start Building TradingView Strategies",
                    )}
                </div>
              </m.h2>

              {/* Descriptive Text */}
              <m.p
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-center text-[#FCFAFA] mb-6 sm:mb-8 md:mb-10 lg:mb-12 md:max-w-4xl max-w-[340px] mx-auto px-4  text-[20px]   whitespace-pre-line"
                style={{
                  lineHeight: "1.5",
                  fontWeight: 600,
                }}
              >
                {descriptionOverride?.trim() ||
                  getTranslation(
                    quoteKey ? `descriptions.${quoteKey}` : "description",
                    "Turn trading ideas into validated Pine Script Code",
                  )}
              </m.p>

              {/* Get Started Button */}
              <StartFreeTrialButton
                className="flex items-center justify-center md:mt-0 mt-5"
                animationDelay={0.4}
                translationKey="buttonText"
                translationNamespace="StartBuilding"
                fallbackText="Get Started"
                labelOverride={buttonTextOverride?.trim() || undefined}
              />
            </div>
          </section>
        }

      </>
    </LazyMotion>
  );
};

export default StartBuilding;