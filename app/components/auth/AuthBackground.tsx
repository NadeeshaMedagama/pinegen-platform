"use client";

import React from "react";
import Link from "next/link";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { ROUTES } from "@/lib/routes";

const AuthBackground: React.FC = () => {
  const { getLocalizedRoute } = useLocalizedRoute();

  return (
    <div className="fixed inset-0 bg-[#0e1013] z-0">
      {/* Top-left PineGen brand (desktop fallback before AuthFlow mounts) */}
      <div className="hidden md:block absolute top-6 left-7 z-[10000]">
        <Link
          href={getLocalizedRoute(ROUTES.HOME)}
          className="inline-flex items-center gap-2.5 hover:opacity-80 transition-opacity select-none"
          aria-label="PineGen - Home"
        >
          <img
            src="/logo-icon-transparent.png"
            alt="PineGen"
            width={22}
            height={22}
            className="w-[22px] h-[22px] object-contain"
            fetchPriority="high"
            loading="eager"
            decoding="sync"
          />
          <span className="text-[17px] sm:text-[18px] font-semibold text-[#e5e7eb] tracking-tight">
            PineGen
          </span>
        </Link>
      </div>
    </div>
  );
};

export default AuthBackground;
