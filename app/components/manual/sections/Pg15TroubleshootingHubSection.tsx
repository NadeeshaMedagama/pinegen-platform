'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

const TroubleshootingHubSection: React.FC = () => {
  const t = useTranslations('Manual.content.troubleshootingHub');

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

      {/* Before Troubleshooting */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('beforeTroubleshooting.title')}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 list-decimal list-outside pl-6">
          <li className="pl-1">
            <span>{t('beforeTroubleshooting.item1')}</span>
          </li>
          <li className="pl-1">
            <span className="text-white">{t('beforeTroubleshooting.inTradingView.title')}</span>
            <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 mt-2 list-none">
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px] flex-shrink-0"></span>
                <span>{t('beforeTroubleshooting.inTradingView.item1')}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px] flex-shrink-0"></span>
                <span>{t('beforeTroubleshooting.inTradingView.item2')}</span>
              </li>
              <li className="flex gap-2">
                <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px] flex-shrink-0"></span>
                <span>{t('beforeTroubleshooting.inTradingView.item3')}</span>
              </li>
            </ul>
          </li>
        </ol>
      </div>

      {/* 1) Code Compiles but No Signals */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('codeCompilesNoSignals.title')}
        </h2>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('codeCompilesNoSignals.commonCauses.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.commonCauses.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.commonCauses.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.commonCauses.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.commonCauses.item4')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.commonCauses.item5')}</span>
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('codeCompilesNoSignals.fastFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.fastFixes.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.fastFixes.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('codeCompilesNoSignals.fastFixes.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('codeCompilesNoSignals.fastFixes.item4')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('codeCompilesNoSignals.fastFixes.item4Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('codeCompilesNoSignals.fastFixes.item5')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('codeCompilesNoSignals.fastFixes.item5Note')}
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* 2) Results Differ From Expectation */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('resultsDiffer.title')}
        </h2>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('resultsDiffer.commonCauses.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.commonCauses.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.commonCauses.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.commonCauses.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.commonCauses.item4')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.commonCauses.item5')}</span>
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('resultsDiffer.fastFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('resultsDiffer.fastFixes.item1')}</span>
                <span className="text-sm sm:text-base text-gray-400 italic ml-2">
                  {t('resultsDiffer.fastFixes.item1Note')}
                </span>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.fastFixes.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('resultsDiffer.fastFixes.item3')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('resultsDiffer.fastFixes.item3Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.fastFixes.item4')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('resultsDiffer.fastFixes.item5')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('resultsDiffer.fastFixes.item5Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('resultsDiffer.fastFixes.item6')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('resultsDiffer.fastFixes.item7')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('resultsDiffer.fastFixes.item7Note')}
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* 3) Character Limit / Long Prompt Failure */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('characterLimit.title')}
        </h2>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('characterLimit.whatHappening.title')}
          </h3>
          <p className="text-base sm:text-lg text-gray-300">
            {t('characterLimit.whatHappening.description')}
          </p>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('characterLimit.bestFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('characterLimit.bestFixes.item1')}</span>
                <ul className="ml-6 mt-2 space-y-1">
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('characterLimit.bestFixes.item1Sub1')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('characterLimit.bestFixes.item1Sub2')}
                  </li>
                </ul>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('characterLimit.bestFixes.item2')}</span>
                <ul className="ml-6 mt-2 space-y-1">
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('characterLimit.bestFixes.item2Sub1')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('characterLimit.bestFixes.item2Sub2')}
                  </li>
                </ul>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('characterLimit.bestFixes.item3')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('characterLimit.bestFixes.item3Note')}
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* 4) Credits Deducted but Output Not Received */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('creditsDeducted.title')}
        </h2>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('creditsDeducted.commonCauses.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('creditsDeducted.commonCauses.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('creditsDeducted.commonCauses.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('creditsDeducted.commonCauses.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('creditsDeducted.commonCauses.item4')}</span>
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('creditsDeducted.fastFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('creditsDeducted.fastFixes.item1')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('creditsDeducted.fastFixes.item1Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('creditsDeducted.fastFixes.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('creditsDeducted.fastFixes.item3')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('creditsDeducted.fastFixes.item3Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('creditsDeducted.fastFixes.item4')}</span>
                <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                  {t('creditsDeducted.fastFixes.item4Note')}
                </p>
              </div>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('creditsDeducted.fastFixes.item5')}</span>
                <ul className="ml-6 mt-2 space-y-1">
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('creditsDeducted.fastFixes.item5Sub1')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('creditsDeducted.fastFixes.item5Sub2')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('creditsDeducted.fastFixes.item5Sub3')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('creditsDeducted.fastFixes.item5Sub4')}
                  </li>
                </ul>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* 5) Live Preview Not Loading */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('livePreviewNotLoading.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-400 italic">
          {t('livePreviewNotLoading.note')}
        </p>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('livePreviewNotLoading.commonCauses.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.commonCauses.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.commonCauses.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.commonCauses.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.commonCauses.item4')}</span>
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('livePreviewNotLoading.fastFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.fastFixes.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.fastFixes.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.fastFixes.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.fastFixes.item4')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('livePreviewNotLoading.fastFixes.item5')}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* 6) Backtest Not Showing */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('backtestNotShowing.title')}
        </h2>
        <div className="mt-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('backtestNotShowing.commonCauses.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('backtestNotShowing.commonCauses.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('backtestNotShowing.commonCauses.item2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('backtestNotShowing.commonCauses.item3')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('backtestNotShowing.commonCauses.item4')}</span>
            </li>
          </ul>
        </div>
        <div className="mt-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-3">
            {t('backtestNotShowing.fastFixes.title')}
          </h3>
          <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <span>{t('backtestNotShowing.fastFixes.item1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
              <div>
                <span>{t('backtestNotShowing.fastFixes.item2')}</span>
                <ul className="ml-6 mt-2 space-y-1">
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('backtestNotShowing.fastFixes.item2Sub1')}
                  </li>
                  <li className="text-sm sm:text-base text-gray-400">
                    {t('backtestNotShowing.fastFixes.item2Sub2')}
                  </li>
                </ul>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TroubleshootingHubSection;

