"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  FileText,
  HeartHandshake,
  HelpCircle,
  LogOut,
  Shield,
  Sparkles,
} from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import ReferralSignOutModal from "./ReferralSignOutModal";

interface ReferralDashboardTopBarProps {
  userEmail?: string;
  profileName?: string;
  onUpgradePlan?: () => void;
}

function getDisplayName(profileName: string | undefined, userEmail: string) {
  if (profileName?.trim()) {
    const trimmed = profileName.trim();
    return trimmed.length > 15 ? `${trimmed.substring(0, 15)}..` : trimmed;
  }
  const prefix = userEmail.split("@")[0] || "User";
  return prefix.length > 15 ? `${prefix.substring(0, 15)}..` : prefix;
}

function getUserInitials(profileName: string | undefined, userEmail: string) {
  if (profileName?.trim()) {
    const parts = profileName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return profileName.trim().substring(0, 2).toUpperCase();
  }
  const prefix = userEmail.split("@")[0] || "U";
  return prefix.substring(0, 2).toUpperCase();
}

const ReferralDashboardTopBar: React.FC<ReferralDashboardTopBarProps> = ({
  userEmail = "",
  profileName,
  onUpgradePlan,
}) => {
  const router = useRouter();
  const { getLocalizedRoute } = useLocalizedRoute();
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.header");
  const { getTranslation: getMenuTranslation } = useSafeTranslation(
    "Referrals.dashboard.menu",
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      setHelpOpen(false);
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleLogout = useCallback(async () => {
    setSignOutLoading(true);
    try {
      localStorage.clear();
      sessionStorage.clear();
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      document.cookie =
        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
      window.location.href = ROUTES.LOGIN;
    } catch {
      window.location.href = ROUTES.LOGIN;
    } finally {
      setSignOutLoading(false);
    }
  }, []);

  const initials = getUserInitials(profileName, userEmail);
  const displayName = getDisplayName(profileName, userEmail);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#0a0a0a]/95 backdrop-blur-sm py-[10px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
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

        <div className="flex items-center gap-3 sm:gap-5 flex-shrink-0">
          <span className="hidden sm:inline text-base text-[#FCFAFA] font-medium">
            {getTranslation("affiliateProgram", "Affiliate Program")}
          </span>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#3541ED] flex items-center justify-center text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity"
              aria-label="Open account menu"
              aria-expanded={menuOpen}
            >
              {initials}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-[#1F1F1F] rounded-xl border border-[#2a2a2a] shadow-xl overflow-visible">
                <div className="px-4 py-3 border-b border-[#2a2a2a]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#3541ED] flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-white text-sm font-medium truncate">
                        {displayName}
                      </div>
                      {userEmail ? (
                        <div className="text-gray-400 text-xs mt-0.5 truncate">
                          {userEmail}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="py-2">
                  <button
                    type="button"
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-colors text-sm font-medium text-left"
                    onClick={() => {
                      setMenuOpen(false);
                      onUpgradePlan?.();
                    }}
                  >
                    <Sparkles size={18} className="flex-shrink-0" />
                    <span>{getMenuTranslation("upgradePlan", "Upgrade plan")}</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      className={`flex items-center justify-between w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-colors text-sm font-medium text-left ${
                        helpOpen ? "bg-[#2F2F2F]" : ""
                      }`}
                      onClick={() => setHelpOpen((open) => !open)}
                    >
                      <div className="flex items-center gap-3">
                        <HeartHandshake size={18} className="flex-shrink-0" />
                        <span>{getMenuTranslation("help", "Help")}</span>
                      </div>
                      <ChevronRight
                        size={16}
                        className={`text-gray-400 transition-transform ${
                          helpOpen ? "rotate-90" : ""
                        }`}
                      />
                    </button>

                    {helpOpen && (
                      <div className="border-t border-[#2a2a2a] bg-[#1a1a1a] py-1 sm:absolute sm:right-full sm:top-0 sm:mr-1 sm:w-56 sm:rounded-xl sm:border sm:border-[#2a2a2a] sm:shadow-xl sm:border-t-0">
                        <Link
                          href={ROUTES.CONTACT}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                          onClick={() => setMenuOpen(false)}
                        >
                          <HelpCircle size={18} />
                          <span>{getMenuTranslation("helpCenter", "Help Center")}</span>
                        </Link>
                        <Link
                          href={ROUTES.TERMS_OF_SERVICE}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                          onClick={() => setMenuOpen(false)}
                        >
                          <FileText size={18} />
                          <span>{getMenuTranslation("termsOfService", "Terms of service")}</span>
                        </Link>
                        <Link
                          href={ROUTES.PRIVACY}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                          onClick={() => setMenuOpen(false)}
                        >
                          <Shield size={18} />
                          <span>{getMenuTranslation("privacyPolicy", "Privacy policy")}</span>
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="h-px bg-[#2a2a2a] my-1" />

                  <button
                    type="button"
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-colors text-sm font-medium text-left"
                    onClick={() => {
                      setMenuOpen(false);
                      setSignOutOpen(true);
                    }}
                  >
                    <LogOut size={18} className="flex-shrink-0" />
                    <span>{getMenuTranslation("logout", "Logout")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ReferralSignOutModal
        open={signOutOpen}
        confirming={signOutLoading}
        onClose={() => {
          if (!signOutLoading) setSignOutOpen(false);
        }}
        onConfirm={() => void handleLogout()}
      />
    </header>
  );
};

export default ReferralDashboardTopBar;
