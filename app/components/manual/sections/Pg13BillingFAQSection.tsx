'use client';

import React from 'react';
import { useTranslations } from 'next-intl';

const BillingFAQSection: React.FC = () => {
  const t = useTranslations('Manual.content.billingFAQ');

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

      {/* 1) Failed Payment */}
      <div className="space-y-6 mt-8 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('failedPayment.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('failedPayment.description')}
        </p>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t('failedPayment.tryFixes')}
        </p>
        <ul className="space-y-3 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <div>
              <span>{t('failedPayment.fix1')}</span>
              <p className="text-sm sm:text-base text-gray-400 italic mt-1 ml-4">
                {t('failedPayment.fix1Note')}
              </p>
            </div>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('failedPayment.fix2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('failedPayment.fix3')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('failedPayment.fix4')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('failedPayment.fix5')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('failedPayment.fix6')}</span>
          </li>
        </ul>
        <p className="text-base sm:text-lg text-gray-300 italic mt-4">
          {t('failedPayment.ifStillFails')}
        </p>
      </div>

      {/* 2) Charged But Not Activated */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('chargedButNotActivated.title')}
        </h2>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t('chargedButNotActivated.checklist')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('chargedButNotActivated.item1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('chargedButNotActivated.item2')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('chargedButNotActivated.item3')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('chargedButNotActivated.item4')}</span>
          </li>
        </ul>
      </div>

      {/* 3) Invoice / Receipt */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('invoiceReceipt.title')}
        </h2>
        <p className="text-base sm:text-lg text-white font-semibold">
          {t('invoiceReceipt.options')}
        </p>
        <ul className="space-y-2 text-base sm:text-lg text-gray-300 ml-6">
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('invoiceReceipt.option1')}</span>
          </li>
          <li className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]"></span>
            <span>{t('invoiceReceipt.option2')}</span>
          </li>
        </ul>
      </div>

      {/* 4) Refund Policy */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('refundPolicy.title')}
        </h2>
        <p className="text-base sm:text-lg text-gray-300">
          {t('refundPolicy.description')}
        </p>
        <p className="text-base sm:text-lg text-gray-300">
          {t('refundPolicy.cancelInfo')}
        </p>
        <p className="text-base sm:text-lg text-gray-300 italic mt-2">
          {t('refundPolicy.cancelNote')}
        </p>
      </div>

      {/* 5) Cancel Renewal */}
      <div className="space-y-6 mt-12 md:pb-10">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10">
          {t('cancelRenewal.title')}
        </h2>
        <ol className="space-y-2 text-base sm:text-lg text-gray-300 ml-6 list-decimal">
          <li>{t('cancelRenewal.step1')}</li>
          <li>{t('cancelRenewal.step2')}</li>
        </ol>
      </div>
    </div>
  );
};

export default BillingFAQSection;

