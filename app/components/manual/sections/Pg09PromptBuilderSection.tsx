"use client";

import React from "react";
import { useTranslations } from "next-intl";

const PromptBuilderSection: React.FC = () => {
  const t = useTranslations("Manual.content.promptBuilder");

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

      <img
        src="https://cms.pinegen.ai/uploads/pg9_above_Step_1_Open_the_Prompt_Builder_5dfc2c61af.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />
      {/* Step 1 */}
      <div className="space-y-6 mt-8 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step1.title")}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10">
          <li>{t("step1.item1")}</li>
          <li>{t("step1.item2")}</li>
          <li>{t("step1.item3")}</li>
        </ol>
      </div>

      {/* Step 2 */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step2.title")}
        </h2>

        {/* Section A */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("step2.sectionA.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("step2.sectionA.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionA.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionA.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionA.item3")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t("step2.sectionA.example")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionA.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionA.example2")}</span>
            </li>
          </ul>
        </div>

        {/* Section B */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("step2.sectionB.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("step2.sectionB.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10     ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.item4")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t("step2.sectionB.example")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10     ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionB.example2")}</span>
            </li>
          </ul>
        </div>

        {/* Section C */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("step2.sectionC.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("step2.sectionC.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionC.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionC.item2")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t("step2.sectionC.example")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionC.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionC.example2")}</span>
            </li>
          </ul>
        </div>

        {/* Section D */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("step2.sectionD.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("step2.sectionD.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionD.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionD.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionD.item3")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white  mt-4">
            {t("step2.sectionD.example")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionD.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.sectionD.example2")}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Step 3 */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step3.title")}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10   ">
          <li>{t("step3.item1")}</li>
          <li>{t("step3.item2")}</li>
          <li>{t("step3.item3")}</li>
        </ol>
      </div>

      {/* Step 4 */}
      <div className="space-y-6 mt-12 md:pb-10    ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step4.title")}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10       ">
          <li>{t("step4.item1")}</li>
          <li>{t("step4.item2")}</li>
          <li>{t("step4.item3")}</li>
        </ol>
      </div>
    </div>
  );
};

export default PromptBuilderSection;
