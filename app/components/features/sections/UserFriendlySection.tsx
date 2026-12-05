import React from "react";
import Link from "next/link";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { FeaturesMediaBlock } from "../FeaturesMediaBlock";
import { FeatureStepsAccordion } from "../FeatureStepsAccordion";
import { FeatureCtaBlock } from "../FeatureCtaBlock";


interface UserFriendlySectionProps {
  section: FeaturesSectionItem;
}

export function UserFriendlySection({ section }: UserFriendlySectionProps) {
  return (
    <section
      id={section.id}
      className="scroll-mt-32 w-full mx-auto py-16 flex flex-col items-center text-center"
    >
      <div className="mb-10 text-center w-full">
        <h2 className="text-4xl md:text-6xl font-extrabold text-white mb-6 md:mb-10 tracking-tight">
          {section.title}
        </h2>
        {section.subtitle && (
          <p className="text-[#767EF6] text-2xl md:text-4xl max-w-3xl mx-auto font-bold mb-6">
            {section.subtitle}
          </p>
        )}
      </div>

      {section.body && (
        <div className="text-center text-white/80 text-sm md:text-lg leading-relaxed mb-10 md:mb-20 max-w-5xl mx-auto space-y-6">
          {section.body.split("\n").filter(p => p.trim()).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </div>
      )}

      {section.highlightText && (
        <div className="w-full max-w-4xl mx-auto bg-[#212121] border border-white/10 rounded-[16px] p-6 md:p-8 mb-12 text-center">
          {section.highlightText.split("\n").map((line, i) => (
            <p
              key={i}
              className="text-[#A0A0A0] text-sm md:text-base leading-relaxed mb-4 last:mb-0"
            >
              {line}
            </p>
          ))}
        </div>
      )}

      <FeaturesMediaBlock
        imageUrl={section.imageUrl}
        videoUrl={section.videoUrl}
        mediaCaption={section.mediaCaption}
        altText={section.title}
      />

      {section.whatIsIt && (section.whatIsIt.title || (section.whatIsIt.body && section.whatIsIt.body.length > 0)) && (
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-left px-4">
          <div className="bg-[#1A1B26] border border-[#767EF6]/10 rounded-[24px] p-8 md:p-12">
            {section.whatIsIt.title && (
              <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-10 tracking-wide text-center">
                {section.whatIsIt.title}
              </h3>
            )}
            {section.whatIsIt.body && section.whatIsIt.body.length > 0 && (
              <div className="space-y-8 text-[#E0E0E0] text-[15px] md:text-[17px] leading-relaxed max-w-[850px] mx-auto w-full text-left">
                {section.whatIsIt.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section.userTypes && ((section.userTypes.items && section.userTypes.items.length > 0) || section.userTypes.title) && (
        <div className="w-full mt-32 mb-16 max-w-[1200px] mx-auto text-center px-4">
          {section.userTypes.title && (
            <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-16 tracking-wide">
              {section.userTypes.title}
            </h3>
          )}

          {section.userTypes.items && section.userTypes.items.length > 0 && (
            <div className="flex flex-wrap justify-center gap-4 md:gap-6 max-w-[1050px] mx-auto text-left">
              {section.userTypes.items.map((item, i) => (
                <div key={i} className="bg-[#212121] border border-white/10 rounded-[16px] p-8 flex flex-col justify-start flex-1 min-w-[280px] max-w-[320px] min-h-[160px]">
                  <h4 className="text-[#E0E0E0] font-semibold text-[16px] mb-3">{item.title}</h4>
                  <p className="text-[#A0A0A0] text-[14px] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section.ctaBlock && <FeatureCtaBlock cta={section.ctaBlock} />}

      {section.steps && section.steps.length > 0 && (
        <div className="w-full mt-32 mb-16">
          {(section.stepsTitle || section.stepsSubtitle) && (
            <div className="text-center mb-16">
              {section.stepsTitle && (
                <h3 className="text-[#767EF6] text-4xl md:text-4xl font-bold mb-6 tracking-tight">
                  {section.stepsTitle}
                </h3>
              )}
              {section.stepsSubtitle && (
                <p className="text-white text-2xl md:text-3xl font-bold leading-tight">
                  {section.stepsSubtitle}
                </p>
              )}
            </div>
          )}
          <FeatureStepsAccordion steps={section.steps} />
        </div>
      )}
    </section>
  );
}
