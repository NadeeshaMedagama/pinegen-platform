import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { FeaturesMediaBlock } from "../FeaturesMediaBlock";
import { FeatureStepsAccordion } from "../FeatureStepsAccordion";
import { FeatureCtaBlock } from "../FeatureCtaBlock";


interface RealTimeValidationSectionProps {
  section: FeaturesSectionItem;
}

export function RealTimeValidationSection({ section }: RealTimeValidationSectionProps) {
  const whyIsItUseful = section.whyIsItUseful;

  return (
    <section
      id={section.id}
      className="scroll-mt-32 w-full mx-auto py-16 flex flex-col items-center text-center"
    >
      <div className="mb-10 text-center w-full">
        <h2 className="text-4xl md:text-6xl font-extrabold text-white mb-6 md:mb-10 tracking-tight max-w-3xl mx-auto  ">
          {section.title}
        </h2>
        {section.subtitle && (
          <p className="text-[#767EF6] text-2xl md:text-4xl max-w-3xl   mx-auto  font-bold mb-6">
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

      {section.cardsBlock && ((section.cardsBlock.items && section.cardsBlock.items.length > 0) || section.cardsBlock.title) && (
        <div className="w-full mt-32 mb-16  mx-auto text-center">
          {(section.cardsBlock.title || section.cardsBlock.subtitle) && (
            <div className="text-center mb-16">
              {section.cardsBlock.title && (
                <h3 className="text-[#767EF6] text-3xl md:text-4xl font-extrabold mb-6 tracking-wide">
                  {section.cardsBlock.title}
                </h3>
              )}
              {section.cardsBlock.subtitle && (
                <p className="text-white text-2xl md:text-3xl font-bold leading-tight">
                  {section.cardsBlock.subtitle}
                </p>
              )}
            </div>
          )}

          {section.cardsBlock.items && section.cardsBlock.items.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left max-w-[1000px] mx-auto">
              {section.cardsBlock.items.map((text, i) => (
                <div key={i} className="bg-[#212121] border border-white/10 rounded-[16px] p-6 md:p-8 flex items-center min-h-[150px] md:min-h-[170px]">
                  <p className="text-[#A0A0A0] text-[15px] md:text-[16px] leading-relaxed">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {whyIsItUseful && ((whyIsItUseful.items && whyIsItUseful.items.length > 0) || whyIsItUseful.title) && (
        <div className="w-full mt-32 mb-16 text-center  mx-auto">
          {whyIsItUseful.title && (
            <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-16 tracking-tight">
              {whyIsItUseful.title}
            </h3>
          )}

          {whyIsItUseful.items && whyIsItUseful.items.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
              {whyIsItUseful.items.map((item, i) => (
                <div key={i} className="bg-[#212121] border border-white/10 rounded-[16px] p-8 flex flex-col justify-start">
                  <h4 className="text-white font-semibold text-lg md:text-xl mb-4">{item.title}</h4>
                  <p className="text-[#A0A0A0] text-[14px] md:text-[15px] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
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

      {section.trustPositioning && (section.trustPositioning.title || (section.trustPositioning.body && section.trustPositioning.body.length > 0)) && (
        <div className="w-full mt-32 mb-16 max-w-[900px] mx-auto text-center">
          {section.trustPositioning.title && (
            <h3 className="text-[#767EF6] text-3xl md:text-5xl font-extrabold mb-12 tracking-tight">
              {section.trustPositioning.title}
            </h3>
          )}
          {section.trustPositioning.body && section.trustPositioning.body.length > 0 && (
            <div className="space-y-8 text-white/80 text-sm md:text-lg leading-relaxed">
              {section.trustPositioning.body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {section.ctaBlock && <FeatureCtaBlock cta={section.ctaBlock} />}
    </section>
  );
}
