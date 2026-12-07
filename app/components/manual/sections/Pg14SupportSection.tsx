'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

const SupportSection: React.FC = () => {
  const t = useTranslations('Manual.content.support');

  return (
    <div className="space-y-8">
      {/* Title */}
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32">
        {t('title')}
      </h2>

      {/* Introduction */}
      <p className="text-base sm:text-lg text-gray-300 md:pb-20">
        {t('intro')}
      </p>

      {/* How to Report a Bug Properly */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('reportBug.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('reportBug.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('reportBug.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('reportBug.item2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('reportBug.item3')}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 mt-4">
          {t('reportBug.includeNote')}
        </p>

        {/* Required Items */}
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('reportBug.required.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.required.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.required.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.required.item3')}</span>
            </li>
          </ul>
        </div>

        {/* Very Helpful Items */}
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('reportBug.veryHelpful.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.veryHelpful.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.veryHelpful.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('reportBug.veryHelpful.item3')}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Getting Help Faster */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('gettingHelp.title')}
        </h2>

        {/* For code that won't compile */}
        <div className="space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t('gettingHelp.compileError.title')}
          </h3>
          <p className="text-base sm:text-lg text-gray-300">
            {t('gettingHelp.compileError.description')}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.compileError.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.compileError.item2')}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t('gettingHelp.compileError.exampleTitle')}
          </p>
          <div className="bg-[#1a1a1a] border-l-4 border-[#767EF6] p-4 rounded">
            <pre className="text-sm sm:text-base text-gray-300 whitespace-pre-wrap font-mono">
              {t('gettingHelp.compileError.example')}
            </pre>
          </div>
        </div>

        {/* For code that compiles but behaves wrong */}
        <div className="space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t('gettingHelp.wrongBehavior.title')}
          </h3>
          <p className="text-base sm:text-lg text-gray-300">
            {t('gettingHelp.wrongBehavior.description')}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.wrongBehavior.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.wrongBehavior.item2')}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t('gettingHelp.wrongBehavior.exampleTitle')}
          </p>
          <div className="bg-[#1a1a1a] border-l-4 border-[#767EF6] p-4 rounded">
            <pre className="text-sm sm:text-base text-gray-300 whitespace-pre-wrap font-mono">
              {t('gettingHelp.wrongBehavior.example')}
            </pre>
          </div>
        </div>

        {/* For account/login/billing issues */}
        <div className="space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6]">
            {t('gettingHelp.accountIssues.title')}
          </h3>
          <p className="text-base sm:text-lg text-gray-300">
            {t('gettingHelp.accountIssues.description')}
          </p>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.accountIssues.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.accountIssues.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('gettingHelp.accountIssues.item3')}</span>
            </li>
          </ul>
          <p className="text-base sm:text-lg text-white font-semibold mt-4">
            {t('gettingHelp.accountIssues.exampleTitle')}
          </p>
          <div className="bg-[#1a1a1a] border-l-4 border-[#767EF6] p-4 rounded">
            <pre className="text-sm sm:text-base text-gray-300 whitespace-pre-wrap font-mono">
              {t('gettingHelp.accountIssues.example')}
            </pre>
          </div>
        </div>
      </div>

      {/* Feature Requests */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('featureRequests.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('featureRequests.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('featureRequests.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('featureRequests.item2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('featureRequests.item3')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('featureRequests.item4')}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-white font-semibold mt-4">
          {t('featureRequests.exampleTitle')}
        </p>
        <div className="bg-[#1a1a1a] border-l-4 border-[#767EF6] p-4 rounded">
          <pre className="text-sm sm:text-base text-gray-300 whitespace-pre-wrap font-mono">
            {t('featureRequests.example')}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default SupportSection;

