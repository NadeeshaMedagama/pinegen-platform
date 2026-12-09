'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import ManualImageZoomWrapper from "./ManualImageZoomWrapper";
import WelcomeSection from './sections/Pg01WelcomeSection';
import CreateAccountSection from './sections/Pg02CreateAccountSection';
import EmailVerificationSection from './sections/Pg03EmailVerificationSection';
import LoginIssuesSection from './sections/Pg04LoginIssuesSection';
import GoodPromptSection from './sections/Pg05GoodPromptSection';
import LongPromptsSection from './sections/Pg06LongPromptsSection';
import ChatMemorySection from './sections/Pg07ChatMemorySection';
import ManageThreadsSection from './sections/Pg08ManageThreadsSection';
import PromptBuilderSection from './sections/Pg09PromptBuilderSection';
import ExportSharingSection from './sections/Pg10ExportSharingSection';
import SettingsAccountSection from './sections/Pg11SettingsAccountSection';
import HowCreditsWorkSection from './sections/Pg12HowCreditsWorkSection';
import BillingFAQSection from './sections/Pg13BillingFAQSection';
import SupportSection from './sections/Pg14SupportSection';
import TroubleshootingHubSection from './sections/Pg15TroubleshootingHubSection';

interface ManualContentProps {
  activeSection: string;
}

const ManualContent: React.FC<ManualContentProps> = ({ activeSection }) => {
  const t = useTranslations('Manual');

  // Keep topic content start visible when switching sidebar items
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSection]);

  const renderContent = () => {
    switch (activeSection) {
      case 'welcome':
        return <WelcomeSection />;

      case 'createAccount':
        return <CreateAccountSection />;

      case 'emailVerification':
        return <EmailVerificationSection />;

      case 'loginIssues':
        return <LoginIssuesSection />;

      case 'goodPrompt':
        return <GoodPromptSection />;

      case 'longPrompts':
        return <LongPromptsSection />;
      case 'chatMemory':
        return <ChatMemorySection />;
      case 'manageThreads':
        return <ManageThreadsSection />;
      case 'promptBuilder':
        return <PromptBuilderSection />;
      case 'exportSharing':
        return <ExportSharingSection />;
      case 'settingsAccount':
        return <SettingsAccountSection />;
      case 'howCreditsWork':
        return <HowCreditsWorkSection />;
      case 'billingFAQ':
        return <BillingFAQSection />;
      case 'support':
        return <SupportSection />;
      case 'troubleshootingHub':
        return <TroubleshootingHubSection />;
      case 'enterPrompt':
      case 'scriptGeneration':
      case 'debugging':
      case 'saveScripts':
        // Placeholder for other sections - content will be added later
        return (
          <div className="space-y-6">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#767EF6] mb-4">
              {t(`content.${activeSection}.title`)}
            </h2>
            <p className="text-base sm:text-lg text-gray-300">
              {t(`content.${activeSection}.description`)}
            </p>
          </div>
        );

      default:
        return <WelcomeSection />;
    }
  };

  return (
    <div className="flex-1 bg-[#191919] text-white min-w-0">
      <div className="max-w-7xl mx-5 md:mx-auto p-4 sm:p-6 md:p-8 lg:p-12">
        <ManualImageZoomWrapper>
          {renderContent()}
        </ManualImageZoomWrapper>
      </div>
    </div>
  );
};

export default ManualContent;

