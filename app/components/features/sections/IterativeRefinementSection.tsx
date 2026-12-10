import React from "react";
import Link from "next/link";
import LandingCheck from "../../LandingCheck";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { FeaturesMediaBlock } from "../FeaturesMediaBlock";
import { FeatureStepsAccordion } from "../FeatureStepsAccordion";
import { FeatureCtaBlock } from "../FeatureCtaBlock";


interface IterativeRefinementSectionProps {
  section: FeaturesSectionItem;
}

export function IterativeRefinementSection({ section }: IterativeRefinementSectionProps) {
  return (
    <section
      id={section.id}
      className="scroll-mt-32 w-full mx-auto py-16 flex flex-col items-center text-center"
    >
      <div className="mb-10 text-center w-full">
        <h2 className="text-4xl md:text-6xl font-extrabold text-white max-w-3xl  mx-auto  mb-6 md:mb-10 tracking-tight">
          {section.title}
        </h2>
        {section.subtitle && (
          <p className="text-[#767EF6] text-2xl md:text-4xl max-w-3xl mx-auto  font-bold mb-6">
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

      {section.benefits && section.benefits.length > 0 && (
        <div className="w-full mt-32 mb-16 max-w-[1200px] mx-auto text-center">
          {(section.benefitsTitle || section.benefitsSubtitle) && (
            <div className="text-center mb-16">
              {section.benefitsTitle && (
                <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-6 tracking-tight">
                  {section.benefitsTitle}
                </h3>
              )}
              {section.benefitsSubtitle && (
                <p className="text-white text-2xl md:text-3xl font-bold leading-tight">
                  {section.benefitsSubtitle}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-6 mx-auto">
            {section.benefits.map((benefit, i) => (
              <div
                key={i}
                className="w-full md:w-[calc(33.333%-16px)] bg-[#212121] border border-white/10 rounded-[16px] p-6 lg:p-8 text-left flex flex-col min-h-[160px]"
              >
                <h4 className="text-white font-semibold text-lg md:text-xl mb-4">
                  {benefit.title}
                </h4>
                <p className="text-[#A0A0A0] text-sm md:text-[15px] leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section.howToUseIt && (section.howToUseIt.title || (section.howToUseIt.body && section.howToUseIt.body.length > 0)) && (
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-left">
          <div className="bg-[#212121] border border-white/10 rounded-[24px] p-8 md:p-12">
            {section.howToUseIt.title && (
              <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-10 tracking-wide text-center">
                {section.howToUseIt.title}
              </h3>
            )}
            {section.howToUseIt.body && section.howToUseIt.body.length > 0 && (
              <div className="text-[#fcfcfce5]/90 text-[15px] md:text-[17px] leading-relaxed space-y-6">
                {section.howToUseIt.body.map((p, i) => {
                  if (p.startsWith("-")) {
                    return (
                      <ul key={i} className="list-disc pl-8 space-y-2 mt-[-16px]">
                        <li>{p.substring(1).trim()}</li>
                      </ul>
                    );
                  }
                  return <p key={i}>{p}</p>;
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {section.whyIsItUseful && ((section.whyIsItUseful.items && section.whyIsItUseful.items.length > 0) || section.whyIsItUseful.title) && (
        <div className="w-full mt-32 mb-16 max-w-[1200px] mx-auto text-center">
          {section.whyIsItUseful.title && (
            <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-16 tracking-wide">
              {section.whyIsItUseful.title}
            </h3>
          )}

          {section.whyIsItUseful.items && section.whyIsItUseful.items.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left max-w-[1000px] mx-auto">
              {section.whyIsItUseful.items.map((item, i) => (
                <div key={i} className="bg-[#212121] border border-white/10 rounded-[16px] p-8 flex flex-row gap-4 justify-start">
                  <LandingCheck className="mt-1" />
                  <div>
                    <h4 className="text-white font-semibold text-lg md:text-xl mb-3">
                      {item.title}
                    </h4>
                    <p className="text-[#A0A0A0] text-[14px] md:text-[15px] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section.ctaBlock && <FeatureCtaBlock cta={section.ctaBlock} />}
      {section.ctaBlock2 && <FeatureCtaBlock cta={section.ctaBlock2} />}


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
