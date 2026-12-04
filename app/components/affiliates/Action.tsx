"use client";

import React, { useState } from "react";
import Image from "next/image";

export default function AffiliateAction() {
  const [activeStep, setActiveStep] = useState(0);
  const steps = [
    {
      num: "01",
      title: "Describe the idea",
      desc: "Plain-English prompt, no syntax to learn.",
      image: "https://cms.pinegen.ai/uploads/111_9ef6683a2d.png",
      alt: "Describe the idea - PineGen AI instant code generation",
    },
    {
      num: "02",
      title: "Compile instantly",
      desc: "Valid, error-free Pine Script v6 in seconds.",
      image: "https://cms.pinegen.ai/uploads/666_77f3136d2e.png",
      alt: "Compile instantly - PineGen AI script compilation",
    },
    {
      num: "03",
      title: "Preview on chart",
      desc: "See entries and exits before publishing.",
      image: "https://cms.pinegen.ai/uploads/78_09ba7ef8d8.png",
      alt: "Preview on chart - PineGen AI live chart preview",
    },
    {
      num: "04",
      title: "Deploy to TradingView",
      desc: "One click, and it's live on your chart.",
      image: "https://cms.pinegen.ai/uploads/333_cb7730383b.png",
      alt: "Deploy to TradingView - PineGen AI strategy deployment",
    },
  ];
  return (
    <section className="pt-16 sm:pt-20 pb-16 sm:pb-24 relative bg-[linear-gradient(180deg,#1A1335_0%,#12101E_15%,#0D0C0E_40%)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
          <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#767EF6] mb-3 block">
            See It In Action
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#FCFAFA] tracking-tight leading-tight">
            Watch traders build strategies in minutes with
            <br className="hidden sm:inline" /> PineGen AI
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#9CA3AF] leading-relaxed max-w-2xl mx-auto">
            Real screenshots from the platform - describe an idea, watch it compile,
            <br className="hidden sm:inline" /> preview on chart, validated automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

          <div className="lg:col-span-4 space-y-3">
            {steps.map((step, idx) => {
              const isActive = activeStep === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`w-full text-left p-3.5 sm:p-4 rounded-2xl transition-all duration-200 cursor-pointer flex items-start gap-3.5 ${isActive
                    ? "bg-[#16151F]/70 border border-white/10 shadow-lg"
                    : "bg-transparent border border-transparent hover:bg-white/[0.02]"
                    }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 transition-colors ${isActive
                      ? "bg-[#767EF6] text-white shadow-sm"
                      : "border bg-transparent border-white/10 text-[#9CA3AF]"
                      }`}
                  >
                    {step.num}
                  </div>
                  <div>
                    <h4
                      className={`text-sm sm:text-[15px] font-semibold transition-colors ${isActive ? "text-[#767EF6]" : "text-[#D1D5DB]"
                        }`}
                    >
                      {step.title}
                    </h4>
                    <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-[#0D0C11] p-1.5 sm:p-2.5">
              {steps.map((step, idx) => {
                const isActive = activeStep === idx;
                return (
                  <div
                    key={idx}
                    className={`${isActive ? "block" : "hidden"} transition-all duration-300`}
                  >
                    <Image
                      src={step.image}
                      alt={step.alt}
                      width={2240}
                      height={1274}
                      className="w-full h-auto object-contain rounded-xl sm:rounded-2xl"
                      priority={idx === 0}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
