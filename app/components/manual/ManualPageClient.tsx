"use client";

import React, { useEffect, useState } from "react";
import { sendGTMEvent } from "@next/third-parties/google";
import { useRouter } from "next/navigation";
import ManualSidebar from "./ManualSidebar";
import ManualContent from "./ManualContent";
import { LocaleProvider } from "../../lib/LocaleProvider";
import { useTranslations } from "next-intl";
import { useLocale } from "../../lib/useLocale";
import StartBuilding from "../landing/startBuilding";
import {
  EXCLUSIVE_PANEL_IDS,
  useExclusivePanelToggle,
} from "../../lib/ExclusivePanelContext";
import {
  MANUAL_ACTIVE_SECTION_STORAGE_KEY,
  getManualCategoryPath,
  getManualCategoryForArticle,
  isManualArticleInCategory,
  type ManualArticleId,
  type ManualCategoryId,
} from "../../lib/manualRouting";
import { useLocalizedRoute } from "../../lib/useLocalizedRoute";

type ManualPageClientProps = {
  initialSection: ManualArticleId;
  activeCategoryId: ManualCategoryId;
};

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
    // Storage may be unavailable in private browsing or blocked contexts.
  }
}

function clearPendingManualSection(): void {
  try {
    sessionStorage.removeItem(MANUAL_ACTIVE_SECTION_STORAGE_KEY);
  } catch {
    // Storage may be unavailable in private browsing or blocked contexts.
  }
}

const ManualPageClient: React.FC<ManualPageClientProps> = ({
  initialSection,
  activeCategoryId: initialCategoryId,
}) => {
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

  const handleSectionChange = (
    sectionId: ManualArticleId,
    categoryId: ManualCategoryId,
  ) => {
    setActiveCategoryId(categoryId);
    setActiveSection(sectionId);
    setPendingManualSection(sectionId);
  };

  return (
    <LocaleProvider>
      <div className="min-h-screen bg-[#191919] text-white" key={locale}>
        <HeaderSection />

        <div className="flex flex-col lg:flex-row">
          <ManualSidebar
            activeSection={activeSection}
            activeCategoryId={activeCategoryId}
            onSectionChange={handleSectionChange}
            isMobileMenuOpen={isMobileMenuOpen}
            onMobileMenuToggle={handleMobileMenuToggle}
          />
          <ManualContent activeSection={activeSection} />
        </div>

        <StartBuilding quoteKey={activeSection} />
      </div>
    </LocaleProvider>
  );
};

const HeaderSection = () => {
  const t = useTranslations("Manual");

  return (
    <>
      <div className="bg-[#191919] w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 py-8 sm:py-12 md:py-16">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white text-center mb-4 mt-20">
            {t("header.title")}
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-white text-center ">
            {t("header.subtitle")}
          </p>
        </div>
      </div>
      <div className="h-[1px] max-w-[1800px] mx-auto bg-[#706C6C]  mb-10"></div>
    </>
  );
};

export default ManualPageClient;
