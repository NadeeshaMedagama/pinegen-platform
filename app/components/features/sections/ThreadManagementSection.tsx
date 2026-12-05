import React from "react";
import Link from "next/link";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { FeaturesMediaBlock } from "../FeaturesMediaBlock";
import { FeatureStepsAccordion } from "../FeatureStepsAccordion";

interface ThreadManagementSectionProps {
  section: FeaturesSectionItem;
}

export function ThreadManagementSection({ section }: ThreadManagementSectionProps) {
  return (
    <section
      id={section.id}
      className="scroll-mt-32 w-full mx-auto py-16 flex flex-col items-center text-center"
    >
      <div className="mb-10 text-center w-full">
        <h2 className="text-4xl md:text-6xl font-extrabold text-white mb-6 md:mb-10 tracking-tight ">
          {section.title}
        </h2>
        {section.subtitle && (
          <p className="text-[#767EF6] text-2xl md:text-4xl max-w-4xl mx-auto  font-bold mb-6">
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
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-left">
          <div
            className="w-full py-12 md:py-16 px-6 md:px-12 flex flex-col items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(118, 126, 246, 0.10) 0%, rgba(53, 65, 237, 0.10) 100%)",
              border: "1px solid rgba(118, 126, 246, 0.20)",
              borderRadius: "24px",
            }}
          >
            {section.whatIsIt.title && (
              <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-10 tracking-wide w-full text-center">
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

      {section.faqLikeList && ((section.faqLikeList.items && section.faqLikeList.items.length > 0) || section.faqLikeList.title) && (
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-left">
          <div className="bg-[#212121] border border-white/10 rounded-[24px] p-8 md:p-12">
            {section.faqLikeList.title && (
              <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-12 tracking-wide text-center">
                {section.faqLikeList.title}
              </h3>
            )}
            {section.faqLikeList.items && section.faqLikeList.items.length > 0 && (
              <div className="text-[#E0E0E0] text-[15px] md:text-[17px] leading-relaxed space-y-10 max-w-[850px] mx-auto">
                {section.faqLikeList.items.map((item, i) => (
                  <div key={i}>
                    <h4 className="text-white font-semibold text-lg md:text-xl mb-4">
                      {item.question}
                    </h4>
                    <ul className="list-disc pl-6 space-y-2 text-[#C0C0C0]">
                      {item.answers.map((ans, j) => (
                        <li key={j}>{ans}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section.bestWayToUse && (section.bestWayToUse.title || (section.bestWayToUse.body && section.bestWayToUse.body.length > 0)) && (
        <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-center">
          {section.bestWayToUse.title && (
            <h3 className="text-[#767EF6] text-3xl md:text-4xl font-bold mb-10 tracking-wide text-center">
              {section.bestWayToUse.title}
            </h3>
          )}
          {section.bestWayToUse.body && section.bestWayToUse.body.length > 0 && (
            <div className="text-[#C0C0C0] text-[15px] md:text-[17px] leading-relaxed space-y-8 max-w-[900px] mx-auto">
              {section.bestWayToUse.body.map((p, i) => (
                <p key={i}>{p}</p>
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
    </section>
  );
}
