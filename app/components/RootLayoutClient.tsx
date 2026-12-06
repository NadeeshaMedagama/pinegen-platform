"use client";

import React from "react";
import Header from "./Header";
import Footer from "./Footer";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { persistAudienceLanguagePreferenceFromPath } from "@/app/lib/countryUtils";
import { useGeoClientSync } from "@/app/hooks/useGeoClientSync";
import { getRegionFromPath, regions } from "@/config/regions";
import {
  getRegionCookie,
  getStickyManualGeoStorage,
  setRegionCookie,
} from "@/app/lib/regionUtils";
import { ROUTES } from "@/lib/routes";
import { isTrialPathname } from "@/lib/trial-route";
import NavigationProgress from "./NavigationProgress";

interface RootLayoutClientProps {
  children: React.ReactNode;
}

/** Trial is global-only at `/trial` (MinimalHeader on page). */
function isTrialRoute(pathname: string): boolean {
  return isTrialPathname(pathname);
}


export default function RootLayoutClient({ children }: RootLayoutClientProps) {
  const pathname = usePathname();
  useGeoClientSync();

  // Passive URL → cookie sync (never overrides explicit Global or sticky manual pick).
  useEffect(() => {
    if (!pathname) return;
    const region = getRegionFromPath(pathname);
    const stickyManual = getStickyManualGeoStorage();
    if (
      region !== "global" &&
      getRegionCookie() !== "global" &&
      (!stickyManual || stickyManual === region)
    ) {
      setRegionCookie(region);
    }
    persistAudienceLanguagePreferenceFromPath(pathname);

    const isUserManual = pathname.includes("/user-manual");
    let lang = "en";
    if (!isUserManual) {
      if (region === "ar") {
        lang = "ar";
      } else if (region === "sa") {
        lang = "ar-SA";
      } else if (region === "fr") {
        lang = "fr-FR";
      } else if (region === "tr") {
        lang = "tr";
      } else {
        lang = "en";
      }
    }
    const dir =
      !isUserManual &&
        (region === "ar" || region === "sa" || lang.startsWith("ar"))
        ? "rtl"
        : "ltr";
    if (typeof document !== "undefined") {
      if (document.documentElement.lang !== lang) {
        document.documentElement.lang = lang;
      }
      if (document.documentElement.dir !== dir) {
        document.documentElement.dir = dir;
      }
    }
  }, [pathname]);

  const hideHeaderFooter =
    pathname.startsWith("/app") ||
    pathname === ROUTES.REFERRAL_DASHBOARD ||
    pathname.startsWith(`${ROUTES.REFERRAL_DASHBOARD}/`) ||
    isTrialRoute(pathname) ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/signup/success" ||
    pathname === "/signup/verified" ||
    pathname.startsWith("/auth/google") ||
    pathname === "/payment-success" ||
    pathname === "/payment/success" ||
    pathname === ROUTES.PAYMENT_FAILED ||
    pathname === "/paddle-checkout" ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/cms-editor-space");

  const isAffiliateDashboard =
    pathname === ROUTES.AFFILIATES_DASHBOARD ||
    pathname.startsWith(`${ROUTES.AFFILIATES_DASHBOARD}/`);

  return (
    <>
      {/* Global navigation progress bar - shown on every route transition */}
      <NavigationProgress />
      {/* Main content - no animation wrapper needed */}
      <div id="main-content" className="min-h-dvh flex flex-col bg-[#191919]">
        {!hideHeaderFooter && <Header />}
        <main
          className={`flex flex-1 flex-col min-h-0 ${!hideHeaderFooter && pathname !== "/" ? "" : ""}`}
        >
          {children}
        </main>

        {!hideHeaderFooter && !isAffiliateDashboard && <Footer />}
      </div>
    </>
  );
}
