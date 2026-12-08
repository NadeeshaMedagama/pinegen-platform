"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUser,
  FiMoreHorizontal,
  FiSettings,
  FiChevronRight,
  FiFileText,
  FiShield,
  FiMap,
  FiMenu,
  FiX,
  FiZap,
  FiSearch,
  FiPlus,
} from "react-icons/fi";
import { MdUsb, MdMenuBook } from "react-icons/md";
import { HiOutlineArrowCircleUp } from "react-icons/hi";

import { TbArrowUpRight } from "react-icons/tb";
import { RiDeleteBin6Line } from "react-icons/ri";
import { FaTelegramPlane, FaGithub } from "react-icons/fa";
import { RxDiscordLogo } from "react-icons/rx";
import {
  Pencil,
  Sparkle,
  HeartHandshake,
  LogOut,
  HelpCircle,
  FileText,
  Shield,
  ClipboardCopy,
  MessageCircle,
  SquarePen,
  PanelLeft,
} from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { ProTag } from "@/app/components/ProTag";

import {
  getAvailablePricingPlansDetails,
  getPricingPlanEntry,
} from "@/app/lib/centralizedPricingPlans";

interface Chat {
  id: string;
  threadId: string;
  title: string;
  createdAt?: string;
  lastMessageAt?: string;
  dateGroup?: string;
  messages?: any[];
}

interface NewSidebarProps {
  // Sidebar state
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  setSidebarOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Chat functionality
  chats: Chat[];
  activeChatId: string;
  handleSelectChat: (chatId: string) => void;
  handleNewChat: () => void;

  // Chat management
  renamingId: string | null;
  renameValue: string;
  setRenameValue: (value: string) => void;
  setRenamingId: (id: string | null) => void;
  handleRenameChat: (chatId: string) => void;
  menuOpenId: string | null;
  setMenuOpenId: (id: string | null) => void;
  setDeleteTargetId: (id: string) => void;
  setShowDeleteModal: (show: boolean) => void;

  // test
  // User info
  userEmail: string;
  profileName?: string;
  packageType: string;
  billingType?: "monthly" | "yearly" | null;

  // Profile menu
  profileMenuOpen: boolean;
  setProfileMenuOpen: (open: boolean) => void;
  profileMenuPosition: { left: number; bottom: number };
  setProfileMenuPosition: (position: { left: number; bottom: number }) => void;

  // Settings
  setSettingsOpen: (open: boolean) => void;
  onOpenPromptBuilder: () => void;

  // Pricing Modal
  setShowPricingModal: (show: boolean) => void;
  // Upgrade Plan Modal (for Pro-locked actions)
  setShowUpgradeModal?: (show: boolean) => void;
  setThreadLimitModalPlan?: (
    plan: "pro" | "business" | "enterprise" | "hobby" | "free" | null
  ) => void;

  // Menu states
  learnMenuOpen: boolean;
  complianceMenuOpen: boolean;
  connectMenuOpen: boolean;
  helpMenuOpen: boolean;
  setLearnMenuOpen: (open: boolean) => void;
  setComplianceMenuOpen: (open: boolean) => void;
  setConnectMenuOpen: (open: boolean) => void;
  setHelpMenuOpen: (open: boolean) => void;

  // Menu handlers
  handleMenuEnter: (menuType: string) => void;
  handleMenuLeave: (menuType: string) => void;

  // Mobile detection
  isMobile: boolean;

  // Tooltips
  showTooltip: boolean;
  setShowTooltip: (show: boolean) => void;
  showSidebarTooltip: boolean;
  setShowSidebarTooltip: (show: boolean) => void;

  // Loading state
  loadingThreads: boolean;

  // Credits & thread quota info
  remainingCredits?: number;
  totalAvailableCredits?: number;
  currentThreadCount?: number;
  threadLimit?: number;
  creditsStatusLoaded?: boolean;
  isChatStarted?: boolean;
}

export default function NewSidebar({
  sidebarOpen,
  sidebarCollapsed,
  setSidebarOpen,
  setSidebarCollapsed,
  chats,
  activeChatId,
  handleSelectChat,
  handleNewChat,
  renamingId,
  renameValue,
  setRenameValue,
  setRenamingId,
  handleRenameChat,
  menuOpenId,
  setMenuOpenId,
  setDeleteTargetId,
  setShowDeleteModal,
  userEmail,
  profileName,
  packageType,
  billingType,
  profileMenuOpen,
  setProfileMenuOpen,
  profileMenuPosition,
  setProfileMenuPosition,
  setSettingsOpen,
  onOpenPromptBuilder,
  setShowPricingModal,
  setShowUpgradeModal,
  setThreadLimitModalPlan,
  learnMenuOpen,
  complianceMenuOpen,
  connectMenuOpen,
  helpMenuOpen,
  setLearnMenuOpen,
  setComplianceMenuOpen,
  setConnectMenuOpen,
  setHelpMenuOpen,
  handleMenuEnter,
  handleMenuLeave,
  isMobile,
  showTooltip,
  setShowTooltip,
  showSidebarTooltip,
  setShowSidebarTooltip,
  loadingThreads,
  remainingCredits,
  totalAvailableCredits,
  currentThreadCount,
  threadLimit,
  creditsStatusLoaded,
  isChatStarted,
}: NewSidebarProps) {
  const router = useRouter();
  const { getLocalizedRoute } = useLocalizedRoute();

  const goToRegionalHome = useCallback(() => {
    router.push(getLocalizedRoute(ROUTES.HOME));
  }, [router, getLocalizedRoute]);

  // Helper function to get display name (truncated with ..)
  const getDisplayName = () => {
    if (profileName) {
      // Take first part of name and truncate if longer
      const trimmedName = profileName.trim();
      // Show up to 15 characters before truncating
      if (trimmedName.length > 15) {
        return `${trimmedName.substring(0, 15)}..`;
      }
      return trimmedName;
    }
    // Fallback to email prefix
    const emailPrefix = userEmail.split("@")[0];
    if (emailPrefix.length > 15) {
      return `${emailPrefix.substring(0, 15)}..`;
    }
    return emailPrefix;
  };

  // Helper function to get user initials
  const getUserInitials = () => {
    if (profileName) {
      const parts = profileName.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return profileName.trim().substring(0, 2).toUpperCase();
    }
    const emailPrefix = userEmail.split("@")[0];
    if (emailPrefix.length >= 2) {
      return emailPrefix.substring(0, 2).toUpperCase();
    }
    return emailPrefix.toUpperCase();
  };

  // Helper function to get user avatar color (fixed brand color)
  const getAvatarColor = () => {
    return "#2e4a90";
  };

  // Determine whether to show the Upgrade button (only when a higher *enabled* tier exists)
  const normalizedPackageType = (packageType || "hobby").trim().toLowerCase();
  const highestEnabledPlanRank = useMemo(() => {
    const { availablePlans } = getAvailablePricingPlansDetails();
    return availablePlans.reduce((max, p) => Math.max(max, p.rank), -1);
  }, []);

  const currentPlanEntry =
    getPricingPlanEntry(normalizedPackageType) ?? getPricingPlanEntry("hobby");

  const normalizedBillingType = billingType === "yearly" ? "yearly" : "monthly";
  const showUpgradeButton =
    currentPlanEntry != null &&
    (currentPlanEntry.rank < highestEnabledPlanRank ||
      (currentPlanEntry.rank === highestEnabledPlanRank &&
        normalizedBillingType !== "yearly"));

  const isProFeatureLocked = !["pro", "business", "enterprise", "test"].includes(
    normalizedPackageType,
  );

  // Upgrade button: 3s delay then smooth entrance (logic unchanged)
  const [upgradeButtonRevealed, setUpgradeButtonRevealed] = useState(false);
  useEffect(() => {
    if (!showUpgradeButton) return;
    const t = setTimeout(() => setUpgradeButtonRevealed(true), 3000);
    return () => clearTimeout(t);
  }, [showUpgradeButton]);

  // Hydration safety state
  const [isHydrated, setIsHydrated] = useState(false);

  // Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const profileAnchorRef = useRef<HTMLDivElement>(null);
  const isSubmittingRenameRef = useRef(false);

  const safeHandleRename = useCallback(
    (chatId: string) => {
      if (isSubmittingRenameRef.current) return;
      isSubmittingRenameRef.current = true;
      try {
        handleRenameChat(chatId);
      } finally {
        setTimeout(() => {
          isSubmittingRenameRef.current = false;
        }, 150);
      }
    },
    [handleRenameChat],
  );

  // Ensure component is hydrated before rendering
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Filter chats based on search term
  const filteredChats = useMemo(() => {
    if (!searchTerm.trim()) {
      return chats;
    }
    const lowerSearchTerm = searchTerm.toLowerCase();
    return chats.filter((chat) =>
      chat.title.toLowerCase().includes(lowerSearchTerm),
    );
  }, [chats, searchTerm]);

  // Clear search on escape and focus search on Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (sidebarCollapsed) {
          setSidebarCollapsed(false);
          setTimeout(() => {
            searchInputRef.current?.focus();
          }, 120);
        } else {
          searchInputRef.current?.focus();
        }
        return;
      }
      if (e.key === "Escape") {
        if (searchTerm) {
          setSearchTerm("");
        }
        setIsSearchOpen(false);
        setIsSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [searchTerm, sidebarCollapsed, setSidebarCollapsed]);

  // Group sorted chats into TODAY, YESTERDAY, LAST 7 DAYS
  const groupedChats = useMemo(() => {
    const sorted = [...filteredChats].sort((a, b) => {
      const dateA = a.lastMessageAt || a.createdAt || "";
      const dateB = b.lastMessageAt || b.createdAt || "";
      return dateB.localeCompare(dateA);
    });

    const today: Chat[] = [];
    const yesterday: Chat[] = [];
    const last7Days: Chat[] = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;

    sorted.forEach((chat) => {
      const grp = (chat.dateGroup || "").toLowerCase();
      if (grp === "today") {
        today.push(chat);
        return;
      }
      if (grp === "yesterday") {
        yesterday.push(chat);
        return;
      }
      const rawDate = chat.lastMessageAt || chat.createdAt;
      if (rawDate) {
        const d = new Date(rawDate);
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        if (dayStart >= todayStart) {
          today.push(chat);
          return;
        }
        if (dayStart >= yesterdayStart) {
          yesterday.push(chat);
          return;
        }
      }
      last7Days.push(chat);
    });

    const groups: Array<{ label: string; items: Chat[] }> = [];
    if (today.length > 0) groups.push({ label: "TODAY", items: today });
    if (yesterday.length > 0) groups.push({ label: "YESTERDAY", items: yesterday });
    if (last7Days.length > 0) groups.push({ label: "LAST 7 DAYS", items: last7Days });
    return groups;
  }, [filteredChats]);

  // Helper to format thread subtitle metadata (e.g. "v3 · 10:11 · +118%" or "Indicator · compiled")
  const getThreadSubtitle = useCallback((chat: Chat, groupLabel: string) => {
    const msgs = Array.isArray(chat.messages) ? chat.messages : [];
    const codeMsgs = msgs.filter((m) => m?.code);
    const versionNum = Math.max(1, codeMsgs.length);
    const latestWithOut = [...msgs].reverse().find((m) => m?.code || m?.explanation || m?.overview);

    const lowerTitle = (chat.title || "").toLowerCase();
    const isIndicatorOrConversion =
      lowerTitle.includes("conversion") ||
      lowerTitle.includes("indicator") ||
      (latestWithOut?.code && /\bindicator\s*\(/.test(latestWithOut.code));

    if (isIndicatorOrConversion && !latestWithOut?.overview?.total_pnl) {
      return {
        prefix: "Indicator · compiled",
        pnlText: null as string | null,
        isPositive: true,
      };
    }

    let timePart = "";
    if (groupLabel === "TODAY") {
      const rawDate = chat.lastMessageAt || chat.createdAt;
      if (rawDate) {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) {
          const hh = String(d.getHours()).padStart(2, "0");
          const mm = String(d.getMinutes()).padStart(2, "0");
          timePart = `${hh}:${mm}`;
        }
      }
    }

    let pnlText: string | null = null;
    let isPositive = true;
    const rawPnl = latestWithOut?.overview?.total_pnl;
    if (typeof rawPnl === "string" && rawPnl !== "-") {
      const pctMatch = rawPnl.match(/\(([+-]?\d+(?:\.\d+)?)%\)/);
      if (pctMatch) {
        const num = Math.round(parseFloat(pctMatch[1]));
        isPositive = num >= 0;
        pnlText = `${num >= 0 ? "+" : ""}${num}%`;
      } else if (rawPnl.includes("%")) {
        pnlText = rawPnl;
        isPositive = !rawPnl.trim().startsWith("-");
      }
    }

    const parts = [`v${versionNum}`];
    if (timePart) parts.push(timePart);
    if (!pnlText) parts.push("compiled");

    return {
      prefix: parts.join(" · "),
      pnlText,
      isPositive,
    };
  }, []);

  // Credits & thread limits display values (real data from user subscription)
  const isUnlimitedCredits =
    typeof totalAvailableCredits === "number" &&
    (!Number.isFinite(totalAvailableCredits) || totalAvailableCredits >= 100000);
  const displayTotalCredits =
    typeof totalAvailableCredits === "number" &&
      Number.isFinite(totalAvailableCredits) &&
      totalAvailableCredits > 0
      ? totalAvailableCredits
      : 0;
  const displayRemainingCredits =
    typeof remainingCredits === "number" && Number.isFinite(remainingCredits)
      ? Math.max(0, remainingCredits)
      : 0;
  const creditsPercent = isUnlimitedCredits
    ? 100
    : displayTotalCredits > 0
      ? Math.min(
        100,
        Math.max(0, (displayRemainingCredits / displayTotalCredits) * 100),
      )
      : 0;

  const isUnlimitedThreads =
    typeof threadLimit === "number" &&
    (!Number.isFinite(threadLimit) || threadLimit >= 100000);
  const displayThreadLimit =
    typeof threadLimit === "number" &&
      Number.isFinite(threadLimit) &&
      threadLimit > 0
      ? threadLimit
      : 0;
  const displayThreadCount =
    typeof currentThreadCount === "number" && currentThreadCount >= 0
      ? currentThreadCount
      : chats.length;

  // Focus input when search opens
  useEffect(() => {
    if (isSearchOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isSearchOpen]);

  // Close search when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isSearchOpen &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node) &&
        searchButtonRef.current &&
        !searchButtonRef.current.contains(event.target as Node)
      ) {
        if (!searchTerm) {
          setIsSearchOpen(false);
          setIsSearchFocused(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isSearchOpen, searchTerm]);


  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpenId(null);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node) &&
        profileButtonRef.current &&
        !profileButtonRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
        // Also close all submenus when profile menu closes
        setLearnMenuOpen(false);
        setComplianceMenuOpen(false);
        setConnectMenuOpen(false);
        setHelpMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [
    setMenuOpenId,
    setProfileMenuOpen,
    setLearnMenuOpen,
    setComplianceMenuOpen,
    setConnectMenuOpen,
  ]);

  // Handle sidebar toggle with proper mobile handling
  const handleSidebarToggle = useCallback(() => {
    if (isMobile) {
      setSidebarOpen(!sidebarOpen);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  }, [
    isMobile,
    sidebarOpen,
    setSidebarOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
  ]);

  // Handle overlay click for mobile
  const handleOverlayClick = useCallback(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile, setSidebarOpen]);

  // Handle profile menu positioning
  const handleProfileMenuClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!profileMenuOpen) {
        const rect =
          profileAnchorRef.current?.getBoundingClientRect() ??
          profileButtonRef.current?.getBoundingClientRect();
        if (rect && typeof window !== "undefined") {
          // Calculate position relative to viewport for fixed positioning
          const leftPosition = rect.left + rect.width / 2;
          const bottomPosition = window.innerHeight - rect.top + 10;
          setProfileMenuPosition({
            left: leftPosition,
            bottom: bottomPosition,
          });
        }
      }
      setProfileMenuOpen(!profileMenuOpen);
    },
    [profileMenuOpen, setProfileMenuPosition, setProfileMenuOpen],
  );

  // ProfileMenuPortal helper for rendering outside sidebar
  const renderProfileMenu = () => {
    if (!isHydrated || !profileMenuOpen) return null;

    const menuWidthPx = 288; // w-72
    const gutterPx = 12;
    const preferredCenterX =
      profileMenuPosition.left + (sidebarCollapsed ? 160 : 75);
    const minCenterX = gutterPx + menuWidthPx / 2;
    const maxCenterX =
      (typeof window !== "undefined" ? window.innerWidth : preferredCenterX) -
      gutterPx -
      menuWidthPx / 2;
    const clampedCenterX = Math.min(
      Math.max(preferredCenterX, minCenterX),
      maxCenterX,
    );

    return createPortal(
      <div
        ref={profileMenuRef}
        className="fixed z-[10000] w-72 bg-[#1F1F1F] rounded-xl border border-[#2a2a2a] flex flex-col transition-all duration-200 ease-in-out"
        style={{
          left: clampedCenterX,
          bottom: profileMenuPosition.bottom,
          transform: "translateX(-50%)",
          opacity: profileMenuOpen ? 1 : 0,
          visibility: profileMenuOpen ? "visible" : "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* User Info Header */}
        <div className="px-4 py-3 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0"
              style={{ backgroundColor: getAvatarColor() }}
            >
              {getUserInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-sm font-medium truncate">
                {getDisplayName()}
              </div>
              <div className="text-gray-400 text-xs mt-0.5 truncate">
                {userEmail}
              </div>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="py-2">
          <button
            data-upgrade-button="true"
            className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();

              setProfileMenuOpen(false);
              // Only open pricing modal, don't trigger any other modals
              setShowPricingModal(true);
            }}
            aria-label={showUpgradeButton ? "Upgrade plan" : "View plans"}
          >
            <Sparkle size={18} className="text-white flex-shrink-0" />
            <span>{showUpgradeButton ? "Upgrade plan" : "View plans"}</span>
          </button>

          <button
            className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left"
            onClick={() => {
              setProfileMenuOpen(false);
              onOpenPromptBuilder();
            }}
          >
            <FiZap size={18} className="text-white flex-shrink-0" />
            <span>Prompt builder</span>
          </button>

          <button
            className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left"
            onClick={() => {
              setProfileMenuOpen(false);
              if (typeof window !== "undefined") {
                window.open("https://discord.gg/dH9ETzQrbJ", "_blank", "noopener,noreferrer");
              }
            }}
          >
            <RxDiscordLogo size={18} className="text-[#5865F2] flex-shrink-0" />
            <span>Community</span>
            <span className="ml-auto rounded-full bg-[#5865F2] px-2 py-0.5 text-[10px] leading-none text-white">
              New
            </span>
          </button>

          {/* Separator */}
          <div className="h-px bg-[#2a2a2a] my-1"></div>

          <button
            className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left"
            onClick={() => {

              setProfileMenuOpen(false);
              setSettingsOpen(true);
            }}
          >
            <FiSettings size={18} className="text-white flex-shrink-0" />
            <span>Setting</span>
          </button>

          {/* Help Menu */}
          <div className="relative">
            <button
              className={`flex items-center justify-between w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left ${helpMenuOpen ? "bg-[#2F2F2F]" : ""
                }`}
              onClick={() => {
                if (helpMenuOpen) {
                  setHelpMenuOpen(false);
                } else {
                  setLearnMenuOpen(false);
                  setComplianceMenuOpen(false);
                  setConnectMenuOpen(false);
                  setHelpMenuOpen(true);
                }
              }}
            >
              <div className="flex items-center gap-3">
                <HeartHandshake
                  size={18}
                  className="text-white flex-shrink-0"
                />
                <span>Help</span>
              </div>
              <FiChevronRight
                size={16}
                className={`text-gray-400 flex-shrink-0 transition-transform duration-300 ease-in-out ${helpMenuOpen && isMobile ? "rotate-90" : ""
                  }`}
              />
            </button>
            {helpMenuOpen && (
              <div
                className="profile-submenu absolute left-full bottom-0 ml-2 w-56 bg-[#1F1F1F] rounded-xl border border-[#2a2a2a] z-[10001] py-2"
                style={
                  isMobile
                    ? {
                      position: "relative",
                      left: 0,
                      top: 5,
                      marginLeft: 0,
                      marginTop: "0.5rem",
                      width: "100%",
                    }
                    : {}
                }
              >

                <a
                  href={ROUTES.TERMS_OF_SERVICE}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (isMobile) setSidebarOpen(false);
                    else setSidebarCollapsed(true);
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                >
                  <FileText size={18} className="text-white flex-shrink-0" />
                  <span>Terms and Conditions</span>
                </a>
                <a
                  href={ROUTES.PRIVACY}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (isMobile) setSidebarOpen(false);
                    else setSidebarCollapsed(true);
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                >
                  <Shield size={18} className="text-white flex-shrink-0" />
                  <span>Privacy policy</span>
                </a>
                <a
                  href={ROUTES.REFUND}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (isMobile) setSidebarOpen(false);
                    else setSidebarCollapsed(true);
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 w-full text-white hover:bg-[#2F2F2F] transition text-sm text-left"
                >
                  <ClipboardCopy
                    size={18}
                    className="text-white flex-shrink-0"
                  />
                  <span>Refund policy</span>
                </a>

              </div>
            )}
          </div>

          <button
            className="flex items-center gap-3 w-full px-4 py-2.5 text-white hover:bg-[#2F2F2F] transition-all duration-200 text-sm font-medium text-left"
            onClick={async () => {

              setProfileMenuOpen(false);
              // Handle logout comprehensively
              try {
                if (typeof window !== "undefined") {
                  // Clear localStorage completely
                  localStorage.removeItem("userEmail");
                  localStorage.removeItem("packageType");
                  localStorage.removeItem("chatUserId");
                  localStorage.clear();

                  // Clear session storage
                  sessionStorage.clear();

                  // Call the logout API to clear server-side session and cookies
                  await fetch("/api/auth/logout", {
                    method: "POST",
                    credentials: "include", // Ensure cookies are sent
                  });

                  // Clear cookies manually for all possible domain/path combinations
                  const domains = [
                    "localhost",
                    ".localhost",
                    "pinegen.ai",
                    ".pinegen.ai",
                  ];
                  const paths = ["/", "/app"];

                  domains.forEach((domain) => {
                    paths.forEach((path) => {
                      // Try with domain
                      if (domain !== "localhost") {
                        document.cookie = `auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}; domain=${domain}`;
                      }
                      // Try without domain (for current host)
                      document.cookie = `auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}`;
                    });
                  });

                  // Force a hard redirect to login page to clear any cached state
                  window.location.href = ROUTES.LOGIN;
                }
              } catch (err) {
                console.error("Logout error:", err);
                // Clear state even if there's an error
                if (typeof window !== "undefined") {
                  localStorage.clear();
                  sessionStorage.clear();

                  // Clear cookies manually
                  document.cookie =
                    "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
                  document.cookie =
                    "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=localhost";
                  document.cookie =
                    "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.pinegen.ai";

                  // Force redirect
                  window.location.href = ROUTES.LOGIN;
                }
              }
            }}
          >
            <LogOut size={18} className="text-white flex-shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </div>,
      document.body,
    );
  };

  // Don't render until hydrated to prevent SSR mismatch
  if (!isHydrated) {
    return null;
  }

  return (
    <>
      {/* Profile Menu Portal */}
      {renderProfileMenu()}

      {/* Mobile Overlay */}
      {sidebarOpen && isMobile && (
        <div
          className="fixed inset-0 z-[99] bg-black opacity-50 sidebar:hidden"
          onClick={handleOverlayClick}
          data-overlay="true"
          style={{
            touchAction: "none",
            WebkitTouchCallout: "none",
            WebkitUserSelect: "none",
            userSelect: "none",
          }}
        />
      )}

      {/* Sidebar */}
      {!(isChatStarted && sidebarCollapsed && !sidebarOpen) && (
        <aside
          className={`sidebar-stable absolute top-0 left-0 ${sidebarCollapsed ? "w-16" : "w-[244px]"
            } bg-[#15191f] text-white flex flex-col z-[100] transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
            } sidebar:translate-x-0 sidebar:static sidebar:block md:translate-x-0 md:static md:block lg:translate-x-0 lg:static lg:block border-r border-[#1f242d] sidebar:z-auto md:z-auto lg:z-auto`}
          style={{
            height: isMobile ? "100dvh" : "100vh",
            minHeight: isMobile ? "100dvh" : "100vh",
            maxHeight: isMobile ? "100dvh" : "100vh",
            touchAction: "auto",
            WebkitOverflowScrolling: "touch",
            contain: "layout style paint",
          }}
        >
          {sidebarCollapsed ? (
            /* Collapsed Sidebar - Icon Buttons */
            <div className="flex flex-col flex-1 h-full overflow-hidden">
              {/* Top Section: Logo */}
              <div className="flex-shrink-0 px-3 py-3.5">
                <div className="flex justify-center">
                  <div
                    className="cursor-pointer relative group"
                    onClick={() => {
                      setShowTooltip(false);
                      goToRegionalHome();
                    }}
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                    aria-label="Go to home"
                    style={{
                      touchAction: "manipulation",
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <img
                      src="/logo-icon-transparent.png"
                      alt="PineGen AI"
                      className="w-6 h-6 hover:scale-110 transition-all duration-200 group-hover:opacity-0"
                    />
                    <PanelLeft
                      className="w-5 h-5 absolute inset-0 m-auto opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[#9ca3af] group-hover:text-white"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowTooltip(false);
                        setSidebarCollapsed(false);
                      }}
                      aria-hidden
                    />
                  </div>
                </div>
              </div>

              {/* Middle Section: Icon Buttons */}
              <div className="flex-1 flex flex-col items-center px-2 py-2 space-y-2">
                <div className="w-full">
                  <button
                    onClick={() => {
                      if (isProFeatureLocked) {
                        setThreadLimitModalPlan?.(
                          normalizedPackageType as
                          | "pro"
                          | "business"
                          | "enterprise"
                          | "hobby"
                          | "free",
                        );
                        setShowUpgradeModal?.(true);
                        return;
                      }
                      handleNewChat();
                    }}
                    className="w-full flex items-center justify-center p-2.5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white transition-all duration-200 relative"
                    aria-label="New strategy"
                    title={isProFeatureLocked ? "Pro feature" : "New strategy"}
                    style={{
                      touchAction: "manipulation",
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <FiPlus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>

                <div className="w-full">
                  <button
                    onClick={() => {
                      setSidebarCollapsed(false);
                      setTimeout(() => {
                        setIsSearchOpen(true);
                        searchInputRef.current?.focus();
                      }, 100);
                    }}
                    className="w-full flex items-center justify-center p-2.5 text-[#8e95a2] hover:text-white hover:bg-[#1b1f27] rounded-[10px] transition-all duration-200"
                    aria-label="Search strategies"
                    style={{
                      touchAction: "manipulation",
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <FiSearch className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Section: User Profile Area */}
              <div className="flex-shrink-0 border-t border-[#1f242d] px-2 py-3">
                <button
                  ref={profileButtonRef}
                  onClick={handleProfileMenuClick}
                  className="w-full flex flex-col items-center justify-center p-1.5 text-[#8e95a2] hover:text-white transition-all duration-200"
                  aria-label="My account"
                  style={{
                    touchAction: "manipulation",
                    WebkitTapHighlightColor: "transparent",
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs"
                    style={{ backgroundColor: getAvatarColor() }}
                  >
                    {getUserInitials()}
                  </div>
                </button>
              </div>
            </div>
          ) : (
            /* Expanded Sidebar - Exact Reference Design */
            <div className="flex flex-col flex-1 h-full overflow-hidden">
              {/* Top Section: Header, + New strategy button, and Search box */}
              <div className="flex-shrink-0 bg-[#15191f]">
                {/* Logo and Toggle Row */}
                <div className="flex items-center justify-between px-3.5 pt-3.5 pb-3">
                  <button
                    type="button"
                    onClick={goToRegionalHome}
                    className="flex items-center gap-2 text-left focus:outline-none group"
                  >
                    <img
                      src="/logo-icon-transparent.png"
                      alt="PineGen AI"
                      className="w-5 h-5 object-contain"
                    />
                    <span className="text-[15px] font-semibold text-white tracking-tight">
                      PineGen
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {/* Sidebar Toggle Button - Desktop */}
                    <div
                      className="hidden sidebar:block relative"
                      onMouseEnter={() => setShowSidebarTooltip(true)}
                      onMouseLeave={() => setShowSidebarTooltip(false)}
                    >
                      <button
                        type="button"
                        className="w-7 h-7 rounded-[7px] border border-[#262b35] bg-[#181c23] hover:bg-[#222731] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors duration-150"
                        onClick={() => {
                          setShowSidebarTooltip(false);
                          setSidebarCollapsed(!sidebarCollapsed);
                        }}
                        aria-label="Toggle sidebar"
                        style={{
                          touchAction: "manipulation",
                          WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        <PanelLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {/* Close Sidebar Button - Only show on mobile/tablet */}
                    <button
                      type="button"
                      className="sidebar:hidden w-7 h-7 rounded-[7px] border border-[#262b35] bg-[#181c23] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors duration-150"
                      onClick={() => setSidebarOpen(false)}
                      aria-label="Close sidebar"
                      style={{
                        touchAction: "manipulation",
                        WebkitTapHighlightColor: "transparent",
                      }}
                    >
                      <FiX className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* + New strategy & Search strategies */}
                <div className="px-3 pb-2 space-y-2.5">
                  <button
                    id="new-chat-btn"
                    type="button"
                    onClick={() => {
                      if (isProFeatureLocked) {
                        setThreadLimitModalPlan?.(
                          normalizedPackageType as
                          | "pro"
                          | "business"
                          | "enterprise"
                          | "hobby"
                          | "free",
                        );
                        setShowUpgradeModal?.(true);
                        return;
                      }
                      handleNewChat();
                    }}
                    className="flex items-center justify-center gap-2 w-full bg-[#3d7bff] hover:bg-[#326ee8] text-white rounded-[10px] px-4 py-2.5 transition-all duration-150 text-[13px] font-semibold shadow-sm"
                    title={isProFeatureLocked ? "Pro feature" : "New strategy"}
                    style={{
                      touchAction: "manipulation",
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <FiPlus className="w-4 h-4 stroke-[2.5]" />
                    <span>New strategy</span>
                  </button>

                  {/* Always-visible Search strategies input */}
                  <div className="relative flex items-center h-9 rounded-[9px] bg-[#1b1d24] border border-[#252932] focus-within:border-[#3d7bff]/60 transition-colors">
                    <FiSearch className="ml-3 w-3.5 h-3.5 text-[#6b7280] flex-shrink-0 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onFocus={() => {
                        setIsSearchFocused(true);
                        setIsSearchOpen(true);
                      }}
                      onBlur={() => setIsSearchFocused(false)}
                      placeholder="Search strategies"
                      className="w-full h-full bg-transparent pl-2.5 pr-12 text-[12.5px] text-white placeholder-[#6b7280] focus:outline-none"
                      style={{
                        touchAction: "manipulation",
                        WebkitTapHighlightColor: "transparent",
                      }}
                      aria-label="Search strategies"
                    />
                    {searchTerm ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          setIsSearchOpen(false);
                          setIsSearchFocused(false);
                        }}
                        className="absolute right-2.5 p-1 text-[#6b7280] hover:text-white transition-colors"
                        aria-label="Close search"
                      >
                        <FiX className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="absolute right-3 text-[11px] font-mono text-[#6b7280] pointer-events-none select-none">
                        Ctrl K
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Middle Section: Scrollable Grouped Chat Threads Area */}
              <div
                className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-1 scrollbar-thin scrollbar-thumb-[#252932] scrollbar-track-transparent"
                style={{ WebkitOverflowScrolling: "touch", minHeight: 0 }}
              >
                <AnimatePresence mode="wait">
                  {loadingThreads ? (
                    <motion.div
                      key="skeleton"
                      className="space-y-3 pt-2 px-1"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {[...Array(5)].map((_, index) => (
                        <div key={index} className="space-y-1.5 py-1 animate-pulse">
                          <div
                            className="h-3.5 bg-[#222731] rounded"
                            style={{ width: `${65 + (index % 3) * 10}%` }}
                          />
                          <div className="h-2.5 w-24 bg-[#1c2029] rounded" />
                        </div>
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="chats"
                      className="space-y-3 pb-2"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    >
                      {filteredChats.length === 0 && searchTerm ? (
                        <div className="text-center py-8 text-[#6b7280] text-xs">
                          No strategies found matching &ldquo;{searchTerm}&rdquo;
                        </div>
                      ) : (
                        groupedChats.map((group) => (
                          <div key={group.label} className="space-y-0.5">
                            <div className="px-1.5 pt-2.5 pb-1 text-[10px] font-mono uppercase tracking-[0.08em] text-[#6b7280] select-none">
                              {group.label}
                            </div>
                            {group.items.map((chat, index) => {
                              const subtitle = getThreadSubtitle(chat, group.label);
                              const isActive = activeChatId === chat.threadId;
                              return (
                                <div
                                  key={chat.threadId || chat.id}
                                  className="relative group"
                                >
                                  <button
                                    type="button"
                                    className={`w-full flex items-start justify-between text-left px-2 py-2 rounded-[9px] transition-colors duration-150 ${isActive
                                        ? "bg-[#1e232d] text-white"
                                        : "bg-transparent text-[#e5e7eb] hover:bg-[#1a1e27]"
                                      }`}
                                    onClick={() => {
                                      handleSelectChat(chat.threadId);
                                      if (isMobile) {
                                        setSidebarOpen(false);
                                      } else {
                                        setSidebarCollapsed(true);
                                      }
                                    }}
                                    style={{
                                      touchAction: "manipulation",
                                      WebkitTapHighlightColor: "transparent",
                                    }}
                                  >
                                    <div className="min-w-0 flex-1 pr-2">
                                      {renamingId === chat.id ? (
                                        <input
                                          className="bg-transparent border-b border-[#3d7bff] text-white text-[13px] px-1 w-full outline-none"
                                          value={renameValue}
                                          onChange={(e) =>
                                            setRenameValue(e.target.value)
                                          }
                                          onFocus={(e) => e.currentTarget.select()}
                                          onClick={(e) => e.stopPropagation()}
                                          onBlur={() => safeHandleRename(chat.id)}
                                          onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                              e.preventDefault();
                                              safeHandleRename(chat.id);
                                            } else if (e.key === "Escape") {
                                              e.preventDefault();
                                              isSubmittingRenameRef.current = true;
                                              setRenamingId(null);
                                              setRenameValue("");
                                              setTimeout(() => {
                                                isSubmittingRenameRef.current = false;
                                              }, 150);
                                            } else if (
                                              (e.ctrlKey || e.metaKey) &&
                                              (e.key === "a" || e.key === "A")
                                            ) {
                                              e.preventDefault();
                                              e.currentTarget.select();
                                            }
                                          }}
                                          autoFocus
                                        />
                                      ) : (
                                        <>
                                          <div className="truncate text-[13px] font-medium text-[#e5e7eb] leading-snug">
                                            {chat.title}
                                          </div>
                                          <div className="mt-0.5 text-[11px] font-mono text-[#6b7280] flex items-center gap-1 truncate">
                                            <span>{subtitle.prefix}</span>
                                            {subtitle.pnlText && (
                                              <>
                                                <span>·</span>
                                                <span
                                                  className={
                                                    subtitle.isPositive
                                                      ? "text-[#3cd593]"
                                                      : "text-[#ef4444]"
                                                  }
                                                >
                                                  {subtitle.pnlText}
                                                </span>
                                              </>
                                            )}
                                          </div>
                                        </>
                                      )}
                                    </div>
                                    <div
                                      className="opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-1 hover:bg-[#262b36] rounded flex-shrink-0 mt-0.5"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuOpenId(
                                          menuOpenId === chat.id ? null : chat.id,
                                        );
                                      }}
                                    >
                                      <FiMoreHorizontal
                                        size={15}
                                        className="text-[#8e95a2]"
                                      />
                                    </div>
                                  </button>

                                  {/* Dropdown menu */}
                                  {menuOpenId === chat.id && (
                                    <div
                                      ref={dropdownRef}
                                      className={`absolute right-0 z-50 bg-[#1b1f27] border border-[#2a303c] rounded-xl py-1.5 px-2 min-w-[150px] shadow-xl ${index < 2 ? "top-11" : "bottom-full mb-1"
                                        }`}
                                    >
                                      <button
                                        type="button"
                                        className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-white hover:bg-[#262b36] rounded-md transition-colors duration-150"
                                        onClick={() => {
                                          setRenamingId(chat.id);
                                          setRenameValue(chat.title);
                                          setMenuOpenId(null);
                                        }}
                                        disabled={!chat.threadId}
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Rename</span>
                                      </button>

                                      <button
                                        type="button"
                                        className={`flex items-center justify-between gap-2 w-full px-3 py-1.5 text-xs rounded-md transition-colors duration-150 text-left ${isProFeatureLocked
                                            ? "text-[#AFA6A6] cursor-not-allowed"
                                            : "text-red-400 hover:bg-[#262b36]"
                                          }`}
                                        onClick={() => {
                                          if (isProFeatureLocked) {
                                            setThreadLimitModalPlan?.(
                                              normalizedPackageType as
                                              | "pro"
                                              | "business"
                                              | "enterprise"
                                              | "hobby"
                                              | "free",
                                            );
                                            setShowUpgradeModal?.(true);
                                            setMenuOpenId(null);
                                            return;
                                          }
                                          if (chat.threadId) {
                                            setDeleteTargetId(chat.id);
                                            setShowDeleteModal(true);
                                          }
                                          setMenuOpenId(null);
                                        }}
                                        disabled={!isProFeatureLocked && !chat.threadId}
                                        title={
                                          isProFeatureLocked
                                            ? "Pro feature"
                                            : "Delete"
                                        }
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <RiDeleteBin6Line
                                            className={`w-3.5 h-3.5 flex-shrink-0 ${isProFeatureLocked
                                                ? "text-[#AFA6A6]"
                                                : "text-red-400"
                                              }`}
                                          />
                                          <span>Delete</span>
                                        </span>
                                        {isProFeatureLocked && (
                                          <ProTag delayMs={0} className="flex-shrink-0" />
                                        )}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bottom Section: Credits & Threads Card + User Profile Footer */}
              <div className="flex-shrink-0 bg-[#15191f] px-3 pt-2 pb-3 space-y-3">
                {/* Credits left & Threads Card */}
                <div className="rounded-[12px] bg-[#1b1d24] border border-[#252932] px-3.5 py-2.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-[#8e95a2]">Credits left</span>
                    <span className="font-mono text-[#8e95a2]">
                      {isUnlimitedCredits ? (
                        <span className="text-white font-semibold">Unlimited</span>
                      ) : (
                        <>
                          <span className="text-white font-semibold">
                            [{displayRemainingCredits.toFixed(2)}]
                          </span>{" "}
                          / {Number.isInteger(displayTotalCredits) ? displayTotalCredits : displayTotalCredits.toFixed(2)}
                        </>
                      )}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#2a2e36] rounded-full overflow-hidden my-2">
                    <div
                      className="h-full bg-[#3d7bff] rounded-full transition-all duration-300"
                      style={{ width: `${creditsPercent}%` }}
                    />
                  </div>
                  <div className="text-[11.5px] text-[#8e95a2]">
                    Threads {displayThreadCount} /{" "}
                    {isUnlimitedThreads ? "Unlimited" : displayThreadLimit}
                  </div>
                </div>

                {/* User Profile Row */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    ref={profileButtonRef}
                    type="button"
                    className="flex items-center gap-2.5 flex-1 text-left bg-transparent hover:bg-[#1b1f27] rounded-lg px-1.5 py-1 transition-all duration-150 focus:outline-none group min-w-0"
                    onClick={handleProfileMenuClick}
                    tabIndex={0}
                    aria-label="Open profile menu"
                    style={{
                      touchAction: "manipulation",
                      WebkitTapHighlightColor: "transparent",
                    }}
                  >
                    <div
                      ref={profileAnchorRef}
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold text-xs"
                      style={{ backgroundColor: getAvatarColor() }}
                    >
                      {getUserInitials()}
                    </div>
                    <div className="flex-1 min-w-0">
                      {(profileName || userEmail) && (
                        <div className="truncate">
                          <span
                            className="block truncate text-[12.5px] font-medium text-white leading-tight"
                            title={profileName || userEmail.split("@")[0]}
                          >
                            {getDisplayName()}
                          </span>
                          <span className="text-[11px] block truncate text-[#3d7bff] font-medium leading-tight mt-0.5">
                            {packageType
                              ? packageType.charAt(0).toUpperCase() +
                              packageType.slice(1)
                              : "Business"}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>

                  {showUpgradeButton && (
                    <button
                      data-upgrade-button="true"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setShowPricingModal(true);
                      }}
                      className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-[#23345c] hover:bg-[#2c4170] text-white transition-all duration-150 flex-shrink-0"
                      aria-label="Upgrade plan"
                    >
                      Upgrade
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
