import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { FeaturesMediaBlock } from "../FeaturesMediaBlock";
import { FeatureStepsAccordion } from "../FeatureStepsAccordion";
import { FeatureCtaBlock } from "../FeatureCtaBlock";


interface InstantCodeGenerationSectionProps {
  section: FeaturesSectionItem;
}

export function InstantCodeGenerationSection({ section }: InstantCodeGenerationSectionProps) {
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
          <p className="text-[#767EF6] text-2xl md:text-4xl font-bold mb-6">
            {section.subtitle}
          </p>
        )}
      </div>

      {section.body ? (
        <div className="text-center text-white/80 text-sm md:text-lg leading-relaxed mb-10 md:mb-20 max-w-5xl mx-auto space-y-6">
          {section.body.split("\n").filter(p => p.trim()).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        </div>
      ) : (
        <div className="w-full bg-[#252525] border border-dashed border-[#767EF6]/40 rounded-xl p-8 text-center my-6">
          <p className="text-white/60 text-lg">
            Demo placeholder for <span className="text-white font-medium">{section.title}</span>.
          </p>
          <p className="text-white/40 text-sm mt-2">Content coming soon...</p>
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

      {section.trustPositioning && (section.trustPositioning.title || section.trustPositioning.subtitle || (section.trustPositioning.body && section.trustPositioning.body.length > 0)) && (
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-center">
          {section.trustPositioning.title && (
            <h3 className="text-[#767EF6] text-4xl md:text-4xl font-bold mb-6 tracking-tight">
              {section.trustPositioning.title}
            </h3>
          )}
          {section.trustPositioning.subtitle && (
            <p className="text-white text-2xl md:text-2xl font-bold leading-tight mb-12">
              {section.trustPositioning.subtitle}
            </p>
          )}

          {section.trustPositioning.body && section.trustPositioning.body.length > 0 && (
            <div className="bg-[#1C1C1C] border border-white/[0.08] rounded-[24px] p-8 md:p-12 text-center max-w-[900px] mx-auto">
              {section.trustPositioning.body.map((p, i) => (
                <p key={i} className="text-[#A0A0A0] text-[15px] md:text-[17px] leading-relaxed mb-8 last:mb-0">
                  {p}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {section.ctaBlock && <FeatureCtaBlock cta={section.ctaBlock} noBackground />}

    </section>
  );
}
