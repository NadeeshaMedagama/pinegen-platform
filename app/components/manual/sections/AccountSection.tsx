'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

const AccountSection: React.FC = () => {
  const t = useTranslations('Manual.content.account');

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

      {/* Section 1 */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('section1.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t('section1.description')}
        </p>
      </div>

      {/* Section 2 */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('section2.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300 mb-4 md:pb-10">
          {t('section2.description')}
        </p>
      </div>
    </div>
  );
};

export default AccountSection;

