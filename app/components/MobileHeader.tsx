"use client";

import { SquarePen } from "lucide-react";
import React from "react";
import { FiMenu } from "react-icons/fi";
import { ProTag } from "@/app/components/ProTag";

interface MobileHeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  isMobile: boolean;
  onNewChat?: () => void;
  proLocked?: boolean;
  /** When pro locked and user clicks New chat, open Upgrade Plan modal */
  onProLockedClick?: () => void;
  chatTitle?: string;
}

export default function MobileHeader({
  sidebarOpen,
  onToggleSidebar,
  isMobile,
  onNewChat,
  proLocked,
  onProLockedClick,
  chatTitle,
}: MobileHeaderProps) {
  if (!isMobile) return null;

  return (
    <header className="bg-transparent text-white pt-1 pr-2 pl-2 flex items-center justify-between gap-2 md:hidden flex-shrink-0 relative z-50 mobile-header-fallback">
      <button
        id="hamburger-menu-btn"
        className="p-2 hover:bg-[#2F2F2F] rounded-lg transition-all duration-200 flex items-center justify-center flex-shrink-0"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
      >
        <FiMenu className="w-6 h-6 text-white" />
      </button>

      {/* Chat Title in header above conversation */}
      <div className="flex-1 min-w-0 text-center px-2">
        <span className="text-[15px] font-semibold text-white truncate block">
          {chatTitle || "PineGen AI"}
        </span>
      </div>

      {/* New Chat Icon - ChatGPT style */}
      <button
        id="new-chat-btn"
        className={`p-2 rounded-lg transition-all duration-200 flex items-center justify-center flex-shrink-0 relative ${
          proLocked ? "text-[#AFA6A6] cursor-not-allowed" : "hover:bg-[#2F2F2F]"
        }`}
        onClick={() => {
          if (proLocked) {
            onProLockedClick?.();
            return;
          }
          onNewChat?.();
        }}
        aria-label="Start new chat"
        title={proLocked ? "Pro feature" : "New chat"}
      >
        <SquarePen
          className={`w-6 h-6 ${proLocked ? "text-[#AFA6A6]" : "text-white"}`}
        />
      </button>
    </header>
  );
}
