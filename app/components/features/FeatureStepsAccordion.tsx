"use client";

import React, { useState } from "react";
import Image from "next/image";
import type { FeatureStep } from "@/lib/cms/types";

export function FeatureStepsAccordion({ steps }: { steps: FeatureStep[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Record<number, boolean>>({});

  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex flex-col md:flex-row gap-12 lg:gap-20 items-start w-full max-w-[1200px] mx-auto mt-16 text-left">
      {/* Left side: Image container with smooth cross-fading and skeleton */}
      <div className="w-full md:w-[55%] relative aspect-[16/10] rounded-[20px] overflow-hidden">
        
        {/* Skeleton Loader - Only shows if the ACTIVE image hasn't loaded yet */}
        {!loadedImages[activeIndex] && (
          <div className="absolute inset-0 bg-white/5 animate-pulse rounded-[20px] z-0" />
        )}

        {/* Render ALL images to force the browser to cache/preload them. Only the active one is visible. */}
        {steps.map((step, idx) => (
          <Image
            key={idx}
            src={step.imageUrl}
            alt={step.title}
            fill
            className={`object-cover transition-opacity duration-500 ease-in-out ${
              activeIndex === idx ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
            sizes="(max-width: 768px) 100vw, 55vw"
            priority={idx === 0}
            onLoad={() => setLoadedImages((prev) => ({ ...prev, [idx]: true }))}
          />
        ))}
      </div>

      {/* Right side: Accordion */}
      <div className="w-full md:w-[45%] flex flex-col gap-2 mt-4 md:mt-10">
        {steps.map((step, idx) => {
          const isActive = activeIndex === idx;
          return (
            <div
              key={idx}
              className="py-4 cursor-pointer transition-colors"
              onClick={() => setActiveIndex(idx)}
            >
              <div className="flex justify-between items-center">
                <h4
                  className={`text-xl md:text-2xl font-medium transition-colors ${
                    isActive ? "text-white" : "text-[#A0A0A0]"
                  }`}
                >
                  {step.title}
                </h4>
                <span
                  className={`text-3xl font-light ml-4 flex-shrink-0 transition-colors ${
                    isActive ? "text-white" : "text-[#A0A0A0]"
                  }`}
                >
                  {isActive ? "−" : "+"}
                </span>
              </div>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  isActive ? "max-h-60 opacity-100 mt-4" : "max-h-0 opacity-0"
                }`}
              >
                <p className="text-[#A0A0A0] text-sm md:text-base leading-relaxed pr-8">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
