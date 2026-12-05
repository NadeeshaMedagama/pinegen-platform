"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  FiSearch,
  FiPlus,
  FiMoreHorizontal,
  FiEdit2,
  FiTrash2,
  FiX,
  FiSettings,
  FiZap,
  FiHelpCircle,
  FiLogOut,
} from "react-icons/fi";
import { Sparkle, PanelLeft } from "lucide-react";
import { RxDiscordLogo } from "react-icons/rx";
import { useUIStore } from "@/app/app/stores/uiStore";
import { ProTag } from "@/app/components/ProTag";
import {
  getAvailablePricingPlansDetails,
  getPricingPlanEntry,
} from "@/app/lib/centralizedPricingPlans";
import { generateStrategyShortName } from "../utils/strategyNaming";
import {
  formatRelativeTime,
  getFallbackMarketDetail,
  getDeterministicStrategyPnl,
} from "../utils/strategySubtitle";

export interface StrategySubtitleInfo {
  prefix: string;
  version?: string;
  detail?: string;
  pnl?: string | null;
  isPositive?: boolean;
  timeStr?: string;
}

interface ChatItem {
  id: string;
  threadId: string;
  title: string;
  createdAt?: string;
  lastMessageAt?: string;
  messages?: any[];
}

interface StrategyDrawerProps {
  isOpen: boolean;
  onClose?: () => void;
  chats: ChatItem[];
  activeChatId: string;
  handleSelectChat: (chatId: string) => void;
  handleNewChat: () => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  renamingId: string | null;
  renameValue: string;
  setRenameValue: (val: string) => void;
  setRenamingId: (id: string | null) => void;
  handleRenameChat: (chatId: string) => void;
  setDeleteTargetId: (id: string) => void;
  setShowDeleteModal: (show: boolean) => void;
  getStrategySubtitle: (chat: ChatItem) => StrategySubtitleInfo;
  isMobile?: boolean;
  userEmail?: string;
  profileName?: string;
  packageType?: string;
  billingType?: "monthly" | "yearly" | null;
  remainingCredits?: number;
  totalAvailableCredits?: number;
  currentThreadCount?: number;
  threadLimit?: number;
  onOpenPricing?: () => void;
  onOpenSettings?: () => void;
  onOpenPromptBuilder?: () => void;
  onOpenSupport?: () => void;
  onLogout?: () => void;
  loadingThreads?: boolean;
  setThreadLimitModalPlan?: (
    plan: "pro" | "business" | "enterprise" | "hobby" | "free" | "delete" | null
  ) => void;
}

export const StrategyDrawer: React.FC<StrategyDrawerProps> = ({
  isOpen,
  onClose,
  chats,
  activeChatId,
  handleSelectChat,
  handleNewChat,
  searchTerm,
  setSearchTerm,
  searchInputRef,
  renamingId,
  renameValue,
  setRenameValue,
  setRenamingId,
  handleRenameChat,
  setDeleteTargetId,
  setShowDeleteModal,
  getStrategySubtitle,
  isMobile = false,
  userEmail = "",
  profileName = "",
  packageType = "",
  billingType = null,
  remainingCredits,
  totalAvailableCredits,
  currentThreadCount,
  threadLimit,
  onOpenPricing,
  onOpenSettings,
  onOpenPromptBuilder,
  onOpenSupport,
  onLogout,
  loadingThreads = false,
  setThreadLimitModalPlan,
}) => {
  const { setShowUpgradeModal, setUpgradeModalSource } = useUIStore();
  const normalizedPackageType = (packageType || "hobby").trim().toLowerCase();
  const canUseProThreadActions = ["pro", "business", "enterprise", "test"].includes(
    normalizedPackageType,
  );
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [footerProfileMenuOpen, setFooterProfileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const footerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchInputRef]);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  // Close context menu and footer profile menu on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (activeMenuId && !target.closest("[data-strategy-menu]")) {
        setActiveMenuId(null);
      }
      if (
        footerProfileMenuOpen &&
        footerMenuRef.current &&
        !footerMenuRef.current.contains(target)
      ) {
        setFooterProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [activeMenuId, footerProfileMenuOpen]);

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

  const displayName = useMemo(() => {
    if (profileName && profileName.trim()) {
      const trimmed = profileName.trim();
      return trimmed.length > 15 ? `${trimmed.substring(0, 15)}..` : trimmed;
    }
    const emailPrefix = (userEmail || "").split("@")[0];
    return emailPrefix.length > 15
      ? `${emailPrefix.substring(0, 15)}..`
      : emailPrefix;
  }, [profileName, userEmail]);

  const userInitials = useMemo(() => {
    if (profileName && profileName.trim()) {
      const parts = profileName.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return profileName.trim().substring(0, 2).toUpperCase();
    }
    const emailPrefix = (userEmail || "BU").split("@")[0];
    return emailPrefix.length >= 2
      ? emailPrefix.substring(0, 2).toUpperCase()
      : emailPrefix.toUpperCase() || "BU";
  }, [profileName, userEmail]);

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


  // Filter chats by search term (memoized for performance)
  const filteredChats = useMemo(() => {
    if (!searchTerm.trim()) return chats;
    const term = searchTerm.toLowerCase().trim();
    return chats.filter((c) => c.title.toLowerCase().includes(term));
  }, [chats, searchTerm]);

  // Group by date (memoized for fast rendering)
  const groups = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOf7Days = startOfToday - 6 * 86400000;

    const grps: { label: string; chats: ChatItem[] }[] = [];
    const todayChats: ChatItem[] = [];
    const yesterdayChats: ChatItem[] = [];
    const last7DaysChats: ChatItem[] = [];
    const olderChats: ChatItem[] = [];

    for (const chat of filteredChats) {
      const raw = chat.lastMessageAt || chat.createdAt;
      const time = raw ? new Date(raw).getTime() : 0;
      if (time >= startOfToday) {
        todayChats.push(chat);
      } else if (time >= startOfYesterday) {
        yesterdayChats.push(chat);
      } else if (time >= startOf7Days) {
        last7DaysChats.push(chat);
      } else {
        olderChats.push(chat);
      }
    }

    if (todayChats.length > 0) grps.push({ label: "Today", chats: todayChats });
    if (yesterdayChats.length > 0)
      grps.push({ label: "Yesterday", chats: yesterdayChats });
    if (last7DaysChats.length > 0)
      grps.push({ label: "Previous 7 days", chats: last7DaysChats });
    if (olderChats.length > 0) grps.push({ label: "Older", chats: olderChats });

    return grps;
  }, [filteredChats]);

  return (
    <div
      className={`sidebar-stable flex flex-col bg-[#0f1014] border-r border-[#1e2028] h-full min-h-0 flex-shrink-0 z-30 select-none shadow-2xl ${isMobile ? "w-full max-w-[300px]" : "w-[280px]"
        }`}
    >
      {/* Top Header: PineGen Logo + Title and Close Button */}
      <div className="h-[48px] px-3.5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <img
            src="/logo-icon-transparent.png"
            alt="PineGen"
            className="w-5 h-5 object-contain"
          />
          <span className="text-[15px] font-semibold text-white tracking-tight">
            PineGen
          </span>
        </div>
        <button
          type="button"
          onClick={() => onClose?.()}
          className="w-7 h-7 rounded-[7px] border border-[#22252e] bg-[#121318] hover:bg-[#191b22] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors duration-150"
          aria-label="Close sidebar"
          title="Close sidebar"
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* + New chat button & Search Button Row */}
      <div className="px-3 pt-0.5 pb-2 flex-shrink-0 space-y-2">
        <div className="flex items-center gap-2">
          <button
            id="new-chat-btn"
            type="button"
            onClick={() => {
              handleNewChat();
              onClose?.();
            }}
            className="flex items-center gap-1.5 flex-1 bg-[#121318] hover:bg-[#191b22] border border-[#22252e] text-[#c4c7cf] hover:text-white rounded-[9px] px-3 py-2 transition-all duration-150 text-[13px] font-normal text-left"
          >
            <FiPlus className="w-3.5 h-3.5 stroke-[2]" />
            <span>New chat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  setTimeout(() => searchInputRef.current?.focus(), 20);
                } else {
                  setSearchTerm("");
                }
                return next;
              });
            }}
            className="w-9 h-9 rounded-[9px] bg-[#121318] hover:bg-[#191b22] border border-[#22252e] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors flex-shrink-0"
            aria-label="Search strategies"
            title="Search strategies (⌘K)"
          >
            <FiSearch className="w-3.5 h-3.5" />
          </button>
        </div>

        {(isSearchOpen || Boolean(searchTerm)) && (
          <div className="relative flex items-center px-2.5 py-1.5 rounded-[8px] bg-[#121318] border border-[#22252e] focus-within:border-[#3b82f6] transition-colors">
            <FiSearch className="w-3.5 h-3.5 text-[#6b7280] mr-2 flex-shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search chats..."
              className="bg-transparent text-[12px] text-white placeholder-[#5a6275] focus:outline-none w-full"
            />
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setIsSearchOpen(false);
              }}
              className="text-[#6b7280] hover:text-white transition-colors ml-1"
              aria-label="Clear search"
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Strategy List grouped by date */}
      <div
        className="flex-1 min-h-0 overflow-y-auto px-2.5 py-1 space-y-3 overscroll-contain"
        style={{
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-y",
        }}
      >
        {loadingThreads && chats.length === 0 ? (
          <div className="space-y-1.5 px-1 pt-1 animate-pulse">
            <div className="h-2.5 bg-[#1e2028] rounded w-14 mb-2" />
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="px-2.5 py-2 rounded-[8px] bg-[#15171e]/60"
              >
                <div className="h-3 bg-[#232630] rounded w-[75%]" />
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-[#6b7280]">
            {searchTerm ? `No chats match "${searchTerm}"` : "No chats yet"}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-0.5">
              <div className="text-[11.5px] font-normal text-[#6b7280] px-2.5 pt-2 pb-1 select-none">
                {group.label}
              </div>

              {group.chats.map((chat) => {
                const isActive = chat.id === activeChatId;
                const isRenaming = renamingId === chat.id;
                const isMenuOpen = activeMenuId === chat.id;

                const title =
                  chat.title && chat.title !== "New Chat"
                    ? generateStrategyShortName(chat.title)
                    : "Untitled strategy";

                return (
                  <div
                    key={chat.id}
                    className="relative group"
                    data-strategy-menu={isMenuOpen ? "true" : undefined}
                  >
                    {isRenaming ? (
                      <div className="px-2.5 py-1.5 rounded-[8px] bg-[#16181f] border border-[#3b82f6]">
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleRenameChat(chat.id);
                            } else if (e.key === "Escape") {
                              setRenamingId(null);
                            }
                          }}
                          onBlur={() => handleRenameChat(chat.id)}
                          className="w-full bg-transparent text-[13px] text-white focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          handleSelectChat(chat.id);
                          onClose?.();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectChat(chat.id);
                            onClose?.();
                          }
                        }}
                        className={`w-full px-2.5 py-2 rounded-[8px] text-left cursor-pointer transition-colors touch-manipulation select-none flex items-center justify-between gap-2 min-w-0 ${isActive
                          ? "bg-[#1c1e24] text-white"
                          : "bg-transparent hover:bg-[#16181d] text-[#9ca3af] hover:text-[#e4e4e7]"
                          }`}
                      >
                        <div
                          className={`text-[13px] truncate leading-snug ${isActive
                            ? "font-medium text-white"
                            : "font-normal"
                            }`}
                        >
                          {title}
                        </div>

                        <div className="relative flex items-center justify-end flex-shrink-0">
                          {/* Three dots action button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId((prev) =>
                                prev === chat.id ? null : chat.id,
                              );
                            }}
                            className={`rounded-[5px] items-center justify-center transition-colors ${isMobile
                              ? "flex h-5 w-5 text-[#9ca3af] active:bg-[#2a2d36] active:text-white"
                              : isMenuOpen
                                ? "flex h-5 w-5 text-white bg-[#2a2d36]"
                                : "hidden group-hover:flex h-5 w-5 text-[#9ca3af] hover:text-white hover:bg-[#2a2d36]"
                              }`}
                            title="Chat options"
                            aria-label="Strategy options"
                          >
                            <FiMoreHorizontal className="w-3.5 h-3.5" />
                          </button>

                          {/* Context popover menu */}
                          {isMenuOpen && (
                            <div className="absolute right-0 top-full mt-1 w-36 rounded-[8px] bg-[#171b23] border border-[#262c38] shadow-2xl py-1 z-50">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  setRenamingId(chat.id);
                                  setRenameValue(chat.title);
                                }}
                                className="w-full px-3 py-1.5 text-left text-[11.5px] text-[#c4c9d4] hover:bg-[#1f2532] hover:text-white flex items-center gap-2 transition-colors"
                              >
                                <FiEdit2 className="w-3 h-3 text-[#8e95a2]" />
                                <span>Rename</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  if (!canUseProThreadActions) {
                                    setUpgradeModalSource("delete");
                                    setThreadLimitModalPlan?.("delete");
                                    setShowUpgradeModal(true);
                                    return;
                                  }
                                  setDeleteTargetId(chat.id);
                                  setShowDeleteModal(true);
                                }}
                                className={`w-full px-3 py-1.5 text-left text-[11.5px] flex items-center justify-between gap-2 transition-colors ${!canUseProThreadActions
                                  ? "text-[#8e95a2] hover:bg-[#1f2532] cursor-not-allowed"
                                  : "text-[#f87171] hover:bg-[#261b1f]"
                                  }`}
                                title={!canUseProThreadActions ? "Pro feature" : "Delete"}
                              >
                                <span className="flex items-center gap-2">
                                  <FiTrash2 className={`w-3 h-3 ${!canUseProThreadActions ? "text-[#8e95a2]" : "text-[#f87171]"}`} />
                                  <span>Delete</span>
                                </span>
                                {!canUseProThreadActions && (
                                  <ProTag delayMs={0} className="flex-shrink-0" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Bottom Section: Compact Credits/Chats Summary + User Profile Footer */}
      <div
        ref={footerMenuRef}
        className="flex-shrink-0 px-3 pt-2 pb-3 space-y-2 relative"
      >
        {/* Profile Menu Popover anchored above footer */}
        {footerProfileMenuOpen && (
          <div
            className="absolute left-3 right-3 bottom-full mb-2 rounded-[12px] bg-[#161921] border border-[#262c38] shadow-2xl z-[9999] overflow-hidden select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-[#222733] bg-[#14171f]">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                  style={{ backgroundColor: "#2e4a90" }}
                >
                  {userInitials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-[12.5px] font-semibold truncate leading-tight">
                    {displayName}
                  </div>
                  <div className="text-[#8e95a2] text-[11px] truncate mt-0.5">
                    {userEmail}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onOpenPricing?.();
                  onClose?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-white hover:bg-[#1e232e] transition-colors text-left"
              >
                <Sparkle className="w-4 h-4 text-[#60a5fa] flex-shrink-0" />
                <span>{showUpgradeButton ? "Upgrade plan" : "View plans"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onOpenPromptBuilder?.();
                  onClose?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
              >
                <FiZap className="w-4 h-4 text-[#eab308] flex-shrink-0" />
                <span>Prompt builder</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onClose?.();
                  window.open(
                    "https://discord.gg/dH9ETzQrbJ",
                    "_blank",
                    "noopener,noreferrer",
                  );
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
              >
                <div className="flex items-center gap-2.5">
                  <RxDiscordLogo className="w-4 h-4 text-[#5865F2] flex-shrink-0" />
                  <span>Community</span>
                </div>
                <span className="rounded-full bg-[#5865F2]/20 border border-[#5865F2]/40 px-1.5 py-0.5 text-[9.5px] leading-none text-[#a5b4fc] font-semibold">
                  New
                </span>
              </button>

              <div className="h-px bg-[#202530] my-1" />

              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onOpenSettings?.();
                  onClose?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
              >
                <FiSettings className="w-4 h-4 text-[#8e95a2] flex-shrink-0" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onOpenSupport?.();
                  onClose?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
              >
                <FiHelpCircle className="w-4 h-4 text-[#8e95a2] flex-shrink-0" />
                <span>Help &amp; Support</span>
              </button>

              <div className="h-px bg-[#202530] my-1" />

              <button
                type="button"
                onClick={() => {
                  setFooterProfileMenuOpen(false);
                  onLogout?.();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#f87171] hover:bg-[#28181c] transition-colors text-left"
              >
                <FiLogOut className="w-4 h-4 text-[#f87171] flex-shrink-0" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        )}

        {/* Compact Credits & Chats line */}
        <div className="px-1.5 text-[12px] text-[#6b7280] select-none">
          {isUnlimitedCredits
            ? "Unlimited credits"
            : `${Math.round(displayRemainingCredits)} credits`}{" "}
          · {displayThreadCount} /{" "}
          {isUnlimitedThreads ? "Unlimited" : displayThreadLimit} chats
        </div>

        {/* User Profile Row */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className="flex items-center gap-2.5 flex-1 text-left bg-transparent hover:bg-[#16181d] rounded-lg px-1.5 py-1 transition-all duration-150 focus:outline-none group min-w-0"
            onClick={(e) => {
              e.stopPropagation();
              setFooterProfileMenuOpen((prev) => !prev);
            }}
            aria-label="Open profile menu"
          >
            <div className="w-7 h-7 rounded-full bg-[#1c1f26] border border-[#282c37] flex items-center justify-center flex-shrink-0 text-[#9ca3af] font-semibold text-[11px]">
              {userInitials}
            </div>
            <div className="flex-1 min-w-0">
              {(profileName || userEmail) && (
                <span
                  className="block truncate text-[13px] font-medium text-[#9ca3af] group-hover:text-white leading-tight transition-colors"
                  title={profileName || userEmail?.split("@")[0]}
                >
                  {displayName}
                </span>
              )}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default StrategyDrawer;
