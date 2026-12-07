"use client";

import React from "react";
import { useTranslations } from "next-intl";

const LongPromptsSection: React.FC = () => {
  const t = useTranslations("Manual.content.longPrompts");

  return (
    <div className="space-y-8">
      {/* Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-4 md:mb-32">
        {t("title")}
      </h2>

      {/* Subtitle */}
      <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#767EF6] mb-4 md:pb-10">
        {t("subtitle")}
      </h2>

      {/* Introduction */}
      <div className="space-y-4 md:pb-20">
        <p className="text-base sm:text-lg text-gray-300">
          {t("introParagraph1")}
        </p>
        <p className="text-base sm:text-lg text-gray-300">
          {t("introParagraph2Before")}
          <strong>{t("introParagraph2Bold")}</strong>
          {t("introParagraph2After")}
        </p>
      </div>

      {/* Character Limit Section */}
      <div className="space-y-6 mt-8 md:pb-10 ">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
          {t("characterLimit.title")}
        </h3>
        <p className="text-base sm:text-lg text-white font-semibold mb-4 md:pb-10">
          {t("characterLimit.rule")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold mb-4 md:pb-10">
          {t("characterLimit.ifLonger")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("characterLimit.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("characterLimit.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("characterLimit.item3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 mt-4 md:pb-20">
          {t("characterLimit.tipBefore")}
          <strong>{t("characterLimit.tipBold1")}</strong>
          {t("characterLimit.tipAfter1")}
          <strong>{t("characterLimit.tipBold2")}</strong>
          {t("characterLimit.tipAfter2")}
          <strong>{t("characterLimit.tipBold3")}</strong>
          {t("characterLimit.tipAfter3")}
          <strong>{t("characterLimit.tipBold4")}</strong>
          {t("characterLimit.tipAfter4")}
        </p>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg6_Character_Limit_Rule_3d342eb948.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Method 1 */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
          {t("method1.title")}
        </h3>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t("method1.description")}
        </p>

        <div className="space-y-4">
          <p className="text-base sm:text-lg text-white font-semibold">
            {t("method1.whyWorks")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method1.reason1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method1.reason2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method1.reason3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method1.reason4")}</span>
            </li>
          </ul>
        </div>

        <div className="space-y-4 mt-6 md:pb-10     ">
          <p className="text-base sm:text-lg text-white font-semibold mb-4 md:pb-10">
            {t("method1.recommendedTitle")}
          </p>

          {/* Part 1 */}
          <div className="space-y-3">
            <h4 className="text-lg sm:text-xl md:text-2xl font-bold text-[#FCFAFA] mb-4 md:pb-10">
              {t("method1.part1.title")}
            </h4>
            <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
              {t("method1.part1.description")}
            </p>
            <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part1.item1")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part1.item2")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part1.item3")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part1.item4")}</span>
              </li>
            </ul>
          </div>

          {/* Part 2 */}
          <div className="space-y-3 mt-6">
            <h4 className="text-lg sm:text-xl md:text-2xl font-bold text-[#FCFAFA] mb-4 md:pb-10">
              {t("method1.part2.title")}
            </h4>
            <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
              {t("method1.part2.description")}
            </p>
            <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part2.item1")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part2.item2")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part2.item3")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part2.item4")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("method1.part2.item5")}</span>
              </li>
            </ul>
          </div>

          <p className="text-base sm:text-lg text-gray-300 mt-4 md:pb-20">
            {t("method1.note")}
          </p>

          {/* Example 1 */}
          <div className="space-y-3 mt-6">
            <h4 className="text-lg sm:text-xl font-bold text-[#FCFAFA] mb-4 md:pb-10">
              {t("method1.example1.title")}
            </h4>
            <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
              <p className="text-base sm:text-lg text-white font-semibold mb-2">
                {t("method1.example1.label")}
              </p>
              <p className="text-base sm:text-lg text-gray-300 font-mono whitespace-pre-wrap">
                {t("method1.example1.text")}
              </p>
            </div>
          </div>

          {/* Example 2 */}
          <div className="space-y-3 mt-6">
            <h4 className="text-lg sm:text-xl font-bold text-[#FCFAFA] mb-4 md:pb-10">
              {t("method1.example2.title")}
            </h4>
            <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
              <p className="text-base sm:text-lg text-white font-semibold mb-2">
                {t("method1.example2.label")}
              </p>
              <p className="text-base sm:text-lg text-gray-300 font-mono whitespace-pre-wrap">
                {t("method1.example2.text")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Method 2 */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2">
          {t("method2.title")}
        </h3>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10  ">
          {t("method2.description")}
        </p>

        <div className="space-y-4">
          <p className="text-base sm:text-lg text-white font-semibold">
            {t("method2.whyWorks")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method2.reason1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method2.reason2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method2.reason3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("method2.reason4Before")}
                <strong>{t("method2.reason4Bold")}</strong>
                {t("method2.reason4After")}
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-4 mt-6 md:pb-10     ">
          <p className="text-base sm:text-lg text-white font-semibold">
            {t("method2.recommendedTitle")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("method2.item1Before")}
                <strong>{t("method2.item1Bold")}</strong>
                {t("method2.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("method2.item2Before")}
                <strong>{t("method2.item2Bold")}</strong>
                {t("method2.item2After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("method2.item3")}</span>
            </li>
          </ul>

          {/* Example */}
          <div className="space-y-3 mt-6 md:pb-10 ">
            <h4 className="text-lg sm:text-xl font-bold text-[#767EF6] mb-4 md:pb-10  ">
              {t("method2.example.title")}
            </h4>
            <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
              <p className="text-base sm:text-lg text-gray-300 font-mono whitespace-pre-wrap ">
                {t("method2.example.text")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LongPromptsSection;
