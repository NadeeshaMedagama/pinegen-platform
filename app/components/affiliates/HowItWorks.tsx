"use client";

import React from "react";

export default function AffiliateHowItWorks() {
  const steps = [
    {
      num: "01",
      title: "Send Us Your Details",
      desc: "Just fill out the short form below, tell us a bit about your channel and who you serve. Seriously, it takes two minutes.",
    },
    {
      num: "02",
      title: "We'll Be In Touch",
      desc: "Our team will look over your application and reach out personally to say hi and set up a relaxed, no-pressure discovery chat.",
    },
    {
      num: "03",
      title: "We Get You Set Up",
      desc: "On our call we walk you through everything, including commissions, terms and how the platform works. We also give you hands-on training so you feel completely confident before you finally continue promoting PineGen AI.",
    },
    {
      num: "04",
      title: "Go Live & Earn!",
      desc: "Your partner account is ready and your affiliate link is live. Just share PineGen AI the way you naturally would, and watch the commissions roll in.",
    },
  ];

  return (
    <section
      id="how-it-works"
      className="py-20 sm:py-28  pb-32  sm:pb-40  relative  scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14 sm:mb-18">
          <span className="text-xs uppercase tracking-[0.2em] font-bold text-[#767EF6] mb-3 block">
            How It Works
          </span>
          <h2 className=" text-2xl  sm:text-3xl   font-extrabold text-[#FCFAFA] tracking-tight leading-tight">
            Getting started is easier than you think
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#9CA3AF] leading-relaxed max-w-3xl  mx-auto ">
            No complicated processes, no fine print surprises. Just four simple
            steps and
            <br className=" hidden sm:inline  " /> you're in. We'll be with you
            the whole way.
          </p>
        </div>

        <div className="relative">
          <div
            className="hidden md:block absolute top-[31px] left-0 right-0 h-[2px] bg-[#767EF6]/70"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 relative z-10">
            {steps.map((step, idx) => (
              <div key={idx} className="flex flex-col">
                <div className="w-12 h-8 rounded-lg bg-[#767EF6] text-black font-mono  flex items-center justify-center font-bold text-sm shadow-sm mb-5 relative z-10">
                  {step.num}
                </div>
                <h3 className="text-lg font-bold text-[#FCFAFA] mb-2.5">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
