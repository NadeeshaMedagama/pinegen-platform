import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
interface CtaBlock {
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonLink?: string;
  style?: string;
}

interface FeatureCtaBlockProps {
  cta?: CtaBlock;
  noBackground?: boolean;
  variant?: "centered" | "horizontal";
}

export function FeatureCtaBlock({
  cta,
  noBackground = false,
  variant,
}: FeatureCtaBlockProps) {
  if (!cta) return null;

  const isHorizontal =
    variant === "horizontal" ||
    cta.style === "horizontal" ||
    cta.style === "banner";

  if (isHorizontal) {
    return (
      <div className="w-full my-8 md:my-12 max-w-[1000px] mx-auto text-left">
        <div className="w-full py-8 px-6 md:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-3xl">
            {cta.title && (
              <h3 className="text-2xl md:text-3xl text-[#767EF6] font-bold tracking-tight mb-2">
                {cta.title}
              </h3>
            )}
            {cta.subtitle && (
              <p className="text-white text-base md:text-lg  max-w-4xl mx-auto  leading-relaxed">
                {cta.subtitle}
              </p>
            )}
          </div>
          <Link
            href={cta.buttonLink || "/app"}
            className="bg-[#3541ED] hover:bg-[#3444CC] text-white px-7 py-3 rounded-full text-base font-semibold transition-colors flex-shrink-0 whitespace-nowrap shadow-md"
          >
            {cta.buttonLabel || "Try the App"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mt-32 mb-16 max-w-[1000px] mx-auto text-center">
      <div
        className="w-full py-16 px-6 md:px-12 flex flex-col items-center justify-center text-center"
        style={
          noBackground
            ? undefined
            : {
              background:
                "linear-gradient(180deg, rgba(53, 65, 237, 0.10) 0%, rgba(0, 0, 0, 0.00) 100%)",
              borderRadius: "16px",
            }
        }
      >
        {cta.title && (
          <h3 className="text-3xl md:text-4xl text-[#767EF6] font-bold mb-6 leading-tight max-w-[800px] mx-auto">
            {cta.title}
          </h3>
        )}
        {cta.subtitle && (
          <p className="text-[#E0E0E0] text-[15px] md:text-[18px] leading-relaxed mb-10 max-w-[600px] mx-auto">
            {cta.subtitle}
          </p>
        )}
        <Link
          href={cta.buttonLink || "/app"}
          className="bg-[#3541ED] hover:bg-[#3444CC] text-white px-8 py-3 rounded-[24px] text-lg font-semibold transition-colors flex items-center gap-2"
        >
          {cta.buttonLabel || "Get Started"}
          {cta.buttonLabel && <ArrowRight className="w-5 h-5" />}
        </Link>
      </div>
    </div>
  );
}
