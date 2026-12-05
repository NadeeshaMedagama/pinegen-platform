"use client";

import React, { useState } from "react";
import {
  LayoutGrid,
  TrendingUp,
  Link2,
  Star,
  FileText,
  MessageSquare,
  Menu,
  X,
} from "lucide-react";

interface AffiliateSidebarProps {
  partnerName?: string;
  partnerRole?: string;
  avatarInitial?: string;
  activeSection?: string;
  onSelectSection?: (section: string) => void;
  onOpenSupport?: () => void;
}

export default function AffiliateSidebar({
  partnerName = "Partner",
  partnerRole = "Influencer Partner",
  avatarInitial = "P",
  activeSection = "dashboard",
  onSelectSection,
  onOpenSupport,
}: AffiliateSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navSections = [
    {
      title: "OVERVIEW",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: <LayoutGrid className="w-4 h-4" />,
          href: "/partner-program/dashboard",
        },
      ],
    },
    {
      title: "PARTNER",
      items: [
        {
          id: "performance",
          label: "Performance",
          icon: <TrendingUp className="w-4 h-4" />,
          href: "#performance",
        },
        {
          id: "affiliate-link",
          label: "Affiliate Link",
          icon: <Link2 className="w-4 h-4" />,
          href: "#affiliate-link",
        },
        {
          id: "benefits",
          label: "Benefits",
          icon: <Star className="w-4 h-4" />,
          href: "#benefits",
        },
      ],
    },
    {
      title: "HELP",
      items: [
        {
          id: "resources",
          label: "Resources",
          icon: <FileText className="w-4 h-4" />,
          href: "#resources",
        },
        {
          id: "support",
          label: "Support",
          icon: <MessageSquare className="w-4 h-4" />,
          href: "#support",
        },
      ],
    },
  ];

  const handleNavClick = (item: { id: string; onClick?: () => void }) => {
    if (item.onClick) {
      item.onClick();
    } else if (onSelectSection) {
      onSelectSection(item.id);
    }
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 sm:p-5 pt-5 sm:pt-6">
      <div className="space-y-7">
        {navSections.map((sec) => (
          <div key={sec.title} className="space-y-2">
            <span className="text-[11px] font-semibold tracking-wider text-[#6B7280] px-3">
              {sec.title}
            </span>
            <div className="space-y-1">
              {sec.items.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 text-left cursor-pointer ${isActive
                      ? "bg-[#272635] text-[#8B93FF] shadow-sm font-semibold"
                      : "text-[#9CA3AF] hover:text-white hover:bg-white/5"
                      }`}
                  >
                    <span
                      className={
                        isActive ? "text-[#767EF6]" : "text-[#6B7280]"
                      }
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 pt-4 border-t border-white/5">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#16151D] border border-white/5">
          <div className="w-9 h-9 rounded-lg bg-[#252431] border border-white/10 flex items-center justify-center text-sm font-bold text-white shrink-0">
            {avatarInitial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {partnerName}
            </p>
            <p className="text-[11px] font-medium text-[#767EF6] truncate">
              {partnerRole}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>

      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#111016] border-b border-white/10 sticky top-[84px] z-30">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 text-xs font-medium text-white px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
        >
          <Menu className="w-4 h-4 text-[#767EF6]" />
          <span>Affiliate Navigation</span>
        </button>
        <span className="text-xs font-semibold text-[#9CA3AF]">
          Affiliate Portal
        </span>
      </div>

      <aside className="hidden lg:block w-60 shrink-0 sticky top-[84px] h-[calc(100vh-84px)] bg-[#111017] border-r border-white/10 overflow-y-auto hide-scrollbar z-20">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[100002] flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full bg-[#111017] border-r border-white/10 z-10 flex flex-col pt-4">
            <div className="flex items-center justify-between px-5 pb-3 border-b border-white/10">
              <span className="text-xs font-bold text-white">Affiliate Portal</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1 rounded-md text-[#9CA3AF] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarContent}</div>
          </div>
        </div>
      )}
    </>
  );
}
