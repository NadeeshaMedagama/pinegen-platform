"use client";

import React from "react";
import { AnimatePresence } from "framer-motion";
import { NotepadText, GemIcon, BriefcaseBusinessIcon, RocketIcon, CircleCheck } from "lucide-react";

import PricingGetStartedButton from "../PricingGetStartedButton";
import { PricingPerPeriodLine } from "./PricingPerPeriodLine";
import { useTranslations } from "next-intl";
import type { PricingCtaVariant } from "@/lib/pricingPlanCta";

interface PricingCardProps {
  planKey: string;
  onSelect: (plan: string) => void;
  disabled?: boolean;
  buttonTextOverride?: string;
  isPricingLoaded?: boolean;
  isYearly?: boolean;
  pricing?: any;
  features: Array<
    string | { key: string; comingSoon?: boolean; section?: boolean }
  >;
  mostPopularLabel?: boolean;
  subTitleKey: string;
  customTitle?: string;
  customSubtitle?: string;
  customDescription?: string;
  customWhatsIncludedTitle?: string;
  customFeatureLabels?: Record<string, string>;
  comingSoonLabel?: string;
  topBadgeLabel?: string;
  highlightCard?: boolean;
  highlightVariant?: "blue" | "green";
  /** CTA style when this card is the user's current plan */
  ctaVariant?: PricingCtaVariant;
  /** Currency symbol for displayed prices (defaults to USD "$") */
  currencySymbol?: string;
}

const PricingCard: React.FC<PricingCardProps> = ({
  planKey,
  onSelect,
  disabled = false,
  buttonTextOverride,
  isPricingLoaded = true,
  isYearly = false,
  pricing,
  features,
  mostPopularLabel = false,
  subTitleKey,
  customTitle,
  customSubtitle,
  customDescription,
  customWhatsIncludedTitle,
  customFeatureLabels,
  comingSoonLabel,
  topBadgeLabel,
  highlightCard = false,
  highlightVariant = "green",
  ctaVariant = "primary",
  currencySymbol = "$",
}) => {
  const isDynamicPlan = planKey !== "hobby";

  const t = useTranslations("Pricing");
  const formatPriceAmount = (amount: number) => {
    const value =
      amount < 10 && !Number.isInteger(amount)
        ? amount.toFixed(1)
        : String(Math.round(amount));
    return `${currencySymbol} ${value}`;
  };
  const resolvedComingSoonLabel =
    comingSoonLabel ?? t("plans.enterprise.comingSoon");

  // Single place to tune landing card spacing per breakpoint.
  // This controls vertical rhythm, especially for 2x2 card layouts.
  const cardSpacing = {
    headerBlock: "mb-0 xl:mb-5",
    headerMinHeight: "min-h-[80px] md:min-h-[88px] lg:min-h-[96px]",
    priceBlock: "mb-0 xl:mb-5",
    priceBlockHeight: "min-h-[140px] xl:min-h-[160px]",
    descriptionTopGap: "mt-3 md:mt-4",
    descriptionHeight: "min-h-[64px] md:min-h-[80px]",
    ctaTopGap: "pt-0 md:pt-0 lg:pt-0 xl:pt-5",
  } as const;

  const renderPrice = () => {
    if (!isDynamicPlan) {
      return (
        <div>
          <div className="text-3xl md:text-4xl lg:text-[40px] font-bold text-[#FCFAFA] mb-2">
            {t(`plans.${planKey}.price`)}
          </div>
          {/* Keep vertical rhythm identical to paid cards without changing Basic content */}
          {
            isYearly && (
              <div className="text-xs invisible">{t("billedAnnually")}</div>
            )
          }
        </div>
      );
    }

    return (
      <AnimatePresence mode="wait">
        {!isPricingLoaded ? (
          <div className="flex items-center justify-center py-4">
            <div className="relative w-8 h-8">
              <div className="absolute inset-0 border-4 border-[#303137] rounded-full"></div>
              <div className="absolute inset-0 border-4 border-transparent border-t-[#767EF6] rounded-full animate-spin"></div>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2">
              <PricingPerPeriodLine
                amountDollars={
                  isYearly
                    ? formatPriceAmount(pricing[`${planKey}Yearly`] / 12)
                    : formatPriceAmount(pricing[`${planKey}Monthly`])
                }
                periodLabel={t("months")}
              />
            </div>

            {isYearly && (
              <div className="text-xs text-[#F5F5F5]">
                {formatPriceAmount(pricing[`${planKey}Yearly`])}{" "}
                {t("billedAnnually")}
              </div>
            )}
          </div>
        )}
      </AnimatePresence>
    );
  };


  const getPlanIcon = () => {
    if (planKey === "hobby") {
      return <NotepadText className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />;
    } else if (planKey === "pro") {
      return <GemIcon className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />;
    } else if (planKey === "business") {
      return <BriefcaseBusinessIcon className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />;
    }
    else if (planKey === "enterprise") {
      return <RocketIcon className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />;
    }
    return <NotepadText className="w-6 h-6 text-[#767EF6] flex-shrink-0 mt-1" />;
  }


  return (
    <div className="relative group h-full">
      <div
        className={`relative ${highlightCard ? (highlightVariant === "blue" ? "border-[1.5px] border-[#767EF6]" : "border-[1.5px] border-[#4DBA7D]") : mostPopularLabel ? "border-[1.5px] border-[#3541ED]" : "border-[1px] border-[#514E4E]"}  rounded-[40px] bg-gradient-to-b 
          from-[#303137] to-[#000000] p-8 h-full flex flex-col cursor-pointer ${disabled ? "opacity-80" : ""}`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (disabled) return;
          onSelect(planKey);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(planKey);
          }
        }}
      >
        {(mostPopularLabel || topBadgeLabel) && (
          <div
            className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center md:px-6 px-4 text-sm py-1 rounded-full font-semibold border-[1px] ${topBadgeLabel
              ? "bg-gradient-to-r from-[#0E2B1E] to-[#1E4D36] text-[#C8FAD8] border-[#4DBA7D]"
              : "bg-gradient-to-r from-[#3541ED] to-[#767EF6] text-white border-white"
              }`}
          >
            {topBadgeLabel ?? t("mostPopularLabel")}
          </div>
        )}

        {/* Header */}
        <div
          className={`${cardSpacing.headerBlock} ${cardSpacing.headerMinHeight}`}
        >
          <div className="flex items-start gap-3 md:gap-6 mb-2">
            {getPlanIcon()}
            <div className="min-w-0 flex-1">
              <h3 className="text-xl md:text-3xl font-bold text-[#FCFAFA] leading-tight break-normal">
                {customTitle ?? t(`plans.${planKey}.name`)}
              </h3>
              <p className="text-[#767EF6] text-sm md:text-base font-semibold mt-1 leading-snug [overflow-wrap:anywhere] min-h-[56px]">
                {customSubtitle ?? t(`plans.${planKey}.${subTitleKey}`)}
              </p>
            </div>
          </div>
        </div>

        {/* Price - Centered */}
        <div
          className={`${cardSpacing.priceBlock} text-center ${cardSpacing.priceBlockHeight}`}
        >
          {renderPrice()}
          <div
            className={`${cardSpacing.descriptionTopGap} ${cardSpacing.descriptionHeight} overflow-hidden`}
          >
            <p className="text-[#F5F5F5] text-[14px] text-center">
              {customDescription ?? t(`plans.${planKey}.description`)}
            </p>
          </div>
        </div>
        {/* Footer */}
        <div className={cardSpacing.ctaTopGap}>
          <PricingGetStartedButton
            onClick={() => onSelect(planKey)}
            text={buttonTextOverride ?? t(`plans.${planKey}.getStarted`)}
            disabled={disabled}
            ctaVariant={ctaVariant}
          />

          <div className="mt-6">
            <h4 className="text-white text-base font-medium mb-3">
              {customWhatsIncludedTitle ?? t(`plans.${planKey}.whatsIncluded`)}
            </h4>

            <div className="space-y-3">
              {features.map((feature, index) => {
                const featureKey =
                  typeof feature === "string" ? feature : feature.key;
                const isSection =
                  typeof feature === "object" && Boolean(feature.section);
                const isComingSoon =
                  typeof feature === "string"
                    ? false
                    : Boolean(feature.comingSoon);
                const featureLabel =
                  customFeatureLabels?.[featureKey] ??
                  t(`plans.${planKey}.features.${featureKey}`);
                const isFirstComingSoon =
                  isComingSoon &&
                  !features
                    .slice(0, index)
                    .some(
                      (item) =>
                        typeof item === "object" && Boolean(item.comingSoon),
                    );

                if (isSection) {
                  return (
                    <div key={featureKey} className="pt-1">
                      <p className="text-white text-sm font-semibold [overflow-wrap:anywhere]">
                        {featureLabel}
                      </p>
                    </div>
                  );
                }

                return (
                  <div key={featureKey}>
                    {isFirstComingSoon ? (
                      <div className="relative my-14">
                        <div className="flex items-center gap-3">
                          <div className="h-px flex-1 bg-[#767EF6]/35" />
                          <span className="inline-flex rounded-full border border-[#767EF6]/70 bg-[#767EF6]/15 px-3 py-[10px] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A2C3FF]">
                            {resolvedComingSoonLabel}
                          </span>
                          <div className="h-px flex-1 bg-[#767EF6]/35" />
                        </div>
                      </div>
                    ) : null}
                    <div className="flex items-start">
                      <CircleCheck
                        className={`w-5 h-5 mr-3 flex-shrink-0 mt-0.5 ${isComingSoon ? "text-gray-400" : "text-white"
                          }`}
                      />
                      <span
                        className={`text-sm ${isComingSoon ? "text-[#B8B8B8]" : "text-white"}`}
                      >
                        <span className="[overflow-wrap:anywhere]">
                          {featureLabel}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingCard;
