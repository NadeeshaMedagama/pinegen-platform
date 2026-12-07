"use client";

import React from "react";
import { useTranslations } from "next-intl";

const ChatMemorySection: React.FC = () => {
  const t = useTranslations("Manual.content.chatMemory");

  return (
    <div className="space-y-8">
      {/* Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <p className="text-base sm:text-lg text-gray-300">
        {t("introParagraph1")}
      </p>
      <p className="text-base sm:text-lg text-gray-300 md:pb-20">
        {t("introParagraph2")}
      </p>

      {/* What PineGen Remembers */}
      <div className="space-y-6 mt-8 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6]">
          {t("whatRemembers.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("whatRemembers.descriptionBefore")}
          <strong>{t("whatRemembers.descriptionBold")}</strong>
          {t("whatRemembers.descriptionAfter")}
        </p>

        {/* Previous Prompts */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("whatRemembers.prompts.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.prompts.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.prompts.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.prompts.item3")}</span>
            </li>
          </ul>
        </div>

        {/* Latest Code */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("whatRemembers.code.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.code.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.code.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.code.item3")}</span>
            </li>
          </ul>
        </div>

        {/* Refinement History */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("whatRemembers.history.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.history.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.history.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.history.item3")}</span>
            </li>
          </ul>
        </div>

        {/* Context for Continue Prompts */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("whatRemembers.context.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
            {t("whatRemembers.context.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.context.example1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.context.example2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.context.example3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.context.example4")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("whatRemembers.context.example5")}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-gray-300  mt-4 md:pb-20">
            {t("whatRemembers.context.note")}
          </p>
        </div>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg7_above_Using_Chat_Memory_in_Pine_Gen_AI_Best_Practices_503d4e6cde.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Best Practice */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("bestPractice.title")}
        </h2>

        {/* Practice 1 */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("bestPractice.practice1.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10  ">
            {t("bestPractice.practice1.description")}
          </p>
        </div>

        {/* Practice 2 */}
        <div className="space-y-3 mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA]">
            {t("bestPractice.practice2.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10  ">
            {t("bestPractice.practice2.description")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("bestPractice.practice2.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("bestPractice.practice2.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("bestPractice.practice2.item3")}</span>
            </li>
          </ul>
          <div className="space-y-3 mt-4 md:pb-10 ">
            <p className="text-base sm:text-lg text-white font-semibold">
              {t("bestPractice.practice2.example.title")}
            </p>
            <div className="bg-[#2a2a2a] border-l-4 border-[#767EF6] p-4 rounded">
              <p className="text-base sm:text-lg text-gray-300 font-mono whitespace-pre-wrap ">
                {t("bestPractice.practice2.example.text")}
              </p>
            </div>
          </div>
        </div>
        <img
          src="https://cms.pinegen.ai/uploads/pg7_below_the_last_example_2d762eb371.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />
      </div>
    </div>
  );
};

export default ChatMemorySection;
