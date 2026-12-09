'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import ManualSidebarHeader from './ManualSidebarHeader';
import {
  MANUAL_CATEGORIES,
  type ManualArticleId,
  type ManualCategoryId,
} from '../../lib/manualRouting';

interface ManualSidebarProps {
  activeSection: ManualArticleId;
  activeCategoryId: ManualCategoryId;
  onSectionChange: (
    sectionId: ManualArticleId,
    categoryId: ManualCategoryId,
  ) => void;
  isMobileMenuOpen: boolean;
  onMobileMenuToggle: () => void;
}

const SIDEBAR_TITLE_KEYS: Record<ManualCategoryId, string> = {
  gettingStarted: 'sidebar.gettingStarted',
  coreWorkflow: 'sidebar.coreWorkflow',
  creditsBilling: 'sidebar.creditsBilling',
  support: 'sidebar.support',
};

const ARTICLE_TITLE_KEYS: Record<ManualArticleId, string> = {
  welcome: 'sidebar.welcome',
  createAccount: 'sidebar.createAccount',
  emailVerification: 'sidebar.emailVerification',
  loginIssues: 'sidebar.loginIssues',
  goodPrompt: 'sidebar.goodPrompt',
  longPrompts: 'sidebar.longPrompts',
  chatMemory: 'sidebar.chatMemory',
  manageThreads: 'sidebar.manageThreads',
  promptBuilder: 'sidebar.promptBuilder',
  exportSharing: 'sidebar.exportSharing',
  settingsAccount: 'sidebar.settingsAccount',
  howCreditsWork: 'sidebar.howCreditsWork',
  billingFAQ: 'sidebar.billingFAQ',
  support: 'sidebar.supportItem',
  troubleshootingHub: 'sidebar.troubleshootingHub',
};

const ManualSidebar: React.FC<ManualSidebarProps> = ({
  activeSection,
  activeCategoryId,
  onSectionChange,
  isMobileMenuOpen,
  onMobileMenuToggle,
}) => {
  const t = useTranslations('Manual');
  const [expandedSection, setExpandedSection] = useState<ManualCategoryId | null>(
    activeCategoryId,
  );

  useEffect(() => {
    setExpandedSection(activeCategoryId);
  }, [activeCategoryId]);

  const toggleSection = (section: ManualCategoryId) => {
    setExpandedSection((prev) => (prev === section ? null : section));
  };

  return (
    <>
      <button
        type="button"
        onClick={onMobileMenuToggle}
        className="lg:hidden fixed top-[100px] right-4 z-[60] bg-[#191919] text-white p-2 rounded-lg border border-[#333] hover:bg-[#2a2a2a] transition-colors"
        aria-label="Toggle menu"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          {isMobileMenuOpen ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          )}
        </svg>
      </button>

      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[45]"
          onClick={onMobileMenuToggle}
        />
      )}

      <aside
        className={`
          fixed lg:sticky left-0 lg:left-auto top-0 lg:top-24 z-[50]
          w-64 sm:w-72 lg:w-[350px]
          bg-[#191919] border-r-[4px] border-[#333]
          transform transition-transform duration-300 ease-in-out
          overflow-y-auto lg:overflow-visible
          flex-shrink-0
          self-start
          h-[100dvh] max-h-[100dvh] lg:h-auto lg:max-h-none
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        style={{
          WebkitOverflowScrolling: 'touch',
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <div className="p-4 sm:p-6 pt-20 lg:pt-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <nav className="space-y-0">
            {MANUAL_CATEGORIES.map((section) => (
              <div key={section.id} className="mb-0">
                <ManualSidebarHeader
                  title={t(SIDEBAR_TITLE_KEYS[section.id])}
                  isExpanded={expandedSection === section.id}
                  onToggle={() => toggleSection(section.id)}
                />

                {expandedSection === section.id && (
                  <div className="relative ml-2.5 mt-1 space-y-0">
                    <div className="absolute  top-0 bottom-0 w-[2px] bg-[#333333]"></div>

                    {section.articles.map((item) => (
                      <div key={item.id} className="relative pl-6">
                        <button
                          type="button"
                          onClick={() => {
                            onSectionChange(item.id, section.id);
                            if (isMobileMenuOpen) {
                              onMobileMenuToggle();
                            }
                          }}
                          className={`
                            w-full text-left py-2 text-sm sm:text-base
                            transition-colors flex items-center gap-2
                            ${
                              activeSection === item.id
                                ? 'text-[#313CD2]'
                                : 'text-white hover:opacity-80'
                            }
                          `}
                        >
                          <div className="flex-shrink-0 w-2 h-2">
                            {activeSection === item.id && (
                              <div className="w-2 h-2 rounded-full bg-[#313CD2]"></div>
                            )}
                          </div>
                          <span>{t(ARTICLE_TITLE_KEYS[item.id])}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
};

export default ManualSidebar;
