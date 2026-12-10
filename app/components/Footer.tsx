"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { useLocale } from "@/app/lib/useLocale";
import {
  buildRegionNavContext,
  getFooterQuickLinks,
  getFooterSupportLinks,
  resolveNavLinkHref,
  type FooterNavLink,
} from "@/app/lib/regionNav";
import { SOCIAL_LINKS, SUPPORT_EMAIL } from "@/config/social-links";
import { ROUTES } from "@/lib/routes";
import { Youtube, Instagram, Linkedin, Facebook } from "lucide-react";
import { PiTiktokLogo } from "react-icons/pi";
import { FaXTwitter } from "react-icons/fa6";
import { LiaTelegramPlane } from "react-icons/lia";
import { RxDiscordLogo } from "react-icons/rx";
import { FiGlobe } from "react-icons/fi";

const SOCIAL_LINK_ICONS: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  youtube: Youtube,
  telegram: LiaTelegramPlane,
  discord: RxDiscordLogo,
  instagram: Instagram,
  x: FaXTwitter,
  facebook: Facebook,
  tiktok: PiTiktokLogo,
  linkedin: Linkedin,
};

const Footer: React.FC = () => {
  const t = useTranslations("Footer");
  const pathname = usePathname();
  const { getLocalizedRoute, activeGeoRegion } = useLocalizedRoute();
  const locale = useLocale();

  const regionNav = useMemo(
    () => buildRegionNavContext(pathname, activeGeoRegion),
    [pathname, activeGeoRegion],
  );
  const quickLinks = useMemo(() => getFooterQuickLinks(regionNav), [regionNav]);
  const supportLinks = useMemo(
    () => getFooterSupportLinks(regionNav),
    [regionNav],
  );
  const showQuickLinksSection = quickLinks.length > 0;
  const showSupportSection = supportLinks.length > 0;
  const isArFooter = regionNav.isArRegion;
  const currentYear = new Date().getFullYear();
  /** AR / support-only: stack heading + links (avoid split 2-col mobile grid). */
  const useStackedLinkSections = isArFooter || !showQuickLinksSection;

  const appVersion = process.env.NEXT_PUBLIC_APP_VERSION || "dev";
  const isQaOrDev =
    appVersion === "dev" || appVersion.toLowerCase().startsWith("qa-");

  // Helper function to get translation with fallback
  const getTranslation = (
    key: string,
    fallback: string,
    values?: Record<string, string | number>,
  ) => {
    const translated = values ? t(key, values) : t(key);
    if (translated === `Footer.${key}` || translated.startsWith("Footer.")) {
      return values
        ? Object.entries(values).reduce(
            (text, [name, value]) =>
              text.replaceAll(`{${name}}`, String(value)),
            fallback,
          )
        : fallback;
    }
    return translated;
  };

  const renderFooterLink = (link: FooterNavLink, className: string) => (
    <li key={link.labelKey}>
      <Link
        href={resolveNavLinkHref(link.route, getLocalizedRoute)}
        className={className}
      >
        {getTranslation(link.labelKey, link.fallback)}
      </Link>
    </li>
  );

  const linkListClass =
    "space-y-1.5 sm:space-y-2 md:space-y-3 list-none text-start";

  const linkItemClass =
    "text-white text-xs sm:text-sm md:text-base lg:text-lg hover:text-[#767EF6] transition-colors duration-200";

  const sectionHeadingClass =
    "text-white font-bold text-sm sm:text-base md:text-lg lg:text-xl";

  return (
    <footer
      dir={isArFooter ? "rtl" : "ltr"}
      className="relative w-full overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #303136 0%, #020202 100%)",
      }}
    >
      {/* Main Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12 lg:py-16">
        {/* Two Columns Layout - Mobile First (stacks on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12  md:mb-12">
          {/* Left Column - Company Branding with Social Media */}
          <div
            className={`space-y-4 flex flex-col justify-center items-center md:items-start text-start ${
              isArFooter ? "md:pe-4" : ""
            }`}
          >
            {/* Logo and Company Name */}
            <div className="flex items-center ">
              <div className="relative flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 ">
                <Image
                  src="/logo-icon-transparent.png"
                  alt="PineGen AI"
                  width={64}
                  height={64}
                  className="w-full h-full object-contain object-left"
                />
              </div>
              <h3 className="text-white text-2xl sm:text-3xl md:text-4xl  font-bold">
                PineGen AI
              </h3>
            </div>

            {/* Tagline */}
            <p className="text-white text-base sm:text-lg md:text-xl md:ms-4">
              {getTranslation(
                "tagline",
                "Pine Script Code Editor and Generator",
              )}
            </p>

            {/* Secondary Tagline */}
            <p className="text-[#767EF6] text-base sm:text-lg md:text-xl font-medium md:ms-4 pb-7 md:pb-0">
              {getTranslation("taglineSecondary", "No Coding Required")}
            </p>

            {/* Divider between Logo and social links - Mobile only */}
            <div className="w-full border-t  border-white/20 md:hidden"></div>

            {/* Follow Us Section */}
            <div className="space-y-3 md:space-y-4 pt-2 md:ms-4" dir="ltr">
              <h4 className="text-white font-bold text-center sm:text-lg md:text-xl md:text-start">
                {getTranslation("followUs", "Follow Us")}
              </h4>
              {/* Social Media Icons in Square Rounded Containers */}
              <div className="grid grid-cols-5 gap-3 sm:gap-4  ">
                {SOCIAL_LINKS.map((link) => {
                  const Icon = SOCIAL_LINK_ICONS[link.id];
                  if (!Icon) return null;
                  return (
                    <Link
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center w-[40px] h-[40px] bg-[#2a2a2f] rounded-lg hover:bg-[#404040] transition-colors duration-200"
                      aria-label={link.label}
                    >
                      <Icon className="w-[15px] h-[15px] text-white" />
                    </Link>
                  );
                })}
                <Link
                  href={getLocalizedRoute("/")}
                  className="flex items-center justify-center w-[40px] h-[40px] bg-[#2a2a2f] rounded-lg hover:bg-[#404040] transition-colors duration-200"
                  aria-label="Website"
                >
                  <FiGlobe className="w-[15px] h-[15px] text-white" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column - Quick Links & Support */}
          <div
            className={`w-full md:mt-0 flex flex-col gap-6 md:gap-12 pb-5 md:pb-0 text-start ${
              isArFooter
                ? "items-center md:items-start md:justify-center"
                : "items-center md:items-start md:flex-row md:justify-between"
            }`}
          >
            <div className="w-full border-t border-white/20 md:hidden" />

            <div
              className={`w-full grid ${
                useStackedLinkSections
                  ? "grid-cols-1 space-y-6 px-2 sm:px-4"
                  : "grid-cols-2 gap-6 sm:gap-8 px-2 sm:px-4 md:px-0"
              } md:flex md:flex-1 md:flex-row md:justify-between md:gap-12 md:space-y-0`}
            >
              {showQuickLinksSection && (
                <div className="flex flex-col space-y-3 md:space-y-5">
                  <h4 className={sectionHeadingClass}>
                    {getTranslation("quickLinks", "Quick Links")}
                  </h4>
                  <ul className={linkListClass}>
                    {quickLinks.map((link) =>
                      renderFooterLink(link, linkItemClass),
                    )}
                  </ul>
                </div>
              )}

              {showSupportSection && (
                <div
                  className={`flex flex-col space-y-3 md:space-y-5 ${
                    isArFooter ? "md:min-w-[220px]" : "md:flex-1"
                  }`}
                >
                  <h4 className={sectionHeadingClass}>
                    {getTranslation("support", "Policies")}
                  </h4>
                  <ul className={linkListClass}>
                    {supportLinks.map((link) =>
                      renderFooterLink(link, linkItemClass),
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section - Divider, Copyright, and Email */}
        <div className="pt-6 mb-20 md:mb-0 md:pt-8 border-t border-white/20">
          <div
            className={`flex flex-col sm:flex-row justify-center md:justify-between items-center md:items-start gap-3 sm:gap-4 ${
              isArFooter
                ? "text-center md:text-start"
                : "text-center md:text-start"
            }`}
          >
            <div className="space-y-1 sm:space-y-2">
              <p className="text-[#FCFAFA]/60 text-xs sm:text-sm text-center md:text-start">
                {getTranslation(
                  "copyright",
                  "©{year} PineGen AI. All Rights Reserved",
                  { year: currentYear },
                )}
              </p>
              <p className="text-[#FCFAFA]/60 text-xs sm:text-sm md:text-base text-center md:text-start">
                {getTranslation(
                  "productInfo",
                  "Product of Ranga Technologies (Pvt) Ltd",
                )}
              </p>
              <p className="text-center md:text-start pt-1">
                <Link
                  href={ROUTES.SITEMAP_PAGE}
                  className="text-[#FCFAFA]/60 text-xs sm:text-sm hover:text-[#767EF6] transition-colors duration-200"
                >
                  {getTranslation("siteMap", "Site Map")}
                </Link>
              </p>
              {isQaOrDev ? (
                <p className="text-[#FCFAFA]/30 text-xs sm:text-sm text-center md:text-start pt-1">
                  Version: {appVersion}
                </p>
              ) : (
                <p
                  className="text-white/30 text-[10px] text-center md:text-start pt-1"
                  title="Application Version"
                >
                  {appVersion}
                </p>
              )}
            </div>

            {/* Right Side - Email */}
            <div>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-[#FCFAFA]/60 text-xs sm:text-sm md:text-base hover:text-[#767EF6] transition-colors duration-200 text-center md:text-start"
              >
                {SUPPORT_EMAIL}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
