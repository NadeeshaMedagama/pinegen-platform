"use client";

import React from "react";
import { useTranslations } from "next-intl";

const CreateAccountSection: React.FC = () => {
  const t = useTranslations("Manual.content.createAccount");

  return (
    <div className="space-y-8">
      {/* Main Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <div className="space-y-4">
        <p className="text-base sm:text-lg text-gray-300">
          {t("intro.paragraph1")}
        </p>
        <p className="text-base sm:text-lg text-gray-300">
          {t("intro.paragraph2")}
        </p>
        <p className="text-base sm:text-lg text-gray-300 md:pb-20">
          {t("intro.paragraph3")}
        </p>
      </div>

      {/* Before You Start */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("beforeYouStart.title")}
        </h2>
        <ul className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("beforeYouStart.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("beforeYouStart.item2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("beforeYouStart.item3")}</span>
          </li>
        </ul>
      </div>

      {/* Step 1 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step1.title")}
        </h2>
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
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg2_Step_1_Visit_Pine_Gen_AI_Website_cc89936ca0.png"
        alt=""
       width={800} height={450} />

      {/* Step 2 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step2.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4">
          {t("step2.intro")}
        </p>

        {/* Option A */}
        <div className="space-y-3 mb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("step2.optionA.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step2.optionA.item1Before")}
                <strong>{t("step2.optionA.item1Bold")}</strong>
                {t("step2.optionA.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step2.optionA.item2Before")}
                <strong>{t("step2.optionA.item2Bold")}</strong>
                {t("step2.optionA.item2After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.optionA.item3")}</span>
            </li>
          </ul>
        </div>
        <img
          src="https://cms.pinegen.ai/uploads/pg2_Option_A_Sign_up_with_Email_c1a127722d.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />

        {/* Option B */}
        <div className="space-y-3">
          <h3 className="text-xl sm:text-2xl font-bold text-[#FCFAFA] mb-2">
            {t("step2.optionB.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step2.optionB.item1Before")}
                <strong>{t("step2.optionB.item1Bold")}</strong>
                {t("step2.optionB.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.optionB.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("step2.optionB.item3")}</span>
            </li>
          </ul>
        </div>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/Option_B_Continue_with_Google_1ad0eacc50.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Step 3 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step3.title")}
        </h2>
        {/* If you can't find the email */}
        <div>
          <p className="text-base sm:text-lg text-white font-semibold mb-2">
            {t("step3.cantFind.title")}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step3.cantFind.item1Before")}
                <strong>{t("step3.cantFind.item1Bold")}</strong>
                {t("step3.cantFind.item1After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step3.cantFind.item2Before")}
                <strong>{t("step3.cantFind.item2Bold")}</strong>
                {t("step3.cantFind.item2Middle")}
                <strong>{t("step3.cantFind.item2Bold2")}</strong>
                {t("step3.cantFind.item2After")}
              </span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>
                {t("step3.cantFind.item3Before")}
                <strong>{t("step3.cantFind.item3Bold")}</strong>
                {t("step3.cantFind.item3After")}
              </span>
            </li>
          </ul>
        </div>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg2_Step_3_Verify_Your_Email_dbf9e58817.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Step 4 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step4.title")}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 md:pb-10 list-decimal list-outside pl-6 ml-0 marker:text-gray-300">
          <li className="pl-2">{t("step4.item1")}</li>
          <li className="pl-2">
            <span>{t("step4.item2Intro")}</span>
            <ul className="space-y-2 mt-2 ml-4 list-disc list-outside pl-5 marker:text-gray-300">
              <li>
                <span>
                  {t("step4.item2Sub1Before")}
                  <strong>{t("step4.item2Sub1Bold")}</strong>
                  {t("step4.item2Sub1After")}
                </span>
              </li>
              <li>{t("step4.item2Sub2")}</li>
            </ul>
          </li>
        </ol>
        <p className="text-base sm:text-lg text-gray-300 mt-4 md:pb-10">
          {t("step4.conclusion")}
        </p>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg_2_Step_4_Select_your_plan_Free_or_Paid_d7e84a16f0.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Step 5 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("step5.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-3">
          {t("step5.intro")}
        </p>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 md:pb-20 list-decimal list-outside pl-6 ml-0 marker:text-gray-300">
          <li className="pl-2">{t("step5.item1")}</li>
          <img
            src="https://cms.pinegen.ai/uploads/pg_2_Step_5_Complete_Your_Initial_Account_Setup_f4fbf9ca31.png"
            alt="PineGen AI"
            className="w-full h-auto"
           width={800} height={450} />
          <li className="pl-2">{t("step5.item2")}</li>
          <img
            src="https://cms.pinegen.ai/uploads/pg_2_Step_5_Complete_Your_Initial_Account_Setup_2_b907dfb1c0.png"
            alt="PineGen AI"
            className="w-full h-auto"
           width={800} height={450} />
        </ol>
      </div>
    </div>
  );
};

export default CreateAccountSection;
