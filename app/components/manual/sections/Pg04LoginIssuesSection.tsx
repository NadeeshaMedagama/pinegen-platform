"use client";

import React from "react";
import { useTranslations } from "next-intl";

const LoginIssuesSection: React.FC = () => {
  const t = useTranslations("Manual.content.loginIssues");

  return (
    <div className="space-y-8">
      {/* Main Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <div className="space-y-4">
        <p className="text-base sm:text-lg text-gray-300 md:pb-20">
          {t("intro")}
        </p>
      </div>

      {/* Section 1: Forgot Password / Password Reset */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section1.title")}
        </h2>

        {/* A) Start the reset */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section1.optionA.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionA.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionA.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionA.item3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionA.item4")}</span>
            </li>
          </ul>
        </div>

        {/* B) Open the reset email */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-#FCFAFA] mb-2">
            {t("section1.optionB.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionB.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionB.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionB.item3")}</span>
            </li>
          </ul>
        </div>

        {/* C) Create a new password */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section1.optionC.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionC.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionC.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section1.optionC.item3")}</span>
            </li>
          </ul>
        </div>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg_4_1_Forgot_Password_Password_Reset_Step_by_Step_7a4450efa8.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Section 2: Didn't Receive the Password Reset Email */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section2.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4">
          {t("section2.intro")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              {t("section2.item1Before")}
              <strong>{t("section2.item1Bold")}</strong>
              {t("section2.item1After")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>
              {t("section2.item2Before")}
              <strong>{t("section2.item2Bold1")}</strong>
              {t("section2.item2Middle")}
              <strong>{t("section2.item2Bold2")}</strong>
              {t("section2.item2After")}
            </span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section2.item3")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section2.item4")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section2.item5")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section2.item6")}</span>
          </li>
        </ul>
      </div>

      {/* Section 3: Login Blocked / Too Many Attempts */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section3.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4">
          {t("section3.intro")}
        </p>
        <div className="space-y-3">
          <p className="text-base sm:text-lg text-white font-semibold mb-2">
            {t("section3.whatToDo")}
          </p>
          <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10">
            <li>{t("section3.step1")}</li>
            <li>
              {t("section3.step2")}
              <ul className="space-y-2 mt-2 ml-6 list-disc">
                <li>{t("section3.step2Check1")}</li>
                <li>{t("section3.step2Check2")}</li>
                <li>{t("section3.step2Check3")}</li>
              </ul>
            </li>
            <li>{t("section3.step3")}</li>
          </ol>
        </div>
      </div>

      {/* Section 4: "Incorrect Email or Password" */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section4.title")}
        </h2>

        {/* A) You signed up with Google but are trying password login */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section4.optionA.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-2">
            {t("section4.optionA.descriptionBefore")}
            <strong>{t("section4.optionA.descriptionBold")}</strong>
            {t("section4.optionA.descriptionAfter")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section4.optionA.item1Before")}
                <strong>{t("section4.optionA.item1Bold")}</strong>
                {t("section4.optionA.item1After")}
              </span>
            </li>
          </ul>
        </div>

        {/* B) Email is not verified */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section4.optionB.title")}
          </h3>
          <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10">
            <li>{t("section4.optionB.item1")}</li>
            <li>{t("section4.optionB.item2")}</li>
          </ol>
        </div>

        {/* C) You're using a different email */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section4.optionC.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            {t("section4.optionC.description")}
          </p>
        </div>
      </div>

      {/* Section 5: Browser / Extension Issues */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section5.title")}
        </h2>
        <p className="text-base sm:text-lg font-semibold text-gray-300 mb-4">
          {t("section5.intro")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold mb-2">
          {t("section5.checklist")}
        </p>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10">
          <li>{t("section5.item1")}</li>
          <li>{t("section5.item2")}</li>
          <li>{t("section5.item3")}</li>
          <li>{t("section5.item4")}</li>
          <li>{t("section5.item5")}</li>
        </ol>
      </div>

      {/* Section 6: When to Contact Support */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section6.title")}
        </h2>
        <p className="text-base sm:text-lg text-white font-semibold mb-2">
          {t("section6.contactSupportIf")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 mb-4 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section6.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section6.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section6.item3")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mb-2">
          {t("section6.include")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10 ">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section6.includeItem1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("section6.includeItem2")}</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default LoginIssuesSection;
