"use client";

import React, { useEffect, useRef } from "react";
import { resolveFeaturesPageH1 } from "@/lib/cms/page-headings";
import type { FeaturesCmsPayload } from "@/lib/cms/types";
import { FeatureSection } from "./FeatureSection";

interface FeaturesPageClientProps {
  cmsData: Partial<FeaturesCmsPayload>;
}

export function FeaturesPageClient({ cmsData }: FeaturesPageClientProps) {
  const sections = (cmsData.sections || []).filter((s) => s.isVisible !== false);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let observer: IntersectionObserver | null = null;

    // Use a small timeout to ensure child <section> elements are fully painted in the DOM
    const timer = setTimeout(() => {
      if (!containerRef.current) return;
      const sectionElements = containerRef.current.querySelectorAll("section[id]");
      if (sectionElements.length === 0) return;

      // Define an active intersection band
      const observerOptions = {
        root: null,
        rootMargin: "-20% 0px -60% 0px", 
        threshold: 0,
      };

      const observerCallback: IntersectionObserverCallback = (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            // Use replaceState to update hash without pushing new history entries
            if (id && window.location.hash !== `#${id}`) {
              const newUrl = `${window.location.pathname}${window.location.search}#${id}`;
              window.history.replaceState(null, "", newUrl);
            }
          }
        });
      };

      observer = new IntersectionObserver(observerCallback, observerOptions);
      sectionElements.forEach((section) => observer.observe(section));
    }, 100);

    return () => {
      clearTimeout(timer);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [sections]);

  const pageH1 = resolveFeaturesPageH1(cmsData);

  return (
    <div className="min-h-screen bg-[#191919] pt-24 pb-16">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hidden visually (sr-only) for SEO crawlers with zero UI change */}
        <h1 className="sr-only">{pageH1}</h1>

        {/* Content Section */}
        <div className="flex flex-col gap-12 relative items-start">
          <div className="flex-1 w-full min-w-0" ref={containerRef}>
            {sections.length > 0 ? (
              sections.map((section) => (
                <FeatureSection key={section.id} section={section} />
              ))
            ) : (
              <div className="text-center text-white/50 py-20">
                No features available at the moment.
              </div>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
}

