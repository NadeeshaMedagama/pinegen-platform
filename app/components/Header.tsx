"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { ROUTES } from "@/lib/routes";
import { getDefaultManualPath } from "@/app/lib/manualRouting";
import { useAuthCheck } from "@/app/lib/authUtils";
import { FiChevronDown, FiChevronUp, FiChevronRight } from "react-icons/fi";
import { RxHamburgerMenu } from "react-icons/rx";
import { IoMdClose } from "react-icons/io";
import { FaDiscord } from "react-icons/fa";
import dynamic from "next/dynamic";
const CountrySwitcher = dynamic(() => import("./CountrySwitcher"), { ssr: false });
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { useLocale } from "@/app/lib/useLocale";
import { buildRegionNavContext } from "@/app/lib/regionNav";
import { RESOURCE_SECTIONS } from "@/app/lib/resourceSections";
import GetStartedButton from "./GetStartedButton";
import {
  EXCLUSIVE_PANEL_IDS,
  useExclusivePanel,
} from "@/app/lib/ExclusivePanelContext";
import { LEARN_IN_DEPTH_SECTIONS } from "@/app/lib/LearnInDepth";
import { FEATURES_SECTIONS } from "@/lib/cms/seed-features-defaults";

const P = EXCLUSIVE_PANEL_IDS;

const Header = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuthCheck();
  const { getLocalizedRoute, activeGeoRegion } = useLocalizedRoute();
  const currentLocale = useLocale();
  const t = useTranslations("Header");
  const getHeaderTranslation = (key: string, fallback: string) => {
    try {
      return (t as any).has?.(key) ? t(key) : fallback;
    } catch {
      return fallback;
    }
  };
  const { activePanelId, openPanel, closePanel } = useExclusivePanel();

  const mobileMenuOpen = activePanelId === P.HEADER_MOBILE_MENU;
  const languageDropdownOpen = activePanelId === P.HEADER_LANGUAGE;
  const featuresDropdownOpen = activePanelId === P.HEADER_FEATURES;
  const resourcesDropdownOpen = activePanelId === P.HEADER_RESOURCES;
  const learnInDepthDropdownOpen = activePanelId === P.HEADER_LEARN_IN_DEPTH;
  const affiliateDropdownOpen = activePanelId === P.HEADER_AFFILIATE;
  const desktopHelpOpen = activePanelId === P.HEADER_HELP;

  const [mobileFeaturesOpen, setMobileFeaturesOpen] = useState(false);
  const [mobileResourcesOpen, setMobileResourcesOpen] = useState(false);
  const [mobileLearnInDepthOpen, setMobileLearnInDepthOpen] = useState(false);
  const [mobileAffiliateOpen, setMobileAffiliateOpen] = useState(false);
  const [mobileHelpExpanded, setMobileHelpExpanded] = useState(false);
  const [currentHash, setCurrentHash] = useState<string>("");
  const [showDiscordLabel, setShowDiscordLabel] = useState(true);

  const helpDropdownRef = useRef<HTMLDivElement>(null);
  const languageDropdownDesktopRef = useRef<HTMLDivElement>(null);
  const languageDropdownMobileRef = useRef<HTMLDivElement>(null);
  const featuresDropdownRef = useRef<HTMLDivElement>(null);
  const resourcesDropdownRef = useRef<HTMLDivElement>(null);
  const learnInDepthDropdownRef = useRef<HTMLDivElement>(null);
  const affiliateDropdownRef = useRef<HTMLDivElement>(null);
  const featuresDropdownHideTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const resourcesDropdownHideTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const learnInDepthDropdownHideTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const affiliateDropdownHideTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const helpDropdownHideTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  // ── Region-aware nav ─────────────────────────────────────────────────────
  const { isArRegion, isGeoEnglish, isUsRegion, isNewGeoRegion, isGlobalNav, currentRegion } = useMemo(
    () => buildRegionNavContext(pathname, activeGeoRegion),
    [pathname, activeGeoRegion]
  );

  /** Regions where the User Manual link is hidden from the navbar. */
  const isManualHiddenRegion = (["fr", "tr", "sa", "ae"] as string[]).includes(currentRegion);

  // Resources routes are "no region prefixes", but we normalize anyway
  const pathnameWithoutLangPrefix = useMemo(() => {
    if (!pathname) return "/";
    return pathname.replace(/^\/(us|uk|au|sg|ar|tr|ca|sa|ae|za|ph|th|pl|nl|fr)(\/|$)/, "/");
  }, [pathname]);

  const selectedResourceSectionId = useMemo(() => {
    if (!pathnameWithoutLangPrefix) return null;
    return pathnameWithoutLangPrefix.startsWith("/resources/")
      ? pathnameWithoutLangPrefix.slice("/resources/".length).split("/")[0]
      : null;
  }, [pathnameWithoutLangPrefix]);

  const selectedLearnInDepthSectionId = useMemo(() => {
    if (!pathnameWithoutLangPrefix) return null;
    return pathnameWithoutLangPrefix.startsWith(`${ROUTES.LEARN_IN_DEPTH}/`)
      ? pathnameWithoutLangPrefix.slice(`${ROUTES.LEARN_IN_DEPTH}/`.length).split("/")[0]
      : null;
  }, [pathnameWithoutLangPrefix]);

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileMenuOpen) {
        closePanel(P.HEADER_MOBILE_MENU);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mobileMenuOpen, closePanel]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      setMobileFeaturesOpen(false);
      setMobileResourcesOpen(false);
      setMobileLearnInDepthOpen(false);
      setMobileAffiliateOpen(false);
      setMobileHelpExpanded(false);
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const labelTimer = setTimeout(() => {
      setShowDiscordLabel(false);
    }, 5000);

    return () => clearTimeout(labelTimer);
  }, []);



  useEffect(() => {
    return () => {
      if (featuresDropdownHideTimeoutRef.current) {
        clearTimeout(featuresDropdownHideTimeoutRef.current);
      }
      if (resourcesDropdownHideTimeoutRef.current) {
        clearTimeout(resourcesDropdownHideTimeoutRef.current);
      }
      if (learnInDepthDropdownHideTimeoutRef.current) {
        clearTimeout(learnInDepthDropdownHideTimeoutRef.current);
      }
      if (affiliateDropdownHideTimeoutRef.current) {
        clearTimeout(affiliateDropdownHideTimeoutRef.current);
      }
      if (helpDropdownHideTimeoutRef.current) {
        clearTimeout(helpDropdownHideTimeoutRef.current);
      }
    };
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      document.body.setAttribute("data-mobile-menu-open", "true");
    } else {
      document.body.style.overflow = "unset";
      document.body.removeAttribute("data-mobile-menu-open");
    }
    return () => {
      document.body.style.overflow = "unset";
      document.body.removeAttribute("data-mobile-menu-open");
    };
  }, [mobileMenuOpen]);

  // Track hash changes for FAQ detection
  useEffect(() => {
    const updateHash = () => {
      if (typeof window !== "undefined") {
        // Sanitize hash to alphanumeric/dashes and safe URL params only to proactively prevent XSS injection vectors
        const rawHash = window.location.hash;
        const sanitizedHash = rawHash.replace(/[^a-zA-Z0-9#\-_=&?/.%+@]/g, "");
        setCurrentHash(sanitizedHash);
      }
    };

    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;

      if (
        helpDropdownRef.current &&
        !helpDropdownRef.current.contains(target)
      ) {
        closePanel(P.HEADER_HELP);
      }

      // Check if click is outside desktop language dropdown
      if (
        languageDropdownDesktopRef.current &&
        languageDropdownOpen &&
        !languageDropdownDesktopRef.current.contains(target) &&
        !target.closest("#language-selector-button-desktop")
      ) {
        closePanel(P.HEADER_LANGUAGE);
      }

      // Check if click is outside mobile language dropdown
      if (
        languageDropdownMobileRef.current &&
        languageDropdownOpen &&
        !languageDropdownMobileRef.current.contains(target) &&
        !target.closest("#language-selector-button-mobile")
      ) {
        closePanel(P.HEADER_LANGUAGE);
      }

      if (
        featuresDropdownRef.current &&
        featuresDropdownOpen &&
        !featuresDropdownRef.current.contains(target)
      ) {
        closePanel(P.HEADER_FEATURES);
      }

      if (
        resourcesDropdownRef.current &&
        resourcesDropdownOpen &&
        !resourcesDropdownRef.current.contains(target)
      ) {
        closePanel(P.HEADER_RESOURCES);
      }

      if (
        learnInDepthDropdownRef.current &&
        learnInDepthDropdownOpen &&
        !learnInDepthDropdownRef.current.contains(target)
      ) {
        closePanel(P.HEADER_LEARN_IN_DEPTH);
      }

      if (
        affiliateDropdownRef.current &&
        affiliateDropdownOpen &&
        !affiliateDropdownRef.current.contains(target)
      ) {
        closePanel(P.HEADER_AFFILIATE);
      }
    };

    // Use click event instead of mousedown to allow button onClick to fire first
    // Using bubble phase so button onClick fires before this handler
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [
    languageDropdownOpen,
    desktopHelpOpen,
    featuresDropdownOpen,
    resourcesDropdownOpen,
    learnInDepthDropdownOpen,
    affiliateDropdownOpen,
    closePanel,
  ]);

  const toggleMobileMenu = () => {
    if (mobileMenuOpen) closePanel(P.HEADER_MOBILE_MENU);
    else openPanel(P.HEADER_MOBILE_MENU);
  };

  const toggleDesktopHelp = () => {
    if (desktopHelpOpen) closePanel(P.HEADER_HELP);
    else openPanel(P.HEADER_HELP);
  };

  const toggleMobileFeatures = () => {
    setMobileFeaturesOpen((prev) => !prev);
  };

  const toggleMobileResources = () => {
    setMobileResourcesOpen((prev) => !prev);
  };

  const toggleMobileLearnInDepth = () => {
    setMobileLearnInDepthOpen((prev) => !prev);
  };

  const toggleMobileAffiliate = () => {
    setMobileAffiliateOpen((prev) => !prev);
  };

  const toggleLanguageDropdown = () => {
    if (languageDropdownOpen) closePanel(P.HEADER_LANGUAGE);
    else openPanel(P.HEADER_LANGUAGE);
  };

  const showFeaturesDropdown = () => {
    if (featuresDropdownHideTimeoutRef.current) {
      clearTimeout(featuresDropdownHideTimeoutRef.current);
      featuresDropdownHideTimeoutRef.current = null;
    }
    openPanel(P.HEADER_FEATURES);
  };

  const hideFeaturesDropdown = () => {
    featuresDropdownHideTimeoutRef.current = setTimeout(() => {
      closePanel(P.HEADER_FEATURES);
      featuresDropdownHideTimeoutRef.current = null;
    }, 150);
  };

  const showResourcesDropdown = () => {
    if (resourcesDropdownHideTimeoutRef.current) {
      clearTimeout(resourcesDropdownHideTimeoutRef.current);
      resourcesDropdownHideTimeoutRef.current = null;
    }
    openPanel(P.HEADER_RESOURCES);
  };

  const hideResourcesDropdown = () => {
    resourcesDropdownHideTimeoutRef.current = setTimeout(() => {
      closePanel(P.HEADER_RESOURCES);
      resourcesDropdownHideTimeoutRef.current = null;
    }, 150);
  };

  const showLearnInDepthDropdown = () => {
    if (learnInDepthDropdownHideTimeoutRef.current) {
      clearTimeout(learnInDepthDropdownHideTimeoutRef.current);
      learnInDepthDropdownHideTimeoutRef.current = null;
    }
    openPanel(P.HEADER_LEARN_IN_DEPTH);
  };

  const hideLearnInDepthDropdown = () => {
    learnInDepthDropdownHideTimeoutRef.current = setTimeout(() => {
      closePanel(P.HEADER_LEARN_IN_DEPTH);
      learnInDepthDropdownHideTimeoutRef.current = null;
    }, 150);
  };

  const showAffiliateDropdown = () => {
    if (affiliateDropdownHideTimeoutRef.current) {
      clearTimeout(affiliateDropdownHideTimeoutRef.current);
      affiliateDropdownHideTimeoutRef.current = null;
    }
    openPanel(P.HEADER_AFFILIATE);
  };

  const hideAffiliateDropdown = () => {
    affiliateDropdownHideTimeoutRef.current = setTimeout(() => {
      closePanel(P.HEADER_AFFILIATE);
      affiliateDropdownHideTimeoutRef.current = null;
    }, 150);
  };

  const showDesktopHelpDropdown = () => {
    if (helpDropdownHideTimeoutRef.current) {
      clearTimeout(helpDropdownHideTimeoutRef.current);
      helpDropdownHideTimeoutRef.current = null;
    }
    openPanel(P.HEADER_HELP);
  };

  const hideDesktopHelpDropdown = () => {
    helpDropdownHideTimeoutRef.current = setTimeout(() => {
      closePanel(P.HEADER_HELP);
      helpDropdownHideTimeoutRef.current = null;
    }, 150);
  };

  const toggleLearnInDepthDropdown = () => {
    if (learnInDepthDropdownOpen) closePanel(P.HEADER_LEARN_IN_DEPTH);
    else openPanel(P.HEADER_LEARN_IN_DEPTH);
  };

  // Check if a route is active
  const normalizedPath = useMemo(() => {
    return pathnameWithoutLangPrefix === "/" ? "" : pathnameWithoutLangPrefix.replace(/^\/+|\/+$/g, "");
  }, [pathnameWithoutLangPrefix]);

  const isActiveRoute = useCallback(
    (route: string) => {
      if (!pathname) return false;

      // Normalize route (remove leading/trailing slashes)
      const normalizedRoute = route.replace(/^\/+|\/+$/g, "");

      // Handle resources (formerly blog) routes - no language prefixes
      if (normalizedRoute === "resources" || normalizedRoute === "blog") {
        return (
          pathname === "/resources" ||
          pathname.startsWith("/resources/") ||
          pathname === "/blog" ||
          pathname.startsWith("/blog/")
        );
      }

      // Handle manual routes
      if (
        normalizedRoute === "manual" ||
        normalizedRoute === "user-manual" ||
        normalizedRoute === "help-center/user-manual"
      ) {
        return (
          pathname === "/help-center/user-manual" ||
          pathname.startsWith("/help-center/user-manual/") ||
          pathname === "/user-manual" ||
          pathname.startsWith("/user-manual/") ||
          /^\/(us|uk|au|sg|ar|tr|ca|sa|ae|za|ph|th|pl|nl|fr|de|hi|it|zh)\/user-manual(\/|$)/.test(pathname)
        );
      }

      // Check if the route matches (exact or starts with for nested routes)
      if (normalizedPath === "") {
        return normalizedRoute === "";
      }

      // Handle help-center regional routes
      // Regional URLs strip the /help-center/ prefix, so /sg/frequently-asked-questions becomes "frequently-asked-questions"
      if (normalizedRoute.startsWith("help-center/")) {
        const withoutPrefix = normalizedRoute.replace("help-center/", "");
        if (
          normalizedPath === withoutPrefix ||
          normalizedPath.startsWith(`${withoutPrefix}/`)
        ) {
          return true;
        }
      }

      return (
        normalizedPath === normalizedRoute ||
        normalizedPath.startsWith(`${normalizedRoute}/`)
      );
    },
    [pathname, normalizedPath]
  );

  const {
    mobileHelpSupportActive,
    mobileHelpContactActive,
    mobileHelpManualActive,
    mobileHelpFaqActive,
    mobileHelpChildActive,
  } = useMemo(() => {
    const support = isActiveRoute(ROUTES.SUPPORT) && currentHash !== "#faq";
    const contact = isActiveRoute(ROUTES.CONTACT) && currentHash !== "#faq";
    const manual = isActiveRoute(ROUTES.MANUAL);
    const faq =
      isActiveRoute(ROUTES.FAQ) ||
      (isActiveRoute(ROUTES.CONTACT) && currentHash === "#faq");

    return {
      mobileHelpSupportActive: support,
      mobileHelpContactActive: contact,
      mobileHelpManualActive: manual,
      mobileHelpFaqActive: faq,
      mobileHelpChildActive: support || contact || manual || faq,
    };
  }, [isActiveRoute, currentHash]);

  const isReferralActive = isActiveRoute("/earn-credit");
  const isPartnershipActive = isActiveRoute("/partner-program");
  const isAffiliateProgramActive = isReferralActive || isPartnershipActive;

  return (
    <>
      <style jsx>{`
        @keyframes discord-spark-sweep {
          0% {
            transform: translate(-170%, -170%) rotate(-25deg);
            opacity: 0;
          }
          12% {
            opacity: 0.95;
          }
          80% {
            opacity: 0.95;
          }
          100% {
            transform: translate(170%, 170%) rotate(-25deg);
            opacity: 0;
          }
        }

        @keyframes discord-label-glow {
          0% {
            box-shadow: 0 0 0 rgba(88, 101, 242, 0);
          }
          50% {
            box-shadow: 0 0 16px rgba(88, 101, 242, 0.5);
          }
          100% {
            box-shadow: 0 0 0 rgba(88, 101, 242, 0);
          }
        }
      `}</style>
      {/* Fixed Header - Full Width */}
      <header className="fixed top-0 left-0 right-0 w-full z-[100001] lg:z-[99999] bg-[#191919] h-[84px] flex items-center">
        <div className="w-full h-16 flex items-center justify-between px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
          {/* Logo - full logo with name (Secondary-Logo-White) */}
          <Link
            href={getLocalizedRoute(ROUTES.HOME)}
            className="flex items-center flex-shrink-0"
            aria-label="PineGen AI - Home"
          >
            <Image
              src="/logo-header.webp"
              alt="PineGen AI"
              width={180}
              height={48}
              className="h-auto w-auto max-w-[180px] sm:max-w-[200px] md:max-w-[220px] lg:max-w-[240px] object-contain object-left"
              priority
              sizes="(max-width: 640px) 140px, (max-width: 768px) 180px, (max-width: 1024px) 200px, 240px"
            />
          </Link>

          {/* Desktop Navigation - Hidden on mobile */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 2xl:gap-8 flex-grow justify-center">
            {/* ── Global nav (unchanged) ──────────────────────────────────── */}
            {isGlobalNav && (
              <>
                <Link
                  href={getLocalizedRoute(ROUTES.PRICING)}
                  className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.PRICING) ? "pb-1" : ""}`}
                >
                  {t("pricing")}
                  {isActiveRoute(ROUTES.PRICING) && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                {/* Features: click navigates to /features; hover/focus shows section dropdown */}
                <div
                  ref={featuresDropdownRef}
                  className="relative"
                  onMouseEnter={showFeaturesDropdown}
                  onMouseLeave={hideFeaturesDropdown}
                  onFocus={(e) => {
                    if (e.target !== e.currentTarget) return;
                    showFeaturesDropdown();
                  }}
                  onBlur={(e) => {
                    if (
                      !featuresDropdownRef.current?.contains(
                        e.relatedTarget as Node,
                      )
                    ) {
                      hideFeaturesDropdown();
                    }
                  }}
                >
                  <Link
                    href={ROUTES.FEATURES}
                    aria-haspopup="true"
                    aria-expanded={featuresDropdownOpen}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.FEATURES) ? "pb-1" : ""
                      }`}
                  >
                    {t("features")}
                    {isActiveRoute(ROUTES.FEATURES) && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]"></span>
                    )}
                  </Link>
                  {featuresDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute top-full left-0 mt-2 w-max  min-w-[280px] bg-[#2D2C2C] border border-white/10 rounded-lg z-50 overflow-hidden"
                    >
                      <div className="flex flex-col divide-y divide-white/10">
                        {FEATURES_SECTIONS.map((section) => (
                          <Link
                            key={section.id}
                            role="menuitem"
                            href={`${ROUTES.FEATURES}#${section.id}`}
                            className="block px-4 py-3 text-left transition-colors duration-200 hover:bg-white/5"
                            onClick={() => closePanel(P.HEADER_FEATURES)}
                          >
                            <span className="font-semibold text-sm text-[#FFFFFF] block">
                              {section.title}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ── Geo-English nav (us / uk / au / sg) ─────────────────────── */}
            {isGeoEnglish && (
              <>
                <Link
                  href={getLocalizedRoute(ROUTES.PRICING)}
                  className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.PRICING) ? "pb-1" : ""}`}
                >
                  {t("pricing")}
                  {isActiveRoute(ROUTES.PRICING) && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                {isUsRegion && (
                  <Link
                    href={getLocalizedRoute(ROUTES.MANUAL)}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.MANUAL) ? "pb-1" : ""}`}
                  >
                    {t("manual")}
                    {isActiveRoute(ROUTES.MANUAL) && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                    )}
                  </Link>
                )}
                <Link
                  href={getLocalizedRoute(ROUTES.FAQ)}
                  className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${mobileHelpFaqActive ? "pb-1" : ""}`}
                >
                  {t("faq")}
                  {mobileHelpFaqActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                <Link
                  href={getLocalizedRoute(ROUTES.CONTACT)}
                  className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${mobileHelpContactActive ? "pb-1" : ""}`}
                >
                  {t("contactUs")}
                  {mobileHelpContactActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
              </>
            )}

            {/* ── New Regional nav (tr, ca, sa, ae, za, ph, th, pl, nl, fr) ─ */}
            {isNewGeoRegion && (
              <>
                <Link
                  href={getLocalizedRoute(ROUTES.FEATURES)}
                  className={`text-white text-[15px] xl:text-[17px] 2xl:text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.FEATURES) ? "pb-1" : ""}`}
                >
                  {t("features")}
                  {isActiveRoute(ROUTES.FEATURES) && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                <Link
                  href={getLocalizedRoute(ROUTES.PRICING)}
                  className={`text-white text-[16px] xl:text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.PRICING) ? "pb-1" : ""}`}
                >
                  {t("pricing")}
                  {isActiveRoute(ROUTES.PRICING) && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                {!isManualHiddenRegion && (
                  <Link
                    href={getLocalizedRoute(ROUTES.MANUAL)}
                    className={`text-white text-[16px] xl:text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${mobileHelpManualActive ? "pb-1" : ""}`}
                  >
                    {t("manual")}
                    {mobileHelpManualActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                    )}
                  </Link>
                )}
                <Link
                  href={getLocalizedRoute(ROUTES.FAQ)}
                  className={`text-white text-[15px] xl:text-[17px] 2xl:text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${mobileHelpFaqActive ? "pb-1" : ""}`}
                >
                  {t("faq")}
                  {mobileHelpFaqActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
                <Link
                  href={getLocalizedRoute(ROUTES.CONTACT)}
                  className={`text-white text-[15px] xl:text-[17px] 2xl:text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${mobileHelpContactActive ? "pb-1" : ""}`}
                >
                  {t("contactUs")}
                  {mobileHelpContactActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]" />
                  )}
                </Link>
              </>
            )}

            {/* ── AR (GCC) nav - landing page only, no links ───────────────── */}
            {/* isArRegion: intentionally empty */}

            {/* ── Shared global-only sections (Resources, Learn in Depth, Referrals, Help) ── */}
            {isGlobalNav && (
              <React.Fragment>
                {/* Resources: click navigates to /resources; hover/focus shows section dropdown */}
                <div
                  ref={resourcesDropdownRef}
                  className="relative"
                  onMouseEnter={showResourcesDropdown}
                  onMouseLeave={hideResourcesDropdown}
                  onFocus={(e) => {
                    if (e.target !== e.currentTarget) return;
                    showResourcesDropdown();
                  }}
                  onBlur={(e) => {
                    if (
                      !resourcesDropdownRef.current?.contains(
                        e.relatedTarget as Node,
                      )
                    ) {
                      hideResourcesDropdown();
                    }
                  }}
                >
                  <Link
                    href={ROUTES.RESOURCES}
                    aria-haspopup="true"
                    aria-expanded={resourcesDropdownOpen}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute(ROUTES.RESOURCES) ? "pb-1" : ""
                      }`}
                  >
                    {t("resources")}
                    {isActiveRoute(ROUTES.RESOURCES) && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#3541ED]"></span>
                    )}
                  </Link>
                  {resourcesDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute top-full left-0 mt-2 min-w-[320px] w-[620px] max-w-[calc(100vw-2rem)] bg-[#2D2C2C] border border-white/10 rounded-lg z-50 overflow-hidden"
                    >
                      <div className="grid grid-cols-2 divide-x divide-y divide-white/10">
                        {RESOURCE_SECTIONS.map((section) => {
                          const isSelected =
                            selectedResourceSectionId === section.id;
                          return (
                            <Link
                              key={section.id}
                              role="menuitem"
                              href={`${ROUTES.RESOURCES}/${section.id}`}
                              className="block p-5 text-left transition-colors duration-200 hover:bg-white/5"
                              onClick={() => closePanel(P.HEADER_RESOURCES)}
                            >
                              <span
                                className={`font-semibold text-base block mb-1 ${isSelected
                                  ? "text-[#767EF6]"
                                  : "text-[#FFFFFF]"
                                  }`}
                              >
                                {section.title}
                              </span>
                              <span className="text-sm text-white leading-snug">
                                {section.description}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Learn in Depth: hover shows section dropdown */}
                <div
                  ref={learnInDepthDropdownRef}
                  className="relative"
                  onMouseEnter={showLearnInDepthDropdown}
                  onMouseLeave={hideLearnInDepthDropdown}
                  onFocus={(e) => {
                    if (e.target !== e.currentTarget) return;
                    showLearnInDepthDropdown();
                  }}
                  onBlur={(e) => {
                    if (
                      !learnInDepthDropdownRef.current?.contains(
                        e.relatedTarget as Node,
                      )
                    ) {
                      hideLearnInDepthDropdown();
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={showLearnInDepthDropdown}
                    aria-haspopup="true"
                    aria-expanded={learnInDepthDropdownOpen}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 flex items-center whitespace-nowrap relative -mx-4 px-4 py-2 rounded-lg ${learnInDepthDropdownOpen ? "bg-[#2D2C2C]" : ""
                      } ${isActiveRoute(ROUTES.LEARN_IN_DEPTH) ? "pb-1" : ""}`}
                  >
                    <span>{t("learnInDepth")}</span>
                    {isActiveRoute(ROUTES.LEARN_IN_DEPTH) && (
                      <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-[#3541ED]" />
                    )}
                  </button>

                  {learnInDepthDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute top-full -left-4 mt-2 min-w-[320px] w-[640px] max-w-[calc(100vw-2rem)] bg-[#2D2C2C] border border-white/10 rounded-lg z-50 overflow-hidden"
                    >
                      <div className="grid grid-cols-2 divide-x divide-y divide-white/10">
                        {LEARN_IN_DEPTH_SECTIONS.map((section) => {
                          const isSelected =
                            section.id === selectedLearnInDepthSectionId;
                          const disabled = !section.contentReady;
                          const titleClass = `font-semibold text-base ${disabled
                            ? "text-white/50"
                            : isSelected
                              ? "text-[#767EF6]"
                              : "text-[#FFFFFF]"
                            }`;
                          const descClass = disabled
                            ? "text-sm text-white/40 leading-snug"
                            : "text-sm text-white leading-snug";
                          const cardClass = disabled
                            ? "block p-5 text-left select-none opacity-60"
                            : "block p-5 text-left transition-colors duration-200 hover:bg-white/5";
                          if (!disabled) {
                            return (
                              <Link
                                key={section.id}
                                role="menuitem"
                                href={getLocalizedRoute(
                                  `${ROUTES.LEARN_IN_DEPTH}/${section.id}`,
                                )}
                                className={cardClass}
                                onClick={() =>
                                  closePanel(P.HEADER_LEARN_IN_DEPTH)
                                }
                              >
                                <>
                                  <span className={`${titleClass} block mb-1`}>
                                    {section.title}
                                  </span>
                                  <span className={descClass}>
                                    {section.description}
                                  </span>
                                </>
                              </Link>
                            );
                          }
                          return (
                            <div
                              key={section.id}
                              role="presentation"
                              aria-disabled="true"
                              className={cardClass}
                            >
                              <div className="flex justify-between items-start mb-1 gap-3">
                                <span className={titleClass}>
                                  {section.title}
                                </span>
                                <span className="text-[10px] text-white/50 bg-white/10 rounded-full px-2.5 py-1 whitespace-nowrap leading-none border border-white/10 shrink-0 mt-0.5">
                                  Coming Soon
                                </span>
                              </div>
                              <span className={descClass}>
                                {section.description}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Referrals Link */}
                <div

                  className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 whitespace-nowrap relative block ${isActiveRoute("/referrals") ? "pb-1" : ""
                    }`}
                >
                  <button
                    type="button"
                    onClick={showAffiliateDropdown}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 flex items-center gap-2 whitespace-nowrap -mx-4 px-4 py-2 rounded relative ${affiliateDropdownOpen ? "bg-[#2D2C2C]" : ""
                      } ${isAffiliateProgramActive ? "pb-1" : ""}`}
                  >
                    <span>{getHeaderTranslation("affiliateProgram", "Affiliate Program")}</span>
                    {isAffiliateProgramActive && (
                      <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-[#3541ED]" />
                    )}
                  </button>

                  {/* Affiliate Program Dropdown Menu */}
                  {affiliateDropdownOpen && (
                    <div
                      role="menu"
                      className="absolute top-full -left-4 mt-2 w-56 bg-[#2D2C2C] border border-white/10 rounded-lg overflow-hidden z-50"
                    >
                      <Link
                        role="menuitem"
                        href={getLocalizedRoute(ROUTES.REFERRALS_PUBLIC)}
                        className="block px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200"
                        onClick={() => closePanel(P.HEADER_AFFILIATE)}
                      >
                        <span>{getHeaderTranslation("referrals", "Earn Credit")}</span>
                      </Link>
                      <Link
                        role="menuitem"
                        href={getLocalizedRoute(ROUTES.AFFILIATES)}
                        className="block px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200 border-t border-white/10"
                        onClick={() => closePanel(P.HEADER_AFFILIATE)}
                      >
                        <span>{getHeaderTranslation("partnership", "Partnership Program")}</span>
                      </Link>
                    </div>
                  )}
                </div>

                {/* Help Dropdown: hover shows menu */}
                <div
                  ref={helpDropdownRef}
                  className="relative"
                  onMouseEnter={showDesktopHelpDropdown}
                  onMouseLeave={hideDesktopHelpDropdown}
                  onFocus={(e) => {
                    if (e.target !== e.currentTarget) return;
                    showDesktopHelpDropdown();
                  }}
                  onBlur={(e) => {
                    if (
                      !helpDropdownRef.current?.contains(
                        e.relatedTarget as Node,
                      )
                    ) {
                      hideDesktopHelpDropdown();
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={showDesktopHelpDropdown}
                    aria-haspopup="true"
                    aria-expanded={desktopHelpOpen}
                    className={`text-white text-[18px] font-semibold hover:text-white/80 transition-colors duration-200 flex items-center gap-2 whitespace-nowrap -mx-4 px-4 py-2 rounded relative ${desktopHelpOpen ? "bg-[#2D2C2C]" : ""
                      } ${pathnameWithoutLangPrefix.startsWith("/help-center") ? "pb-1" : ""}`}
                  >
                    <span>{t("help")}</span>
                    {pathnameWithoutLangPrefix.startsWith("/help-center") && (
                      <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-[#3541ED]" />
                    )}
                  </button>

                  {/* Help Dropdown Menu */}
                  {desktopHelpOpen && (
                    <div className="absolute top-full -left-4 mt-2 w-48 bg-[#2D2C2C] border border-white/10 rounded-lg overflow-hidden z-50">
                      <Link
                        href={getLocalizedRoute(ROUTES.SUPPORT)}
                        className="flex items-center justify-between px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200"
                        onClick={() => closePanel(P.HEADER_HELP)}
                      >
                        <span>{t("support")}</span>
                        {mobileHelpSupportActive && (
                          <div className="w-2 h-2 bg-[#3541ED] rounded-full flex-shrink-0" />
                        )}
                      </Link>
                      <Link
                        href={getLocalizedRoute(ROUTES.CONTACT)}
                        className="flex items-center justify-between px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200 border-t border-white/10"
                        onClick={() => closePanel(P.HEADER_HELP)}
                      >
                        <span>{t("contactUs")}</span>
                        {mobileHelpContactActive && (
                          <div className="w-2 h-2 bg-[#3541ED] rounded-full flex-shrink-0" />
                        )}
                      </Link>
                      <Link
                        href={getLocalizedRoute(ROUTES.MANUAL)}
                        className="flex items-center justify-between px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200 border-t border-white/10"
                        onClick={() => closePanel(P.HEADER_HELP)}
                      >
                        <span>{t("manual")}</span>
                        {mobileHelpManualActive && (
                          <div className="w-2 h-2 bg-[#3541ED] rounded-full flex-shrink-0" />
                        )}
                      </Link>
                      <Link
                        href={getLocalizedRoute(ROUTES.FAQ)}
                        className="flex items-center justify-between px-4 py-3 text-white text-[18px] font-normal hover:bg-white/5 transition-colors duration-200 border-t border-white/10"
                        onClick={() => closePanel(P.HEADER_HELP)}
                      >
                        <span>{t("faq")}</span>
                        {mobileHelpFaqActive && (
                          <div className="w-2 h-2 bg-[#3541ED] rounded-full flex-shrink-0" />
                        )}
                      </Link>
                    </div>
                  )}
                </div>
              </React.Fragment>
            )}
          </nav>

          {/* Desktop Right Side Actions - Hidden on mobile */}
          <div className="hidden lg:flex items-center gap-4 flex-shrink-0">
            <div className="relative group">
              <a
                href="https://discord.gg/dH9ETzQrbJ"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join our Discord community"
                className="relative overflow-hidden text-white transition-all duration-200 rounded-lg p-2 flex items-center justify-center hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
              >
                <span
                  className="pointer-events-none absolute -inset-[65%] opacity-0"
                  style={{
                    background:
                      "linear-gradient(120deg, rgba(255,255,255,0) 36%, rgba(255,255,255,0.95) 49%, rgba(88,101,242,0.7) 58%, rgba(255,255,255,0) 72%)",
                    filter: "blur(0.6px)",
                    animation: "discord-spark-sweep 1500ms ease-in-out 2 forwards",
                  }}
                />
                <FaDiscord className="w-7 h-7 text-[#5865F2]" />
              </a>
              <div
                className={`absolute left-1/2 -translate-x-1/2 top-[calc(100%+12px)] transition-all duration-200 pointer-events-none ${showDiscordLabel
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0"
                  }`}
              >
                <div
                  className="relative whitespace-nowrap rounded-2xl bg-[#2D2C2C] text-white text-[14px] font-semibold px-5 py-2 border border-white/10 shadow-lg"
                  style={
                    showDiscordLabel
                      ? {
                        animation:
                          "discord-label-glow 1.3s ease-in-out infinite",
                      }
                      : undefined
                  }
                >
                  Join our Discord community
                  <span className="absolute left-1/2 bottom-full -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-b-[8px] border-l-transparent border-r-transparent border-b-[#2D2C2C]" />
                </div>
              </div>
            </div>

            {/* Country / Region Selector */}
            <CountrySwitcher isMobile={false} />

            {/* Get Start Button */}
            <GetStartedButton variant="desktop" />
          </div>

          {/* Mobile Right Side Actions - Visible only below 1024px */}
          <div className="lg:hidden flex items-center gap-2 flex-shrink-0">
            <div className="relative group">
              <a
                href="https://discord.gg/dH9ETzQrbJ"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Join our Discord community"
                className="relative overflow-hidden text-white transition-all duration-200 rounded-md p-1.5 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2]"
              >
                <span
                  className="pointer-events-none absolute -inset-[65%] opacity-0"
                  style={{
                    background:
                      "linear-gradient(120deg, rgba(255,255,255,0) 36%, rgba(255,255,255,0.95) 49%, rgba(88,101,242,0.7) 58%, rgba(255,255,255,0) 72%)",
                    filter: "blur(0.6px)",
                    animation: "discord-spark-sweep 1500ms ease-in-out 2 forwards",
                  }}
                />
                <FaDiscord className="w-5 h-5 text-[#5865F2]" />
              </a>
              <div
                className={`absolute right-0 top-[calc(100%+10px)] transition-all duration-200 pointer-events-none ${showDiscordLabel
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0"
                  }`}
              >
                <div
                  className="relative whitespace-nowrap rounded-2xl bg-[#2D2C2C] text-white text-[12px] font-semibold px-4 py-2 border border-white/10 shadow-lg"
                  style={
                    showDiscordLabel
                      ? {
                        animation:
                          "discord-label-glow 1.3s ease-in-out infinite",
                      }
                      : undefined
                  }
                >
                  Join our Discord community
                  <span className="absolute right-3 bottom-full w-0 h-0 border-l-[7px] border-r-[7px] border-b-[7px] border-l-transparent border-r-transparent border-b-[#2D2C2C]" />
                </div>
              </div>
            </div>

            {/* Country / Region Selector (Mobile) */}
            <CountrySwitcher isMobile={true} />

            {/* Mobile Menu Button - hidden for AR (no nav links on GCC) */}
            {!isArRegion && (
              <button
                onClick={toggleMobileMenu}
                className="p-2 text-white hover:text-white/80 transition-colors duration-200 flex-shrink-0"
                aria-label="Toggle mobile menu"
              >
                <RxHamburgerMenu className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay - Only visible below 1024px */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[100002]">
          {/* Backdrop - Full screen on mobile, left side on tablet */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm sm:left-0 sm:right-auto sm:w-1/2"
            onClick={toggleMobileMenu}
          />

          {/* Menu Content - Full screen on mobile, right side on tablet */}
          <div
            className="relative bg-[#191919] w-full h-full sm:w-1/2 sm:ml-auto overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[#2F2F2F] scrollbar-track-transparent"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {/* Header with Logo and Close Button */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-[#D2D1D1]/20">
              <span className="text-[#D2D1D1] text-lg font-semibold">
                PineGen AI
              </span>
              <button
                onClick={toggleMobileMenu}
                className="p-2 text-[#D2D1D1] hover:text-white transition-colors duration-200"
                aria-label="Close mobile menu"
              >
                <IoMdClose className="w-6 h-6" />
              </button>
            </div>

            {/* Mobile Navigation Links */}
            <nav className="px-4 py-4 space-y-1">
              {/* ── Geo-English nav (us / uk / au / sg) ──────────────────── */}
              {isGeoEnglish && (
                <>
                  <Link
                    href={getLocalizedRoute(ROUTES.PRICING)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.PRICING) ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("pricing")}
                  </Link>
                  {isUsRegion && (
                    <Link
                      href={getLocalizedRoute(ROUTES.MANUAL)}
                      className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpManualActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                      onClick={toggleMobileMenu}
                    >
                      {t("manual")}
                    </Link>
                  )}
                  <Link
                    href={getLocalizedRoute(ROUTES.FAQ)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpFaqActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("faq")}
                  </Link>
                  <Link
                    href={getLocalizedRoute(ROUTES.CONTACT)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpContactActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("contactUs")}
                  </Link>
                </>
              )}

              {/* ── New Regional mobile nav (tr, ca, sa, ae, za, ph, th, pl, nl, fr) ─ */}
              {isNewGeoRegion && (
                <>
                  <Link
                    href={getLocalizedRoute(ROUTES.FEATURES)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.FEATURES) ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("features")}
                  </Link>
                  <Link
                    href={getLocalizedRoute(ROUTES.PRICING)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.PRICING) ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("pricing")}
                  </Link>
                  {!isManualHiddenRegion && (
                    <Link
                      href={getLocalizedRoute(ROUTES.MANUAL)}
                      className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpManualActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                      onClick={toggleMobileMenu}
                    >
                      {t("manual")}
                    </Link>
                  )}
                  <Link
                    href={getLocalizedRoute(ROUTES.FAQ)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpFaqActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("faq")}
                  </Link>
                  <Link
                    href={getLocalizedRoute(ROUTES.CONTACT)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${mobileHelpContactActive ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("contactUs")}
                  </Link>
                </>
              )}

              {/* ── Global nav (unchanged) ────────────────────────────────── */}
              {isGlobalNav && (
                <>
                  <Link
                    href={getLocalizedRoute(ROUTES.PRICING)}
                    className={`block px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.PRICING) ? "bg-[#2D2C2C] rounded-[12px]" : "hover:bg-[#2D2C2C]/50 rounded-[12px]"}`}
                    onClick={toggleMobileMenu}
                  >
                    {t("pricing")}
                  </Link>
                  <div>
                    <button
                      onClick={toggleMobileFeatures}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.FEATURES) || mobileFeaturesOpen
                        ? "bg-[#2D2C2C] rounded-[12px]"
                        : "hover:bg-[#2D2C2C]/50 rounded-[12px]"
                        }`}
                      aria-expanded={mobileFeaturesOpen}
                      aria-controls="mobile-features-dropdown"
                    >
                      <span>{t("features")}</span>
                      {mobileFeaturesOpen ? (
                        <FiChevronUp className="w-4 h-4" />
                      ) : (
                        <FiChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    {mobileFeaturesOpen && (
                      <div
                        id="mobile-features-dropdown"
                        className="pl-4 mt-1 space-y-1"
                      >
                        <Link
                          href={ROUTES.FEATURES}
                          className="block px-4 py-2 text-[#D2D1D1] text-sm font-normal transition-colors duration-200 hover:bg-[#2D2C2C]/50 rounded-[12px]"
                          onClick={() => {
                            setMobileFeaturesOpen(false);
                            toggleMobileMenu();
                          }}
                        >
                          All Features
                        </Link>
                        {FEATURES_SECTIONS.map((section) => (
                          <Link
                            key={section.id}
                            href={`${ROUTES.FEATURES}#${section.id}`}
                            className="block px-4 py-2 text-sm font-normal text-[#D2D1D1] transition-colors duration-200 rounded-[12px] hover:bg-[#2D2C2C]/50"
                            onClick={() => {
                              setMobileFeaturesOpen(false);
                              toggleMobileMenu();
                            }}
                          >
                            {section.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Affiliate Program Section - Collapsible */}
                  <div>
                    <button
                      type="button"
                      onClick={toggleMobileAffiliate}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isAffiliateProgramActive || mobileAffiliateOpen
                        ? "bg-[#2D2C2C] rounded-[12px]"
                        : "hover:bg-[#2D2C2C]/50 rounded-[12px]"
                        }`}
                      aria-expanded={mobileAffiliateOpen}
                      aria-controls="mobile-affiliate-dropdown"
                    >
                      <span>{getHeaderTranslation("affiliateProgram", "Affiliate Program")}</span>
                      {mobileAffiliateOpen ? (
                        <FiChevronUp className="w-4 h-4" />
                      ) : (
                        <FiChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    {mobileAffiliateOpen && (
                      <div
                        id="mobile-affiliate-dropdown"
                        className="pl-4 mt-1 space-y-1"
                      >
                        <Link
                          href={getLocalizedRoute(ROUTES.REFERRALS_PUBLIC)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded-[12px] ${isReferralActive
                            ? "bg-[#2D2C2C] text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50"
                            }`}
                          onClick={() => {
                            setMobileAffiliateOpen(false);
                            toggleMobileMenu();
                          }}
                        >
                          {getHeaderTranslation("referrals", "Earn Credit")}
                        </Link>
                        <Link
                          href={getLocalizedRoute(ROUTES.AFFILIATES)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded-[12px] ${isPartnershipActive
                            ? "bg-[#2D2C2C] text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50"
                            }`}
                          onClick={() => {
                            setMobileAffiliateOpen(false);
                            toggleMobileMenu();
                          }}
                        >
                          {getHeaderTranslation("partnership", "Partnership Program")}
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}
              {/* ── Global-only mobile sections (Resources, Learn In Depth, Help) ── */}
              {isGlobalNav && (
                <React.Fragment>
                  <div>
                    <button
                      onClick={toggleMobileResources}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.RESOURCES) || mobileResourcesOpen
                        ? "bg-[#2D2C2C] rounded-[12px]"
                        : "hover:bg-[#2D2C2C]/50 rounded-[12px]"
                        }`}
                      aria-expanded={mobileResourcesOpen}
                      aria-controls="mobile-resources-dropdown"
                    >
                      <span>{t("resources")}</span>
                      {mobileResourcesOpen ? (
                        <FiChevronUp className="w-4 h-4" />
                      ) : (
                        <FiChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    {mobileResourcesOpen && (
                      <div
                        id="mobile-resources-dropdown"
                        className="pl-4 mt-1 space-y-1"
                      >
                        <Link
                          href={ROUTES.RESOURCES}
                          className="block px-4 py-2 text-[#D2D1D1] text-sm font-normal transition-colors duration-200 hover:bg-[#2D2C2C]/50 rounded-[12px]"
                          onClick={() => {
                            setMobileResourcesOpen(false);
                            toggleMobileMenu();
                          }}
                        >
                          All Resources
                        </Link>
                        {RESOURCE_SECTIONS.map((section) => {
                          const isSelected =
                            selectedResourceSectionId === section.id;

                          return (
                            <Link
                              key={section.id}
                              href={`${ROUTES.RESOURCES}/${section.id}`}
                              className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded-[12px] ${isSelected
                                ? "bg-[#2D2C2C] text-[#767EF6]"
                                : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50"
                                }`}
                              onClick={() => {
                                setMobileResourcesOpen(false);
                                toggleMobileMenu();
                              }}
                            >
                              {section.title}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <button
                      onClick={toggleMobileLearnInDepth}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[#D2D1D1] text-base font-semibold transition-colors duration-200 ${isActiveRoute(ROUTES.LEARN_IN_DEPTH) ||
                        mobileLearnInDepthOpen
                        ? "bg-[#2D2C2C] rounded-[12px]"
                        : "hover:bg-[#2D2C2C]/50 rounded-[12px]"
                        }`}
                      aria-expanded={mobileLearnInDepthOpen}
                      aria-controls="mobile-learn-in-depth-dropdown"
                    >
                      <span>{t("learnInDepth")}</span>
                      {mobileLearnInDepthOpen ? (
                        <FiChevronUp className="w-4 h-4" />
                      ) : (
                        <FiChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    {mobileLearnInDepthOpen && (
                      <div
                        id="mobile-learn-in-depth-dropdown"
                        className="pl-4 mt-1 space-y-1"
                      >
                        {LEARN_IN_DEPTH_SECTIONS.map((section) => {
                          const isSelected =
                            section.id === selectedLearnInDepthSectionId;
                          const disabled = !section.contentReady;
                          const rowClass = disabled
                            ? "block px-4 py-2 text-sm font-normal rounded-[12px] cursor-not-allowed select-none text-white/45 opacity-60"
                            : `block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded-[12px] ${isSelected
                              ? "bg-[#2D2C2C] text-[#767EF6]"
                              : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50"
                            }`;
                          const closeMenus = () => {
                            setMobileLearnInDepthOpen(false);
                            toggleMobileMenu();
                          };
                          if (section.contentReady) {
                            return (
                              <Link
                                key={section.id}
                                href={getLocalizedRoute(
                                  `${ROUTES.LEARN_IN_DEPTH}/${section.id}`,
                                )}
                                className={rowClass}
                                onClick={closeMenus}
                              >
                                {section.title}
                              </Link>
                            );
                          }
                          return (
                            <div
                              key={section.id}
                              aria-disabled="true"
                              className={rowClass}
                            >
                              <div className="flex items-center justify-between gap-2 shrink-0">
                                <span className="text-sm font-normal">
                                  {section.title}
                                </span>
                                <span className="text-[10px] text-white/50 whitespace-nowrap bg-white/10 rounded-full px-2.5 py-1 leading-none border border-white/10">
                                  Coming Soon
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Mobile Help Section - Collapsible */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setMobileHelpExpanded((v) => !v)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-[#D2D1D1] text-base font-normal transition-colors duration-200 rounded ${mobileHelpExpanded || mobileHelpChildActive
                        ? "bg-[#2D2C2C] rounded-[12px]"
                        : "hover:bg-[#2D2C2C]/50 rounded-[12px]"
                        }`}
                    >
                      <span>{t("help")}</span>
                      {mobileHelpExpanded ? (
                        <FiChevronUp className="w-4 h-4" />
                      ) : (
                        <FiChevronRight className="w-4 h-4" />
                      )}
                    </button>

                    {/* Help Dropdown Content */}
                    {mobileHelpExpanded && (
                      <div className="pl-4 mt-1 space-y-1">
                        <Link
                          href={getLocalizedRoute(ROUTES.SUPPORT)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded ${mobileHelpSupportActive
                            ? "bg-[#2D2C2C] rounded-[12px] !text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50 rounded-[12px]"
                            }`}
                          onClick={toggleMobileMenu}
                        >
                          {t("support")}
                        </Link>
                        <Link
                          href={getLocalizedRoute(ROUTES.CONTACT)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded ${mobileHelpContactActive
                            ? "bg-[#2D2C2C] rounded-[12px] !text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50 rounded-[12px]"
                            }`}
                          onClick={toggleMobileMenu}
                        >
                          {t("contactUs")}
                        </Link>
                        <Link
                          href={getLocalizedRoute(ROUTES.MANUAL)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded ${mobileHelpManualActive
                            ? "bg-[#2D2C2C] rounded-[12px] !text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50 rounded-[12px]"
                            }`}
                          onClick={toggleMobileMenu}
                        >
                          {t("manual")}
                        </Link>
                        <Link
                          href={getLocalizedRoute(ROUTES.FAQ)}
                          className={`block px-4 py-2 text-sm font-normal transition-colors duration-200 rounded ${mobileHelpFaqActive
                            ? "bg-[#2D2C2C] rounded-[12px] !text-[#767EF6]"
                            : "text-[#D2D1D1] hover:bg-[#2D2C2C]/50 rounded-[12px]"
                            }`}
                          onClick={toggleMobileMenu}
                        >
                          {t("faq")}
                        </Link>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              )}

              {/* Login / Get Started Button inside menu */}
              <div className="mt-4 px-1">
                <GetStartedButton variant="mobile" />
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
