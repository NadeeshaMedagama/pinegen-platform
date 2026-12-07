"use client";

import React from "react";
import {
  pricingGetStartedButtonClasses,
  type PricingCtaVariant,
} from "@/lib/pricingPlanCta";

interface PricingGetStartedButtonProps {
  onClick: () => void;
  text: string;
  disabled?: boolean;
  /** White pill + dark text when user is on this plan */
  ctaVariant?: PricingCtaVariant;
  className?: string;
}

const PricingGetStartedButton: React.FC<PricingGetStartedButtonProps> = ({
  onClick,
  text,
  disabled = false,
  ctaVariant = "primary",
  className = "",
}) => {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (disabled) {
          return;
        }
        onClick();
      }}
      disabled={disabled}
      className={`${pricingGetStartedButtonClasses({
        disabled,
        variant: ctaVariant,
      })} ${className}`}
    >
      {text}
    </button>
  );
};

export default PricingGetStartedButton;
