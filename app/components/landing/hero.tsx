"use client";

import React, { useMemo } from "react";
import { usePathname } from "next/navigation";
import { LazyMotion, domAnimation, m } from "framer-motion";
import PromptInput from "../PromptInput";
import { useTranslations } from "next-intl";
import GenerateYourStrategyBtn from "../GenerateYourStrategyBtn";
import Link from "next/link";
import ROUTES from "lib/routes";
import { useLandingCms } from "app/contexts/LandingCmsContext";
import { isGccLandingPath } from "@/app/lib/gccLandingPath";

const Hero: React.FC = () => {
  const t = useTranslations("Hero");
  const cms = useLandingCms();
  const pathname = usePathname();
  const isGccLandingPage = isGccLandingPath(pathname);

  // 🚀 OPTIMIZATION 1: Completely removed the state hydration double-render check.
  // next-intl handles string evaluations out of the box during initial HTML loads.
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    if (translated === `Hero.${key}` || translated.startsWith("Hero.")) {
      return fallback;
    }
    return translated;
  };

  // 🚀 OPTIMIZATION 2: Group and cache translation string generations to minimize object properties overhead
  const strings = useMemo(() => {
    return {
      titleLine1:
        cms?.heroTitleLine1 ??
        getTranslation("titleLine1", "Best Pine Script AI Code"),
      titleLine2:
        cms?.heroTitleLine2 ??
        getTranslation("titleLine2", "Editor and Generator"),
      description:
        cms?.heroDescription ??
        getTranslation(
          "description",
          "PineGen AI helps you generate Pine Script code, fix errors, and test strategies for TradingView.",
        ),
      heroLabel:
        cms?.heroLabel ??
        getTranslation("label", "Built for traders. Backed by results."),
      startFreeTrial: getTranslation("startFreeTrial", "Get Started"),
      tryItNow: getTranslation("tryItNow", "Try It Now - No Signup"),
      getFullAccess: getTranslation("getFullAccess", "Get Full Access"),
      generateStrategyFree: getTranslation("generateStrategyFree", "Generate Your Strategy Free"),
      orDivider: getTranslation("orDivider", "OR"),
      statsUsers:
        cms?.statsUsersLabel ?? getTranslation("stats.users", "Users"),
      statsStrategies:
        cms?.statsStrategiesLabel ??
        getTranslation("stats.strategies", "Strategies"),
      statsSuccessRate:
        cms?.statsSuccessRateLabel ??
        getTranslation("stats.successRate", "Success Rate"),
      statsSupportSystem:
        cms?.statsSupportLabel ??
        getTranslation("stats.supportSystem", "Support System"),
      bestPineScriptGenerator:
        cms?.heroBadgeText ??
        getTranslation(
          "bestPineScriptGenerator",
          "Best Pine Script Generator for 2026",
        ),
    };
  }, [cms, t]);

  // 🚀 OPTIMIZATION 3: Hardware-accelerated transitions (Using opacity ONLY for immediate screen components)
  const heroBadge = (
    <m.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 1, ease: "easeOut" }}
      className={`relative overflow-hidden group sm:px-5 px-4 sm:py-1.5 py-1 rounded-full mb-4 sm:mb-6 bg-[#18181B]/90 backdrop-blur-md border border-white/10 shadow-[0_0_20px_rgba(118,126,246,0.15)] transition-all duration-300 ${isGccLandingPage ? "" : "hover:shadow-[0_0_35px_rgba(118,126,246,0.35)]"
        }`}
    >
      <div className="absolute inset-0 rounded-full p-[2px] bg-[length:200%_200%] bg-[linear-gradient(120deg,rgba(118,126,246,0.15),rgba(118,126,246,0.9),rgba(255,255,255,0.15),rgba(118,126,246,0.9),rgba(118,126,246,0.15))] animate-border-glow">
        <div className="w-full h-full rounded-full bg-[#1D1D1F]" />
      </div>
      <div
        className={`absolute inset-0 rounded-full bg-[#767EF6]/10 blur-xl opacity-60 transition-opacity duration-300 ${isGccLandingPage ? "" : "group-hover:opacity-100"}`}
      />
      <span className="relative z-10 text-xs sm:text-[16px] bg-gradient-to-r from-[#8E95FF] to-[#F1F1F1] bg-clip-text text-transparent leading-none text-nowrap font-semibold">
        {strings.bestPineScriptGenerator}
      </span>
    </m.div>
  );

  return (
    <LazyMotion features={domAnimation}>
      <section className="relative w-full py-10 flex flex-col items-center justify-center overflow-hidden bg-[#191919]">
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center flex-1 pt-[84px] sm:pt-32">
          <div className="w-full flex flex-col items-center text-center mb-10 sm:mb-12 md:mb-14">
            {isGccLandingPage ? (
              heroBadge
            ) : (
              <Link href={`${ROUTES.RESOURCES}/pine-script-user-case-studies/best-pine-script-ai-tools-in-2026`}>
                {heroBadge}
              </Link>
            )}

            {/* Main Heading - Optimized for LCP performance (No high delta transforms) */}
            <m.h1
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
              className="mb-4 sm:mb-6 text-center w-full font-extrabold"
              aria-label={`${strings.titleLine1} ${strings.titleLine2}`}
            >
              <div className="text-center w-full text-[#FCFAFA] text-[clamp(28px,5vw,56px)] leading-[clamp(32px,5.625vw,64px)] font-extrabold">
                {strings.titleLine1}
              </div>
              {" "}
              <div className="text-center w-full text-[#767EF6] text-[clamp(28px,5vw,56px)] leading-[clamp(32px,5.625vw,64px)] font-extrabold">
                {strings.titleLine2}
              </div>
            </m.h1>

            {/* Description */}
            <m.p
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
              className="text-center text-[#FCFAFA] max-w-[980px] mx-auto px-4 md:text-xl lg:text-[26px] whitespace-pre-line !leading-6 md:!leading-7 lg:!leading-[40px] font-semibold"
            >
              {strings.description}
            </m.p>
          </div>

          {/* Try It Now - No Signup */}
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25, ease: "easeOut" }}
            className="flex items-center justify-center gap-3 mb-4 mt-6 sm:mt-8"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#B2B2B2]" />
            <span className="text-[#B2B2B2] text-xs font-semibold tracking-[0.1em] uppercase">
              {strings.tryItNow}
            </span>
          </m.div>

          {/* Centered Prompt Input */}
          <m.div
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            className="w-full max-w-2xl sm:max-w-3xl mx-auto mb-8 sm:mb-10 md:mb-12"
          >
            <PromptInput isHeroMode={true} />
          </m.div>

          {/* OR Divider */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
            className="w-full max-w-2xl sm:max-w-3xl mx-auto flex items-center justify-center gap-4 mb-8 sm:mb-10 md:mb-12"
          >
            <div className="h-[1px] bg-[#3A3A3A] w-full max-w-[280px]" />
            <span className="text-[#595959] text-xs font-medium uppercase tracking-wider">{strings.orDivider}</span>
            <div className="h-[1px] bg-[#3A3A3A] w-full max-w-[280px]" />
          </m.div>

          {/* Get Full Access */}
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45, ease: "easeOut" }}
            className="flex items-center justify-center gap-3 mb-4"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#B2B2B2]" />
            <span className="text-[#B2B2B2] text-xs font-semibold tracking-[0.1em] uppercase">
              {strings.getFullAccess}
            </span>
          </m.div>

          {/* Generate Your Strategy Button */}
          <m.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              opacity: {
                delay: 0.5,
                duration: 0.7,
                ease: [0.25, 0.46, 0.45, 0.94],
              },
              y: { delay: 0.5, duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] },
            }}
          >
            <GenerateYourStrategyBtn
              translationKey="generateYourStrategy"
              translationNamespace="Hero"
              fallbackText={strings.generateStrategyFree}
              labelOverride={cms?.primaryCtaLabel}
            />
          </m.div>


          <m.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: "easeOut" }}
            className="bg-gradient-to-r from-[#767EF6] to-[#DFDCDC] text-transparent py-2 text-xl md:text-2xl lg:text-4xl mt-20 sm:mt-24 md:mt-28 font-medium text-center bg-clip-text"
          >
            {strings.heroLabel}
          </m.p>
        </div>


        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5, ease: "easeOut" }}
          className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 sm:pb-8 md:pb-12 mt-10 md:mt-10"
        >
          <div
            className="rounded-xl sm:rounded-2xl px-4 sm:px-6 md:px-8 lg:px-12 py-4 sm:py-6 md:py-8"
            style={{
              background: "linear-gradient(90deg, #313238 50%, #010101 100%)",
            }}
          >
            {/* Mobile Layout: 2x2 Grid */}
            <div className="grid grid-cols-2 gap-4 md:hidden">
              <div className="text-center pb-3 border-b border-white/20">
                <div className="text-[#FCFAFA] text-2xl sm:text-3xl font-bold mb-1">
                  {cms?.statsUsersValue ?? "200K+"}
                </div>
                <div className="text-[#FCFAFA] text-xs sm:text-sm font-normal opacity-80">
                  {strings.statsUsers}
                </div>
              </div>
              <div className="text-center pb-3 border-b border-white/20">
                <div className="text-[#FCFAFA] text-2xl sm:text-3xl font-bold mb-1">
                  {cms?.statsStrategiesValue ?? "80K+"}
                </div>
                <div className="text-[#FCFAFA] text-xs sm:text-sm font-normal opacity-80">
                  {strings.statsStrategies}
                </div>
              </div>
              <div className="text-center pt-3">
                <div className="text-[#FCFAFA] text-2xl sm:text-3xl font-bold mb-1">
                  {cms?.statsSuccessRateValue ?? "98%"}
                </div>
                <div className="text-[#FCFAFA] text-xs sm:text-sm font-normal opacity-80">
                  {strings.statsSuccessRate}
                </div>
              </div>
              <div className="text-center pt-3">
                <div className="text-[#FCFAFA] text-2xl sm:text-3xl font-bold mb-1">
                  {cms?.statsSupportValue ?? "24/7"}
                </div>
                <div className="text-[#FCFAFA] text-xs sm:text-sm font-normal opacity-80">
                  {strings.statsSupportSystem}
                </div>
              </div>
            </div>

            {/* Desktop Layout: 4 Columns */}
            <div className="hidden md:grid grid-cols-4 gap-4 md:gap-6 lg:gap-8">
              <div className="text-center">
                <div className="text-[#FCFAFA] text-2xl md:text-3xl lg:text-5xl font-bold mb-1 sm:mb-2">
                  {cms?.statsUsersValue ?? "200K+"}
                </div>
                <div className="text-[#FCFAFA] text-sm md:text-base lg:text-2xl font-normal opacity-80">
                  {strings.statsUsers}
                </div>
              </div>
              <div className="text-center border-l border-white/20">
                <div className="text-[#FCFAFA] text-2xl md:text-3xl lg:text-5xl font-bold mb-1 sm:mb-2">
                  {cms?.statsStrategiesValue ?? "80K+"}
                </div>
                <div className="text-[#FCFAFA] text-sm md:text-base lg:text-2xl font-normal opacity-80">
                  {strings.statsStrategies}
                </div>
              </div>
              <div className="text-center border-l border-white/20">
                <div className="text-[#FCFAFA] text-2xl md:text-3xl lg:text-5xl font-bold mb-1 sm:mb-2">
                  {cms?.statsSuccessRateValue ?? "98%"}
                </div>
                <div className="text-[#FCFAFA] text-sm md:text-base lg:text-2xl font-normal opacity-80">
                  {strings.statsSuccessRate}
                </div>
              </div>
              <div className="text-center border-l border-white/20">
                <div className="text-[#FCFAFA] text-2xl md:text-3xl lg:text-5xl font-bold mb-1 sm:mb-2">
                  {cms?.statsSupportValue ?? "24/7"}
                </div>
                <div className="text-[#FCFAFA] text-sm md:text-base lg:text-2xl font-normal opacity-80">
                  {strings.statsSupportSystem}
                </div>
              </div>
            </div>
          </div>
        </m.div>
      </section>
    </LazyMotion>
  );
};

export default Hero;
