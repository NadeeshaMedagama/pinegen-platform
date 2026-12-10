"use client";

import React from "react";
import { FiArrowRight } from "react-icons/fi";

interface AffiliateHeroProps {
  onApplyClick: () => void;
  onHowItWorksClick: () => void;
}

export default function AffiliateHero({
  onApplyClick,
  onHowItWorksClick,
}: AffiliateHeroProps) {
  return (
    <section className="relative w-full flex flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#1A1335_0%,#12101E_15%,#0D0C0E_40%)] pt-24 pb-4 sm:pt-32 sm:pb-6 lg:pt-40 lg:pb-8">
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 lg:px-12 flex flex-col items-center text-center">

        <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border border-white/10 bg-[#151329]/80 backdrop-blur-sm mb-6 sm:mb-8">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#262153] text-[#8E96FF] border border-[#767EF6]/30">
            Partner Program
          </span>
          <span className="text-xs sm:text-sm text-[#9CA3AF] pr-1 font-normal">
            For trading educators, creators &amp; Pine Script developers
          </span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#FCFAFA] max-w-5xl mx-auto leading-[1.1] sm:leading-[1.12]">
          Earn recurring commissions
          <span className="block text-[#8E96FF] mt-2 sm:mt-3">
            sharing PineGen AI
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg md:text-md text-[#9CA3AF] max-w-2xl mx-auto font-normal leading-relaxed">
          Partner with PineGen AI and earn competitive commissions promoting the
          tool trusted by 200K+ traders to build TradingView strategies without
          writing a single line of code.
        </p>

        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={onApplyClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[24px] text-base font-semibold text-white bg-[#3541ED] hover:bg-[#2A34C7] active:scale-[0.98] transition-all  cursor-pointer"
          >
            Apply Now
            <FiArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onHowItWorksClick}
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 text-base font-medium text-[#D1D5DB]  transition-colors cursor-pointer"
          >
            See how it works
          </button>
        </div>

        <div className="mt-16 sm:mt-20 pt-10 border-t pb-10 border-b border-white/10">
          <p className="text-xs uppercase tracking-[0.18em] font-semibold text-[#6B7280] mb-6">
            Trusted by Traders Worldwide
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 max-w-4xl mx-auto">
            <div className="flex flex-col items-center">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                200K+
              </div>
              <div className="text-xs text-[#9CA3AF] uppercase tracking-wider mt-1 font-medium">
                Users
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                80K+
              </div>
              <div className="text-xs text-[#9CA3AF] uppercase tracking-wider mt-1 font-medium">
                Pine Scripts Generated
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                98%
              </div>
              <div className="text-xs text-[#9CA3AF] uppercase tracking-wider mt-1 font-medium">
                Success Rate
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                24/7
              </div>
              <div className="text-xs text-[#9CA3AF] uppercase tracking-wider mt-1 font-medium">
                Support System
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
