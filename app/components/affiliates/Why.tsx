"use client";

import React from "react";
import { SquareChartGantt, ChartLine, Star } from "lucide-react";
import { FiStar } from "react-icons/fi";

export default function AffiliateWhy() {
  const cards = [
    {
      icon: SquareChartGantt,
      iconColor: "text-[#767EF6]",
      iconBg: "bg-[#767EF6]/15",
      title: "Instant Code Generation",
      description:
        "Describe a strategy in plain English and get validated, compile-ready Pine Script in seconds. No coding knowledge required.",
    },
    {
      icon: ChartLine,
      iconColor: "text-[#767EF6]",
      iconBg: "bg-[#767EF6]/15",
      title: "Live TradingView Preview",
      description:
        "Built-in chart preview lets traders see strategy behavior before they even open TradingView - entries, exits, and logic at a glance.",
    },
    {
      icon: FiStar,
      iconColor: "text-[#767EF6]",
      iconBg: "bg-[#767EF6]/15",
      title: "Free to Start",
      description:
        "A zero-barrier free plan removes friction from every recommendation. Your audience can try before they commit - and they convert.",
    },
  ];

  return (
    <section className=" pt-12  sm:pt-16  pb-20 sm:pb-28  relative">
      <div className=" max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
          <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#767EF6] mb-3 block">
            Why PineGen AI
          </span>
          <h2 className="text-2xl sm:text-3xl  font-extrabold text-[#FCFAFA] tracking-tight leading-tight">
            A product your audience actually wants to use
          </h2>
          <p className="mt-4 sm:text-lg text-base    max-w-3xl mx-auto text-[#9CA3AF] leading-relaxed">
            PineGen AI solves a real problem for traders - no-code Pine Script generation that just works.
            <br className=" hidden sm:inline   " /> That makes it a natural, high-converting recommendation.
          </p>
        </div>


        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto  sm:gap-5  ">
          {cards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="group relative p-6  rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-[#767EF6]/40 hover:bg-[#1E1E24] transition-all duration-300  flex flex-col"
              >
                <div
                  className={`  w-9  h-9 rounded-lg bg-[#221C38] border border-[#767EF6]/30 text-[#767EF6]  flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className=" w-4  h-4  " />
                </div>
                <h3 className=" text-sm sm:text-[15px]  font-bold text-[#FCFAFA] mb-2 group-hover:text-white">
                  {card.title}
                </h3>
                <p className=" text-sm sm:text-[13px]  text-[#9CA3AF] leading-relaxed flex-1">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section >
  );
}

