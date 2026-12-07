/**
 * Shared pricing CTA styles: primary (purple), current plan (white pill + dark text).
 */

export type PricingCtaVariant = "primary" | "currentPlan";

export function pricingGetStartedButtonClasses(options: {
  disabled: boolean;
  variant: PricingCtaVariant;
}): string {
  const base =
    "w-full mt-auto mb-5 sm:py-3 py-2 rounded-full font-medium text-[18px] transition-opacity";
  if (options.disabled) {
    return `${base} bg-gray-600 text-gray-400`;
  }
  if (options.variant === "currentPlan") {
    return `${base} bg-white text-black hover:bg-[#F5F5F5]`;
  }
  return `${base} bg-[#3541ED] text-[#FCFAFA] hover:opacity-90`;
}

/** App pricing overlay modal - matching app/app UI button patterns */
export function appPricingModalPlanCtaClasses(options: {
  disabled: boolean;
  variant: PricingCtaVariant;
}): string {
  const base =
    "w-full py-2.5 rounded-[10px] font-semibold text-xs tracking-wide transition-all duration-150 shadow-sm";
  if (options.disabled) {
    return `${base} bg-[#161a22] border border-[#242933] text-[#6b7280] cursor-not-allowed shadow-none`;
  }
  if (options.variant === "currentPlan") {
    return `${base} bg-[#1e2738] border border-[#2d3a54] text-[#7ab0ff] hover:bg-[#253248]`;
  }
  return `${base} bg-[#2563eb] hover:bg-[#1d4ed8] text-white active:scale-[0.99]`;
}
