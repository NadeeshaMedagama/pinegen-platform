"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ROUTES, routeHelpers } from "@/lib/routes";
import { useAuthCheck } from "@/app/lib/authUtils";

interface GetStartedButtonProps {
  className?: string;
  variant?: "desktop" | "mobile" | "default";
  onClick?: () => void;
  children?: React.ReactNode;
}

const GetStartedButton: React.FC<GetStartedButtonProps> = ({
  className = "",
  variant = "default",
  onClick,
  children,
}) => {
  const { isAuthenticated } = useAuthCheck();
  const t = useTranslations("Header");

  const baseClasses =
    "bg-[#3541ED] text-[#FFFFFF] font-semibold hover:bg-[#3541ED]/90 transition-colors duration-200";

  const variantClasses = {
    desktop: "px-[30px] py-[10px] text-[18px] rounded-[25px] whitespace-nowrap",
    mobile:
      "block w-full px-4 py-3 text-base font-medium rounded-lg text-center",
    default: "px-[20px] py-[10px] text-[18px] rounded-[24px] whitespace-nowrap",
  };

  return (
    <Link
      href={isAuthenticated ? ROUTES.APP : "/go/start"}
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      onClick={onClick}
    >
      {children || t("getStarted")}
    </Link>
  );
};

export default GetStartedButton;
