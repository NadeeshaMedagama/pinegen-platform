"use client";

import React, { useState, useEffect, useMemo } from "react";
import { MessageCircle, MessageCircleMore, CircleArrowRight } from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { useTranslations } from "next-intl";
import { AI_CHAT_AVATAR } from "./floatingSupportChatShared";

export interface FloatingSupportChatButtonProps {
  onClick: () => void;
  open: boolean;
  hasNewMessages: boolean;
  variant: "landing" | "dashboard";
  isAppRoute: boolean;
}

export function FloatingSupportChatButton({
  onClick,
  open,
  hasNewMessages,
  variant,
  isAppRoute,
}: FloatingSupportChatButtonProps) {

  const t = useTranslations("SupportPage");
  const buttonTitle = t("heroTitle") || "Customer Support";
  const buttonSubtitle = t("welcomeText") || "How can I help you today?";
  const [screenSize, setScreenSize] = useState<
    "mobile" | "tablet" | "desktop"
  >("desktop");
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const checkScreenSize = () => {
      const width = window.innerWidth;
      if (width < 640) setScreenSize("mobile");
      else if (width < 1024) setScreenSize("tablet");
      else setScreenSize("desktop");
    };

    const debouncedResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(checkScreenSize, 150);
    };

    checkScreenSize();
    window.addEventListener("resize", debouncedResize, { passive: true });
    return () => {
      window.removeEventListener("resize", debouncedResize);
      clearTimeout(timeoutId);
    };
  }, []);
  const getPositionStyles = useMemo(() => {
    if (isAppRoute) {
      switch (screenSize) {
        case "mobile":
          return { bottom: "70px", left: "12px" };
        case "tablet":
          return { bottom: "120px", left: "16px" };
        default:
          return { bottom: "24px", left: "24px" };
      }
    }
    switch (screenSize) {
      case "mobile":
        return { bottom: "50px", right: "12px" };
      case "tablet":
        return { bottom: "120px", right: "16px" };
      default:
        return { bottom: "24px", right: "24px" };
    }
  }, [screenSize, isAppRoute]);

  if (open) {
    return (
      <div
        className="fixed z-[500]"
        style={{
          ...getPositionStyles,
          transform: "translateZ(0) scale(1)",
          opacity: 1,
          transition: "transform 0.2s ease-out",
          willChange: "transform",
          backfaceVisibility: "hidden",
          perspective: "1000px",
          pointerEvents: "auto",
        }}
      >
        <div className="relative w-[56px] h-[56px]">
          <div className="rounded-full bg-gradient-to-b from-[#C5C7F2] to-[#262A89] p-[2px] w-[56px] h-[56px]">
            <button
              id="support-btn"
              className="w-full h-full rounded-full bg-[#191919] flex items-center justify-center focus:outline-none transition-all duration-300 ease-out"
              style={{ boxShadow: "none" }}
              aria-label="Close support chat"
              onClick={onClick}
              tabIndex={0}
              type="button"
            >
              <MessageCircle
                size={24}
                className="text-white"
                strokeWidth={1.75}
              />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const gradientBorderCircleButton = (
    <>
      <svg
        aria-hidden
        className="absolute w-0 h-0 overflow-hidden"
        focusable="false"
      >
        <defs>
          <linearGradient id="supportIconGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C5C7F2" />
            <stop offset="100%" stopColor="#262A89" />
          </linearGradient>
        </defs>
      </svg>
      <style>{`.support-icon-grad svg path, .support-icon-grad svg circle, .support-icon-grad svg line, .support-icon-grad svg polyline { stroke: url(#supportIconGrad) !important; fill: none !important; }`}</style>
      <div className="rounded-full bg-gradient-to-b from-[#C5C7F2] to-[#262A89] p-[2px] w-[56px] h-[56px]">
        <button
          id="support-btn"
          className={`w-full h-full rounded-full bg-[#191919] flex items-center justify-center focus:outline-none transition-all duration-300 ease-out ${hasNewMessages ? "animate-pulse" : ""}`}
          style={{ boxShadow: "none" }}
          aria-label="Open support chat"
          onClick={onClick}
          type="button"
        >
          <span className=" text-white inline-flex items-center justify-center">
            <MessageCircleMore size={24} />
          </span>
        </button>
      </div>
    </>
  );

  if (screenSize === "mobile" || screenSize === "tablet") {
    return (
      <div
        className="fixed z-[500]"
        style={{
          ...getPositionStyles,
          transform: "translateZ(0) scale(1)",
          opacity: 1,
          transition: "transform 0.2s ease-out",
          willChange: "transform",
          backfaceVisibility: "hidden",
          perspective: "1000px",
          pointerEvents: "auto",
        }}
      >
        <div className="relative w-[56px] h-[56px]">
          {gradientBorderCircleButton}
          {hasNewMessages && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF4F4F] rounded-full animate-pulse flex items-center justify-center" />
          )}
        </div>
      </div>
    );
  }

  if (variant === "dashboard") {
    return (
      <div
        className="fixed z-[500]"
        style={{
          ...getPositionStyles,
          transform: "translateZ(0) scale(1)",
          opacity: 1,
          transition: "transform 0.2s ease-out",
          willChange: "transform",
          backfaceVisibility: "hidden",
          perspective: "1000px",
          pointerEvents: "auto",
        }}
      >
        <div className="relative w-[56px] h-[56px]">
          {gradientBorderCircleButton}
          {hasNewMessages && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF4F4F] rounded-full animate-pulse flex items-center justify-center" />
          )}
        </div>
      </div>
    );
  }


  return (
    <LazyMotion features={domAnimation}>
      <m.div
        className="fixed z-[500]"
        style={{
          ...getPositionStyles,
          pointerEvents: "auto",
          transform: "translateZ(0)",
          willChange: "transform",
        }}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <div className="relative">
          <button
            id="support-btn"
            className={`rounded-[9999px] border-2 border-[#3541ED] bg-[#161616] px-4 py-3 flex items-center gap-4 focus:outline-none transition-all duration-300 w-[300px] ${hasNewMessages ? "animate-pulse" : ""}`}
            style={{ boxShadow: "none" }}
            aria-label={buttonTitle}
            onClick={onClick}
            tabIndex={0}
            type="button"
          >
            <img
              src={AI_CHAT_AVATAR}
              alt=""
              className="h-10 w-10 flex-shrink-0 object-contain"
              width={40}
              height={40}
            />
            <div className="flex flex-1 flex-col items-start gap-0.5 text-left">
              <span className="text-[15px] font-bold text-[#767EF6]">
                {buttonTitle}
              </span>
              <span className="text-[12px] font-normal text-[#FFFFFF] line-clamp-1">
                {buttonSubtitle}
              </span>
            </div>
            <CircleArrowRight
              size={28}
              className="flex-shrink-0 text-[#3541ED]"
              strokeWidth={2}
            />
          </button>
        </div>

        {hasNewMessages && (
          <div className="absolute -top-1 right-3 w-4 h-4 bg-[#FF4F4F] rounded-full animate-pulse" />
        )}
      </m.div>
    </LazyMotion>
  );
}
