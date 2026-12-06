"use client";

import React from "react";
import { Link2, FileText, Star, MessageSquare } from "lucide-react";

interface AffiliateQuickLinksGridProps {
  onOpenAffiliateLink?: () => void;
  onOpenResources?: () => void;
  onOpenBenefits?: () => void;
  onOpenSupport?: () => void;
}

export default function AffiliateQuickLinksGrid({
  onOpenAffiliateLink,
  onOpenResources,
  onOpenBenefits,
  onOpenSupport,
}: AffiliateQuickLinksGridProps) {
  const links = [
    {
      id: "link",
      title: "Affiliate Link",
      desc: "Get your link and disclosure template",
      icon: <Link2 className="w-4 h-4 text-[#767EF6]" />,
      onClick: onOpenAffiliateLink,
      href: "#affiliate-link",
    },
    {
      id: "resources",
      title: "Resources",
      desc: "Brand assets and content templates",
      icon: <FileText className="w-4 h-4 text-[#767EF6]" />,
      onClick: onOpenResources,
      href: "/resources",
    },
    {
      id: "benefits",
      title: "Benefits",
      desc: "Your commission tier and perks",
      icon: <Star className="w-4 h-4 text-[#767EF6]" />,
      onClick: onOpenBenefits,
      href: "#benefits",
    },
    {
      id: "support",
      title: "Support",
      desc: "Priority live chat with the affiliate team",
      icon: <MessageSquare className="w-4 h-4 text-[#767EF6]" />,
      onClick: onOpenSupport,
      href: "#support",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {links.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={item.onClick}
          className="p-4 sm:p-5 rounded-2xl bg-[#181720] border border-white/5 hover:border-white/15 hover:bg-[#201f2b] transition-all duration-150 flex items-start gap-4 text-left cursor-pointer group shadow-xs"
        >
          <div className="w-9 h-9 rounded-xl bg-[#272440] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            {item.icon}
          </div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-sm font-bold text-white group-hover:text-[#8B93FF] transition-colors truncate">
              {item.title}
            </h3>
            <p className="text-xs text-[#9CA3AF] leading-relaxed line-clamp-2">
              {item.desc}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}
