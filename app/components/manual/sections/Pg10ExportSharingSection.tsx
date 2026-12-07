"use client";

import React from "react";
import { useTranslations } from "next-intl";

const ExportSharingSection: React.FC = () => {
  const t = useTranslations("Manual.content.exportSharing");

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

      {/* Exporting Code */}
      <div className="space-y-6 mt-8 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("exporting.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("exporting.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("exporting.stepTitle")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("exporting.step1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("exporting.step2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("exporting.step3")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("exporting.step4")}</span>
          </li>
        </ul>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg10_below_1_Exporting_Code_Copy_f7a0f7a814.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Publishing Rules */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("publishing.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("publishing.description")}
        </p>

        {/* Expectations */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("publishing.expectations.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.expectations.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.expectations.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.expectations.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.expectations.item4")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.expectations.item5")}</span>
            </li>
          </ul>
        </div>

        {/* Rejection Reasons */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("publishing.rejectionReasons.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.rejectionReasons.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.rejectionReasons.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.rejectionReasons.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.rejectionReasons.item4")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("publishing.rejectionReasons.item5")}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Deployment Workflow */}
      <div className="space-y-6 mt-12 md:pb-10  ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("deployment.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("deployment.description")}
        </p>

        {/* Step 1 */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("deployment.step1.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step1.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step1.item2")}</span>
            </li>
          </ul>
        </div>

        {/* Step 2 */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("deployment.step2.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("deployment.step2.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step2.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step2.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step2.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step2.item4")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-gray-300 italic mt-4">
            {t("deployment.step2.note")}
          </p>
        </div>

        {/* Step 3 */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("deployment.step3.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item4")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t("deployment.step3.forStrategies")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10     ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item5")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item6")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step3.item7")}</span>
            </li>
          </ul>
        </div>
        <img
          src="https://cms.pinegen.ai/uploads/pg10_below_Step_3_Trading_View_Test_Pine_Editor_Strategy_Tester_4dba6b8aae.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />

        {/* Step 4 */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("deployment.step4.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("deployment.step4.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example4")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example5")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step4.example6")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-gray-300 italic mt-4">
            {t("deployment.step4.note")}
          </p>
        </div>

        {/* Step 5 */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("deployment.step5.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("deployment.step5.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10       ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step5.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step5.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step5.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deployment.step5.item4")}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ExportSharingSection;
