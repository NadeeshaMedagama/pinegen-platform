"use client";

import React from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useTranslations } from "next-intl";
import { CodeXml, Clock, ShieldCheck, Smile, DollarSign, Repeat2 } from "lucide-react";
import { useLandingCms } from "@/app/contexts/LandingCmsContext";

const WHY_CHOOSE_ICONS = [
  CodeXml,
  Smile,
  Clock,
  DollarSign,
  ShieldCheck,
  Repeat2,
] as const;

const WhyChoose: React.FC = () => {
  const t = useTranslations("WhyChoose");
  const cms = useLandingCms();

  // Helper function to get translation with fallback
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    if (
      translated === `WhyChoose.${key}` ||
      translated.startsWith("WhyChoose.")
    ) {
      return fallback;
    }
    return translated;
  };

  const defaultFeatures = [
    {
      titleKey: "noCoding.title",
      titleFallback: "No Coding Needed",
      descriptionKey: "noCoding.description",
      descriptionFallback:
        "Create TradingView strategies using simple text prompts. No programming required.",
    },
    {
      titleKey: "errorFree.title",
      titleFallback: "Error Free",
      descriptionKey: "errorFree.description",
      descriptionFallback:
        "Generate clean Pine Script code that compiles correctly in Pine Script v6.",
    },
    {
      titleKey: "realTimeCompilation.title",
      titleFallback: "Real-time Code Compilation",
      descriptionKey: "realTimeCompilation.description",
      descriptionFallback:
        "Generate, validate, and test Pine Script instantly. No waiting. No manual fixes.",
    },
    {
      titleKey: "costEffective.title",
      titleFallback: "Cost Effective",
      descriptionKey: "costEffective.description",
      descriptionFallback:
        "Save time and money while building high-quality TradingView strategies faster.",
    },
    {
      titleKey: "safeCloud.title",
      titleFallback: "Safe & Cloud-Based",
      descriptionKey: "safeCloud.description",
      descriptionFallback:
        "Pine Script strategies are stored securely in the cloud and accessible anytime.",
    },
    {
      titleKey: "smartDebugging.title",
      titleFallback: "Smart Debugging",
      descriptionKey: "smartDebugging.description",
      descriptionFallback:
        "Instantly fix broken or incomplete Pine Script specifically trained using an AI debugger.",
    },
  ];

  const cmsItems = cms?.whyChooseItems ?? [];
  const useCmsCards =
    cmsItems.length > 0 &&
    cmsItems.some((item) => item.title?.trim() || item.description?.trim());

  const features = defaultFeatures.map((feature, index) => {
    const cmsItem = useCmsCards ? cmsItems[index] : undefined;
    return {
      icon: WHY_CHOOSE_ICONS[index] ?? CodeXml,
      title:
        cmsItem?.title?.trim() ||
        getTranslation(feature.titleKey, feature.titleFallback),
      description:
        cmsItem?.description?.trim() ||
        getTranslation(feature.descriptionKey, feature.descriptionFallback),
    };
  });

  return (
    <LazyMotion features={domAnimation}>
    <section className="relative w-full  flex flex-col items-center justify-center overflow-hidden py-20 bg-[#191919]">
      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 h-full flex flex-col justify-center">
        {/* Title Section */}
        <div className="text-center mb-12  md:mb-16 md:mt-0 mt-20">
          <m.h2
            initial={{ opacity: 0, y: -20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-3 sm:mb-4 md:mb-6 text-2xl md:text-3xl lg:text-[40px] !leading-8 
            md:!leading-10 lg:!leading-[55px] text-[#F5F5F5] text-center mx-auto max-w-4xl"
            style={{
              fontStyle: "normal",
              fontWeight: 800,
            }}
          >
            <div className="text-[#767EF6]">
              {cms?.whyChooseTitlePart1?.trim() ||
                getTranslation("titlePart1", "Why Choose PineGen AI")}
            </div>
            <div className="text-[#FCFAFA]">
              {cms?.whyChooseTitlePart2?.trim() ||
                getTranslation("titlePart2", "for Pine Script Automation")}
            </div>
          </m.h2>
        </div>

        {/* Features Grid - 2x3 Grid */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8 flex-1 md:max-w-6xl max-w-[350px] mx-auto">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <m.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="flex flex-row items-start gap-4 sm:gap-6  p-6 sm:p-8 rounded-[10px] border border-[#615D5D]"
              >
                {/* Icon */}
                <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 flex items-center item relative md:mt-8">
                  <IconComponent
                    className="text-[#F5F5F5] w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12"
                    strokeWidth={1}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 ">
                  <h3
                    className="text-[#F5F5F5] font-bold mb-2 sm:mb-3"
                    style={{
                      fontSize: "clamp(18px, 3vw, 24px)",
                      lineHeight: "1.3",
                    }}
                  >
                    {feature.title}
                  </h3>
                  <p
                    className="text-[#FCFAFA] font-semibold"
                    style={{
                      fontSize: "clamp(14px, 2vw, 18px)",
                      lineHeight: "1.5",
                    }}
                  >
                    {feature.description}
                  </p>
                </div>
              </m.div>
            );
          })}
        </div>
      </div>
    </section>
    </LazyMotion>
  );
};

export default WhyChoose;
