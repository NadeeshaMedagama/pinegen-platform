'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

const HowCreditsWorkSection: React.FC = () => {
  const t = useTranslations('Manual.content.howCreditsWork');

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

      {/* What Are Credits */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('whatAre.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('whatAre.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('whatAre.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t.rich('whatAre.item2', { b: (chunks) => <strong>{chunks}</strong> })}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('whatAre.item3')}</span>
          </li>
        </ul>
      </div>

      {/* How Credits Are Charged */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('howCharged.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('howCharged.description')}
        </p>
        <p className="text-base sm:text-lg text-gray-300 mt-4">
          {t.rich('howCharged.important', {
            b: (chunks) => <strong>{chunks}</strong>,
          })}
        </p>
      </div>

      {/* Iterative Refinement */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('iterativeRefinement.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('iterativeRefinement.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('iterativeRefinement.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('iterativeRefinement.item2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('iterativeRefinement.item3')}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 italic mt-4">
          {t('iterativeRefinement.note')}
        </p>
      </div>

      {/* When Credits Finish */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('whenCreditsFinish.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('whenCreditsFinish.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('whenCreditsFinish.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('whenCreditsFinish.item2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('whenCreditsFinish.item3')}</span>
          </li>
        </ul>
      </div>

      {/* Credit Renewal */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('renewal.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('renewal.description')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('renewal.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('renewal.item2')}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 italic mt-4">
          {t('renewal.note')}
        </p>
      </div>
    </div>
  );
};

export default HowCreditsWorkSection;

