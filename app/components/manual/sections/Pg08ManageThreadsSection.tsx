"use client";

import React from "react";
import { useTranslations } from "next-intl";

const ManageThreadsSection: React.FC = () => {
  const t = useTranslations("Manual.content.manageThreads");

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

      {/* What a Thread Is */}
      <div className="space-y-4 mt-8 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("whatIsThread.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("whatIsThread.description")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("whatIsThread.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("whatIsThread.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("whatIsThread.item3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300  mt-4 md:pb-10">
          {t("whatIsThread.note")}
        </p>
        <p className="text-base sm:text-lg text-white ">
          {t("whatIsThread.rule")}
        </p>
      </div>

      {/* Managing Multiple Strategies */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6]">
          {t("managingMultiple.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("managingMultiple.description")}
        </p>
        <img
          src="https://cms.pinegen.ai/uploads/pg8_below_Managing_Multiple_Strategies_1dc60fdf4d.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />

        {/* Best Practice */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("managingMultiple.bestPractice.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300">
            {t("managingMultiple.bestPractice.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.bestPractice.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.bestPractice.item2")}</span>
            </li>
          </ul>
        </div>

        {/* Spec Sheet */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("managingMultiple.specSheet.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("managingMultiple.specSheet.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item4")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item5")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("managingMultiple.specSheet.item6")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-gray-300  mt-4 md:pb-20">
            {t("managingMultiple.specSheet.note")}
          </p>
        </div>
      </div>

      {/* Deleting a Thread */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6]">
          {t("deleting.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("deleting.description")}
        </p>

        {/* What You Lose */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-red-400">
            {t("deleting.whatYouLose.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouLose.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouLose.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouLose.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouLose.item4")}</span>
            </li>
          </ul>
        </div>

        {/* What You Don't Lose */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-green-400">
            {t("deleting.whatYouDontLose.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10   ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouDontLose.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouDontLose.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatYouDontLose.item3")}</span>
            </li>
          </ul>
        </div>
        <img
          src="https://cms.pinegen.ai/uploads/pg8_below_Deleting_a_Thread_And_What_Is_Lost_5f7ffae612.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />

        {/* Recommendation */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("deleting.recommendation.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10        ">
            {t("deleting.recommendation.description")}
          </p>
          <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10     ">
            <li>{t("deleting.recommendation.item1")}</li>
            <li>{t("deleting.recommendation.item2")}</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default ManageThreadsSection;
