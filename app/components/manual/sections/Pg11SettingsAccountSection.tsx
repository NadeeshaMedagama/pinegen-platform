"use client";

import React from "react";
import { useTranslations } from "next-intl";

const SettingsAccountSection: React.FC = () => {
  const t = useTranslations("Manual.content.settingsAccount");

  return (
    <div className="space-y-8">
      {/* Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t("title")}
      </h2>

      {/* Introduction */}
      <p className="text-base sm:text-lg text-gray-300 md:pb-20">
        {t.rich("intro", {
          b: (chunks) => <strong>{chunks}</strong>,
        })}
      </p>

      {/* Profile Settings */}
      <div className="space-y-6 mt-8 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("profile.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("profile.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("profile.howToTitle")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step3")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step4")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step5")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("profile.step6")}</span>
          </li>
        </ul>
      </div>
      <img
        src="https://cms.pinegen.ai/uploads/pg11_below_1_Profile_Settings_919de0ad2f.png"
        alt="PineGen AI"
        className="w-full h-auto"
       width={800} height={450} />

      {/* Password Change */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("password.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("password.description")}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t("password.howToTitle")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("password.step1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("password.step2")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("password.step3")}</span>
          </li>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-12 mt-2 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("password.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("password.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("password.item3")}</span>
            </li>
          </ul>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("password.step4")}</span>
          </li>
        </ul>
        <div className="space-y-2 mt-4 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("password.googleSignup.title")}
          </h3>
          <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
            {t("password.googleSignup.description")}
          </p>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="space-y-6 mt-12 md:pb-10  ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("notifications.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("notifications.description")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("notifications.item1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("notifications.item2")}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mt-4">
          {t("notifications.howToTitle")}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("notifications.step1")}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t("notifications.step2")}</span>
          </li>
        </ul>
      </div>

      {/* Subscription Management */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("subscription.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("subscription.description")}
        </p>
        <img
          src="https://cms.pinegen.ai/uploads/pg11_below_2_Change_Plan_and_Subscription_Management_e95775267d.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />

        {/* How to Upgrade */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("subscription.howToUpgrade.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToUpgrade.step1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToUpgrade.step2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToUpgrade.step3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToUpgrade.step4")}</span>
            </li>
          </ul>
        </div>

        {/* How to Check */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t("subscription.howToCheck.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToCheck.step1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("subscription.howToCheck.step2")}</span>
            </li>
            <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-12 mt-2">
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("subscription.howToCheck.item1")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("subscription.howToCheck.item2")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("subscription.howToCheck.item3")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("subscription.howToCheck.item4")}</span>
              </li>
            </ul>
          </ul>
        </div>
      </div>

      {/* Deleting Account */}
      <div className="space-y-6 mt-12 md:pb-10 ">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t("deleting.title")}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10    ">
          {t("deleting.description")}
        </p>

        <img
          src="https://cms.pinegen.ai/uploads/pg11_below_5_Deleting_Your_Account_What_Happens_f73edc5f5a.png"
          alt="PineGen AI"
          className="w-full h-auto"
         width={800} height={450} />
        {/* What Happens */}
        <div className="space-y-3 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-red-400">
            {t("deleting.whatHappens.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatHappens.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.whatHappens.item2")}</span>
            </li>
            <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-12 mt-2 md:pb-10">
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("deleting.whatHappens.subItem1")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("deleting.whatHappens.subItem2")}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
                <span>{t("deleting.whatHappens.subItem3")}</span>
              </li>
            </ul>
          </ul>
        </div>

        {/* Threads, Credits, History */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-4 md:pb-10">
            {t("deleting.threadsCredits.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.threadsCredits.item1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.threadsCredits.item2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.threadsCredits.item3")}</span>
            </li>
          </ul>
        </div>

        {/* How to Delete */}
        <div className="space-y-3 mt-6 md:pb-10 ">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-4 md:pb-10">
            {t("deleting.howToDelete.title")}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 md:pb-10     ">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.howToDelete.step1")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.howToDelete.step2")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.howToDelete.step3")}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t("deleting.howToDelete.step4")}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SettingsAccountSection;
