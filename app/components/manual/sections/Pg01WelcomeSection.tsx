"use client";

import React from "react";
import { useTranslations } from "next-intl";

const WelcomeSection: React.FC = () => {
  const tWelcome = useTranslations("Manual.content.welcome");
  const tFirstProject = useTranslations("Manual.content.firstProject");
  const tKeyFeatures = useTranslations("Manual.content.keyFeatures");
  const tPricing = useTranslations("Manual.content.pricingOverview");
  const tWhyChoose = useTranslations("Manual.content.whyChoose");

  return (
    <div className="space-y-12">
      {/* Welcome to PineGen AI */}
      <div className="space-y-6">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
          {tWelcome("title")}
        </h2>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4">
          {tWelcome("whatIs.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {tWelcome("whatIs.description1")}
        </p>

        <p className="text-base sm:text-lg text-gray-300 pb-6 md:pb-32 ">
          {tWelcome("whatIs.description2")}
        </p>
        <img
          src="https://cms.pinegen.ai/uploads/1pg_What_is_Pine_Gen_AI_aadd4bdb63.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />
      </div>

      {/* What PineGen AI does */}
      <div className="space-y-4">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-2 md:pb-10">
          {tWelcome("whatDoes.title")}
        </h2>
        <p className="text-base sm:text-lg text-white font-semibold">
          {tWelcome("whatDoes.subtitle")}
        </p>
        <ul className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("whatDoes.generate")}</strong>{" "}
              {tWelcome("whatDoes.generateDesc")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("whatDoes.fix")}</strong>{" "}
              {tWelcome("whatDoes.fixDesc")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("whatDoes.explain")}</strong>{" "}
              {tWelcome("whatDoes.explainDesc")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("whatDoes.chat")}</strong>{" "}
              {tWelcome("whatDoes.chatDesc")}
            </span>
          </li>
        </ul>
      </div>

      {/* Who it's for */}
      <div className="space-y-6">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tWelcome("whoItsFor.title")}
        </h2>

        <div className="space-y-6 md:pb-36">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
              {tWelcome("whoItsFor.beginners.title")}
            </h3>
            <p className="text-base sm:text-lg text-white">
              {tWelcome("whoItsFor.beginners.description")}
            </p>
          </div>

          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
              {tWelcome("whoItsFor.advanced.title")}
            </h3>
            <p className="text-base sm:text-lg text-white">
              {tWelcome("whoItsFor.advanced.description")}
            </p>
          </div>
        </div>
      </div>

      {/* Supported Pine versions */}
      <div className="space-y-4">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tWelcome("supportedVersions.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {tWelcome("supportedVersions.intro")}
        </p>
        <ul className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("supportedVersions.v6.title")}</strong>{" "}
              {tWelcome("supportedVersions.v6.description")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tWelcome("supportedVersions.v5v4.title")}</strong>{" "}
              {tWelcome("supportedVersions.v5v4.description")}{" "}
              <a
                href={tWelcome("supportedVersions.v5v4.linkUrl")}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#767EF6] underline hover:text-[#A2C3FF] transition-colors"
              >
                {tWelcome("supportedVersions.v5v4.descriptionLink")}
              </a>
            </span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 mt-4 md:pb-20">
          <strong>{tWelcome("supportedVersions.takeaway.title")}</strong>{" "}
          {tWelcome("supportedVersions.takeaway.description")}
        </p>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pq_1_Supported_Pine_Script_Versions_2b422fcdfa.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* How to create your first project */}
      <div className="space-y-6">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tFirstProject("title")}
        </h2>
        <ol className="space-y-3 text-base sm:text-lg text-white ml-6 list-decimal md:pb-10">
          <li>
            <strong>{tFirstProject("steps.step1Bold")}</strong>
            {tFirstProject("steps.step1After")}
          </li>
          <li>
            <strong>{tFirstProject("steps.step2Bold")}</strong>
            {tFirstProject("steps.step2After")}
          </li>
          <li>{tFirstProject("steps.step3")}</li>
          <li>{tFirstProject("steps.step4")}</li>
          <li>{tFirstProject("steps.step5")}</li>
        </ol>
      </div>

      {/* Key features in PineGen AI */}
      <div className="space-y-6">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tKeyFeatures("title")}
        </h2>
        <p className="text-base sm:text-lg text-white">
          {tKeyFeatures("description")}
        </p>
        <ul className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 md:pb-20">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.promptToCode")}</strong> -{" "}
              {tKeyFeatures("list.promptToCodeDesc")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.explainMode")}</strong> (
              {tKeyFeatures("list.explainModeDesc")})
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.backtesting")}</strong>
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.chatMemory")}</strong>
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.threads")}</strong>{" "}
              {tKeyFeatures("list.threadsDesc")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              <strong>{tKeyFeatures("list.scriptSaving")}</strong>
            </span>
          </li>
        </ul>
      </div>

      {/* Pricing plan (overview) */}
      <div className="space-y-6">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tPricing("title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {tPricing.rich("description", {
            link: (chunks) => (
              <a
                href={tPricing("linkUrl")}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white underline hover:text-white transition-colors"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
        <div className="space-y-4 text-base sm:text-lg text-white md:pb-20">
          <div className="space-y-2">
            <p className="font-semibold">{tPricing("monthlyTitle")}</p>
            <ul className="space-y-2 ml-6 list-disc">
              <li>{tPricing("monthlyBasic")}</li>
              <li>{tPricing("monthlyPro")}</li>
              <li>{tPricing("monthlyBusiness")}</li>
            </ul>
          </div>
          <img
            src="https://cms.pinegen.ai/uploads/1pg_Pricing_Plans_and_Credits_mothly_41f4a03fcb.png"
            alt="PineGen AI"
            className="w-full h-auto"
           width={800} height={450} />

          <div className="space-y-2">
            <p className="font-semibold">
              {tPricing("yearlyTitle")}{" "}
              <span className="text-gray-400">{tPricing("yearlyNote")}</span>
            </p>
            <ul className="space-y-2 ml-6 list-disc">
              <li>{tPricing("yearlyBasic")}</li>
              <li>{tPricing("yearlyPro")}</li>
              <li>{tPricing("yearlyBusiness")}</li>
            </ul>
          </div>
        </div>
        <img
          src="https://cms.pinegen.ai/uploads/1pg_Pricing_Plans_and_Credits_yearly_bffdf5170c.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />
      </div>

      {/* Why Traders Choose Pinegen AI */}
      <div className="space-y-6">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {tWhyChoose("title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 md:pb-10">
          {tWhyChoose("description1Before")}
          <strong>{tWhyChoose("description1Bold")}</strong>
          {tWhyChoose("description1After")}
        </p>
        <p className="text-base sm:text-lg text-gray-300 md:pb-20">
          {tWhyChoose("description2Before")}
          <strong>{tWhyChoose("description2Bold")}</strong>
          {tWhyChoose("description2After")}
        </p>
      </div>
    </div>
  );
};

export default WelcomeSection;
