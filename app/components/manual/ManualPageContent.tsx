"use client";

import React, { useEffect, useState } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import { useRouter } from "next/navigation";
import { LocaleProvider } from "@/app/lib/LocaleProvider";
import { useLocale } from "@/app/lib/useLocale";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import StartBuilding from "@/app/components/landing/startBuilding";
import {
  EXCLUSIVE_PANEL_IDS,
  useExclusivePanelToggle,
} from "@/app/lib/ExclusivePanelContext";
import type { ManualCmsView } from "@/lib/cms/manual-cms-transform";
import {
  MANUAL_ACTIVE_SECTION_STORAGE_KEY,
  getManualCategoryPathForGroupId,
  getManualCategoryForArticle,
  isManualArticleInCategory,
  type ManualArticleId,
  type ManualCategoryId,
} from "@/app/lib/manualRouting";
import ManualCmsSidebar from "./ManualCmsSidebar";
import ManualCmsRenderer from "./ManualCmsRenderer";
import ManualPageClient from "./ManualPageClient";
import ManualImageZoomWrapper from "./ManualImageZoomWrapper";

interface ManualPageContentProps {
  cmsData?: ManualCmsView | null;
  cmsLocale?: string;
  activeCategoryId: ManualCategoryId;
  initialSection: ManualArticleId;
  manualBasePath?: string;
}

function getPendingManualSection(): ManualArticleId | null {
  try {
    return sessionStorage.getItem(
      MANUAL_ACTIVE_SECTION_STORAGE_KEY,
    ) as ManualArticleId | null;
  } catch {
    return null;
  }
}

function setPendingManualSection(sectionId: ManualArticleId): void {
  try {
    sessionStorage.setItem(MANUAL_ACTIVE_SECTION_STORAGE_KEY, sectionId);
  } catch {
    // Storage may be unavailable.
  }
}

function clearPendingManualSection(): void {
  try {
    sessionStorage.removeItem(MANUAL_ACTIVE_SECTION_STORAGE_KEY);
  } catch {
    // Storage may be unavailable.
  }
}

export default function ManualPageContent({
  cmsData,
  activeCategoryId: initialCategoryId,
  initialSection,
  manualBasePath = "/help-center/user-manual",
}: ManualPageContentProps) {
  const useCms = Boolean(cmsData?.navGroups?.length);
  const [activeCategoryId, setActiveCategoryId] =
    useState<ManualCategoryId>(initialCategoryId);
  const [activeSection, setActiveSection] =
    useState<ManualArticleId>(initialSection);
  const [hasMounted, setHasMounted] = useState(false);
  const { isOpen: isMobileMenuOpen, toggle: handleMobileMenuToggle } =
    useExclusivePanelToggle(EXCLUSIVE_PANEL_IDS.MANUAL_MOBILE_SIDEBAR);
  const locale = useLocale();
  const router = useRouter();
  const { getLocalizedRoute } = useLocalizedRoute();

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (!hasMounted) return;

    const pendingSection = getPendingManualSection();
    if (pendingSection) {
      const resolvedCategory = getManualCategoryForArticle(pendingSection);
      if (resolvedCategory) {
        setActiveCategoryId(resolvedCategory.id);
        setActiveSection(pendingSection);
      }
      clearPendingManualSection();
    }
  }, [hasMounted]);

  useEffect(() => {
    try {
      sendGTMEvent({
        event: "page_view_manual",
        page_name: `manual/${activeCategoryId}/${activeSection}`,
      });
    } catch (error) {
      console.debug("GTM event error:", error);
    }
  }, [activeCategoryId, activeSection]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeSection]);

  const handleSectionChange = (
    sectionId: ManualArticleId,
    categoryId: ManualCategoryId | string,
  ) => {
    setActiveCategoryId(categoryId as ManualCategoryId);
    setActiveSection(sectionId);
    setPendingManualSection(sectionId);
  };

  const activePage = useCms ? cmsData?.pagesBySlug[activeSection] : null;

  if (!useCms || !cmsData) {
    return (
      <ManualPageClient
        activeCategoryId={activeCategoryId}
        initialSection={initialSection}
      />
    );
  }

  return (
    <LocaleProvider>
      <main className="min-h-screen bg-[#191919] text-white" key={locale}>
        <div className="bg-[#191919] w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 py-8 sm:py-12 md:py-16">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white text-center mb-4 mt-20">
              {cmsData.h1 ?? "User Manual"}
            </h1>
            {cmsData.headerSubtitle ? (
              <p className="text-base sm:text-lg md:text-xl text-white text-center">
                {cmsData.headerSubtitle}
              </p>
            ) : null}
          </div>
        </div>
        <div className="h-[1px] max-w-[1800px] mx-auto bg-[#706C6C] mb-10" />

        <div className="flex flex-col lg:flex-row">
          <ManualCmsSidebar
            navGroups={cmsData.navGroups}
            activeSection={activeSection}
            activeCategoryId={activeCategoryId}
            onSectionChange={handleSectionChange}
            isMobileMenuOpen={isMobileMenuOpen}
            onMobileMenuToggle={handleMobileMenuToggle}
          />
          <div className="flex-1 bg-[#191919] text-white min-w-0">
            <div className="max-w-7xl mx-5 md:mx-auto p-4 sm:p-6 md:p-8 lg:p-12">
              {activePage ? (
                <ManualImageZoomWrapper>
                  <ManualCmsRenderer blocks={activePage.blocks} />
                </ManualImageZoomWrapper>
              ) : (
                <p className="text-gray-400">Section not found.</p>
              )}
            </div>
          </div>
        </div>

        <StartBuilding quoteKey={activeSection} />
      </main>
    </LocaleProvider>
  );
}
