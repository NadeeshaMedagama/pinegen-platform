"use client";

import React, { useRef, useEffect } from "react";
import {
  FiSettings,
  FiZap,
  FiHelpCircle,
  FiLogOut,
  FiChevronRight,
} from "react-icons/fi";
import { Sparkle } from "lucide-react";
import { RxDiscordLogo } from "react-icons/rx";

interface ProfileDropdownMenuProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  profileName?: string;
  packageType: string;
  userInitials: string;
  avatarBgColor?: string;
  onOpenSettings: () => void;
  onOpenPricing: () => void;
  onOpenPromptBuilder: () => void;
  onOpenSupport: () => void;
  onLogout: () => void;
  remainingCredits?: number;
  totalAvailableCredits?: number;
}

export const ProfileDropdownMenu: React.FC<ProfileDropdownMenuProps> = ({
  isOpen,
  onClose,
  userEmail,
  profileName,
  packageType,
  userInitials,
  avatarBgColor = "#2e4a90",
  onOpenSettings,
  onOpenPricing,
  onOpenPromptBuilder,
  onOpenSupport,
  onLogout,
  remainingCredits,
  totalAvailableCredits,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isPro = packageType.toLowerCase().includes("pro");
  const displayName = profileName || userEmail?.split("@")[0] || "User";

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-full mt-2 w-72 rounded-[12px] bg-[#161921] border border-[#262c38] shadow-2xl z-[9999] overflow-hidden select-none animate-in fade-in zoom-in-95 duration-100"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header User Card */}
      <div className="p-3.5 border-b border-[#222733] bg-[#14171f]">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-inner"
            style={{ backgroundColor: avatarBgColor }}
          >
            {userInitials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-[13px] font-semibold truncate leading-tight">
              {displayName}
            </div>
            <div className="text-[#8e95a2] text-[11.5px] truncate mt-0.5">
              {userEmail}
            </div>
          </div>
        </div>

        {/* Plan / Credits Info */}
        <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-[#1f242f] text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#1e2738] border border-[#2d3a54] text-[#7ab0ff] font-medium uppercase tracking-wider text-[10px]">
            {packageType.toUpperCase()}
          </span>

          {typeof remainingCredits === "number" && (
            <span className="text-[#8e95a2]">
              Credits: <strong className="text-white">{remainingCredits.toFixed(2)}</strong>
              {typeof totalAvailableCredits === "number" && (
                <span> / {Number.isInteger(totalAvailableCredits) ? totalAvailableCredits : totalAvailableCredits.toFixed(2)}</span>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Menu Actions */}
      <div className="p-1.5 space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenPricing();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-white hover:bg-[#1e232e] transition-colors text-left"
        >
          <Sparkle className="w-4 h-4 text-[#60a5fa] flex-shrink-0" />
          <span>{isPro ? "Manage Subscription" : "Upgrade to Pro"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenPromptBuilder();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
        >
          <FiZap className="w-4 h-4 text-[#eab308] flex-shrink-0" />
          <span>Prompt Builder</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            window.open("https://discord.gg/dH9ETzQrbJ", "_blank", "noopener,noreferrer");
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
        >
          <div className="flex items-center gap-2.5">
            <RxDiscordLogo className="w-4 h-4 text-[#5865F2] flex-shrink-0" />
            <span>Community</span>
          </div>
          <span className="rounded-full bg-[#5865F2]/20 border border-[#5865F2]/40 px-1.5 py-0.5 text-[9.5px] leading-none text-[#a5b4fc] font-semibold">
            Discord
          </span>
        </button>

        <div className="h-px bg-[#202530] my-1" />

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
        >
          <FiSettings className="w-4 h-4 text-[#8e95a2] flex-shrink-0" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSupport();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#c4c9d4] hover:text-white hover:bg-[#1e232e] transition-colors text-left"
        >
          <FiHelpCircle className="w-4 h-4 text-[#8e95a2] flex-shrink-0" />
          <span>Help & Support</span>
        </button>

        <div className="h-px bg-[#202530] my-1" />

        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[7px] text-[12.5px] font-medium text-[#f87171] hover:bg-[#28181c] transition-colors text-left"
        >
          <FiLogOut className="w-4 h-4 text-[#f87171] flex-shrink-0" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
};

export default ProfileDropdownMenu;
