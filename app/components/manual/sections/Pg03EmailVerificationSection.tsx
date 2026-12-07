"use client";

import React from "react";
import { useTranslations } from "next-intl";

const EmailVerificationSection: React.FC = () => {
  const t = useTranslations("Manual.content.emailVerification");

  return (
    <div className="space-y-8">
      {/* Main Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <div className="space-y-4">
        <p className="text-base sm:text-lg text-gray-300 ">
          {t("intro.paragraph1Before")}
          <strong>{t("intro.paragraph1Bold")}</strong>
          {t("intro.paragraph1After")}
        </p>
        <p className="text-base sm:text-lg text-gray-300 md:pb-20">
          {t("intro.paragraph2")}
        </p>
      </div>

      {/* Section 1: Email Verification Process */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section1.title")}
        </h2>
        <ol className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 list-decimal md:pb-10 [&>li::marker]:font-bold">
          <li>
            {t("section1.step1Before")}
            <strong>{t("section1.step1Bold")}</strong>
            {t("section1.step1After")}
          </li>
          <li>
            {t("section1.step2Before")}
            <strong>{t("section1.step2Bold")}</strong>
            {t("section1.step2After")}
          </li>
          <li>
            {t("section1.step3Before")}
            <strong>{t("section1.step3Bold")}</strong>
            {t("section1.step3After")}
          </li>
          <li>
            {t("section1.step4Before")}
            <strong>{t("section1.step4Bold")}</strong>
            {t("section1.step4After")}
          </li>
          <li>{t("section1.step5")}</li>
        </ol>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg3_1_Email_Verification_Process_Step_by_Step_86cbe7462f.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Section 2: Didn't Receive Verification Email */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section2.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t("section2.intro")}
        </p>

        {/* A) Check the correct folders */}
        <div className="space-y-3 mb-4 md:pb-10">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section2.optionA.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionA.item1Before")}
                <strong>{t("section2.optionA.item1Bold")}</strong>
                {t("section2.optionA.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionA.item2Before")}
                <strong>{t("section2.optionA.item2Bold")}</strong>
                {t("section2.optionA.item2After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionA.item3Before")}
                <strong>{t("section2.optionA.item3Bold1")}</strong>
                {t("section2.optionA.item3Middle")}
                <strong>{t("section2.optionA.item3Bold2")}</strong>
                {t("section2.optionA.item3Middle2")}
                <strong>{t("section2.optionA.item3Bold3")}</strong>
                {t("section2.optionA.item3After")}
              </span>
            </li>
          </ul>
        </div>

        {/* B) Resend the email */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section2.optionB.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionB.item1Before")}
                <strong>{t("section2.optionB.item1Bold")}</strong>
                {t("section2.optionB.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section2.optionB.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section2.optionB.item3")}</span>
            </li>
          </ul>
        </div>

        {/* C) Make sure your email was typed correctly */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section2.optionC.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionC.item1Before")}
                <span style={{ color: "#A2C3FF" }}>
                  {t("section2.optionC.item1Con")}
                </span>
                {t("section2.optionC.item1Middle")}
                <span style={{ color: "#A2C3FF" }}>
                  {t("section2.optionC.item1Com")}
                </span>
                {t("section2.optionC.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionC.item2Before")}
                <strong>{t("section2.optionC.item2Bold")}</strong>
                {t("section2.optionC.item2After")}
              </span>
            </li>
          </ul>
        </div>

        {/* D) Disable ad blockers / privacy tools */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section2.optionD.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4">
            {t("section2.optionD.intro")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionD.item1Before")}
                <strong>{t("section2.optionD.item1Bold")}</strong>
                {t("section2.optionD.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section2.optionD.item2")}</span>
            </li>
          </ul>
        </div>

        {/* E) Try Incognito / Private window */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("section2.optionE.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10     ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionE.item1Before")}
                <strong>{t("section2.optionE.item1Bold")}</strong>
                {t("section2.optionE.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("section2.optionE.item2Before")}
                <strong>{t("section2.optionE.item2Bold")}</strong>
                {t("section2.optionE.item2After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("section2.optionE.item3")}</span>
            </li>
          </ul>
        </div>

        {/* F) If nothing works */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl  text-[#FCFAFA] mb-2">
            {t("section2.optionF.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 ml-6">
            {t("section2.optionF.description")}
          </p>
        </div>
      </div>

      {/* Section 3: Wrong Email */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("section3.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t("section3.intro")}
        </p>
        <div className="space-y-3">
          <p className="text-base sm:text-lg text-white font-semibold mb-2">
            {t("section3.whatToDo")}
          </p>
          <p className="text-base sm:text-lg text-gray-300 mb-4">
            {t("section3.solution")}
          </p>
          <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal">
            <li>{t("section3.step1")}</li>
            <li>{t("section3.step2")}</li>
            <li>{t("section3.step3")}</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationSection;
