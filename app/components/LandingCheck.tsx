import React from "react";

export interface LandingCheckProps {
  className?: string;
  size?: "sm" | "md" | "lg" | number;
  isComingSoon?: boolean;
}

export default function LandingCheck({
  className = "",
  size = "md",
  isComingSoon = false,
}: LandingCheckProps) {
  const sizeClass =
    typeof size === "number"
      ? ""
      : size === "sm"
      ? "w-4 h-4"
      : size === "lg"
      ? "w-6 h-6"
      : "w-5 h-5";

  const color = isComingSoon ? "#A3A3A3" : "#767EF6";
  const bgOpacity = isComingSoon ? 0.15 : 0.2;

  const numericSize = typeof size === "number" ? size : undefined;

  return (
    <svg
      width={numericSize}
      height={numericSize}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${sizeClass} flex-shrink-0 ${className}`.trim()}
    >
      <circle cx="12" cy="12" r="12" fill={color} fillOpacity={bgOpacity} />
      <path
        d="M7.5 12L11 15.5L16.5 9.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
