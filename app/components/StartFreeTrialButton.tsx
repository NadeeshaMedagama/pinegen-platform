"use client";

import React from "react";
import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useAuthCheck } from "@/app/lib/authUtils";
import { ROUTES, routeHelpers } from "@/lib/routes";
import { useTranslations } from "next-intl";

interface StartFreeTrialButtonProps {
  className?: string;
  animationDelay?: number;
  translationKey?: string;
  translationNamespace?: string;
  fallbackText?: string;
  /** CMS or caller override; takes precedence over i18n */
  labelOverride?: string;
}

const StartFreeTrialButton: React.FC<StartFreeTrialButtonProps> = ({
  className = "mb-4 sm:mb-6 md:mb-5 md:mt-10 mt-[30px]",
  animationDelay = 0.4,
  translationKey = "startFreeTrial",
  translationNamespace = "Hero",
  fallbackText = "Get Started",
  labelOverride,
}) => {
  const { isAuthenticated } = useAuthCheck();
  const t = useTranslations(translationNamespace);

  // Get translation with fallback
  let buttonText = fallbackText;
  const override = labelOverride?.trim();
  if (override) {
    buttonText = override;
  } else {
    try {
      const translated = t(translationKey);
      if (translated && !translated.startsWith(`${translationNamespace}.`)) {
        buttonText = translated;
      }
    } catch {
      buttonText = fallbackText;
    }
  }

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: animationDelay, ease: "easeOut" }}
      className={className}
    >
      <Link
        href={isAuthenticated ? ROUTES.APP : "/go/signup-start"}
        className="inline-flex items-center gap-2 px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 bg-[#3541ED] text-[#FFFFFF] text-sm sm:text-base md:text-[18px] font-semibold rounded-[24px] hover:bg-[#3541ED]/90 transition-all duration-200"
      >
        <span>{buttonText}</span>
        <svg
          width="18"
          height="18"
          className="sm:w-5 sm:h-5 transform transition-transform group-hover:translate-x-1"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </Link>
    </m.div>
    </LazyMotion>
  );
};

export default StartFreeTrialButton;

