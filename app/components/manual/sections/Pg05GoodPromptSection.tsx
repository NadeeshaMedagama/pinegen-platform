"use client";

import React from "react";
import { useTranslations } from "next-intl";
import ManualSectionHeader from "../ManualSectionHeader";

const GoodPromptSection: React.FC = () => {
  const t = useTranslations("Manual.content.goodPrompt");

  return (
    <div className="space-y-8">
      {/* Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <p className="text-base sm:text-lg text-gray-300 md:pb-20">
        {t("intro")}
      </p>

      {/* Guide Title */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("guideTitle")}
        </h2>

        {/* Guide Intro */}
        <p className="text-base sm:text-lg text-white font-semibold mb-6 md:pb-10">
          {t("guideIntro")}
        </p>
      </div>

      {/* Step 1 */}
      <div className="space-y-4 md:pb-10">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] md:pb-10">
          {t("step1.title")}
        </h3>
        <p className="text-base sm:text-lg text-gray-300 md:pb-10">
          {t("step1.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("step1.include")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step1.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step1.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step1.item3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mt-4 md:pb-10">
          {t("step1.example")}
        </p>
        <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
          <p className="text-base sm:text-lg text-gray-300 font-mono">
            {t("step1.exampleText")}
          </p>
        </div>
      </div>

      {/* Step 2 */}
      <div className="space-y-4 mt-6 md:pb-10 ">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
          {t("step2.title")}
        </h3>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t("step2.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("step2.goodIncludes")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.item3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mt-4 md:pb-10   ">
          {t("step2.example")}
        </p>
        <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
          <p className="text-base sm:text-lg text-gray-300 font-mono">
            {t("step2.exampleText")}
          </p>
        </div>
        <p className="text-base sm:text-lg text-white font-semibold mt-4 md:pb-10">
          {t("step2.avoid")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.avoidItem1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.avoidItem2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step2.avoidItem3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 italic mt-4 md:pb-10">
          {t("step2.note")}
        </p>
      </div>

      {/* Step 3 */}
      <div className="space-y-4 mt-6 md:pb-10 ">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
          {t("step3.title")}
        </h3>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t("step3.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("step3.canUse")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step3.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step3.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step3.item3")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("step3.item4")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mt-4 md:pb-10">
          {t("step3.example")}
        </p>
        <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
          <p className="text-base sm:text-lg text-gray-300 font-mono">
            {t("step3.exampleText")}
          </p>
        </div>
        <p className="text-base sm:text-lg text-white font-semibold mt-4">
          {t("step3.whyMatters")}
        </p>
        <p className="text-base sm:text-lg text-gray-300 md:pb-20">
          {t("step3.whyMattersText")}
        </p>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg_5_Above_Good_Prompt_vs_Bad_Prompt_d4fe6e29a6.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Comparison Section */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("comparison.title")}
        </h2>

        {/* Bad Prompt */}
        <div className="space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-red-400">
            {t("comparison.bad.title")}
          </h3>
          <div className="bg-[#2a2a2a] border-l-4 border-red-500 p-4 rounded">
            <p className="text-base sm:text-lg text-gray-300 font-mono">
              {t("comparison.bad.text")}
            </p>
          </div>
          <p className="text-base sm:text-lg text-white font-semibold">
            {t("comparison.bad.whyFails")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.bad.reason1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.bad.reason2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.bad.reason3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.bad.reason4")}</span>
            </li>
          </ul>
        </div>

        {/* Good Prompt */}
        <div className="space-y-4 mt-8">
          <h3 className="text-xl sm:text-2xl font-bold text-green-400">
            {t("comparison.good.title")}
          </h3>
          <div className="bg-[#2a2a2a] border-l-4 border-green-500 p-4 rounded">
            <p className="text-base sm:text-lg text-gray-300 font-mono whitespace-pre-wrap">
              {t("comparison.good.text")}
            </p>
          </div>
          <p className="text-base sm:text-lg text-white font-semibold">
            {t("comparison.good.whyWorks")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.good.reason1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.good.reason2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.good.reason3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("comparison.good.reason4")}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default GoodPromptSection;
