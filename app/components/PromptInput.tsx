"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { safeEncodeURIComponent } from "../lib/urlUtils";
import {
  savePromptImmediately,
  getUserIp,
  getEmailByIp,
} from "@/lib/promptPersistence";
import logger from "@/lib/logger";
import { useAuthCheck, fetchUserAuth } from "@/app/lib/authUtils";

interface PromptInputProps {
  className?: string;
  isHeroMode?: boolean;
}

const PromptInput: React.FC<PromptInputProps> = ({
  className,
  isHeroMode: externalHeroMode = true,
}) => {
  const router = useRouter();
  const t = useTranslations("PromptInput");
  const { isAuthenticated } = useAuthCheck();
  const [prompt, setPrompt] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [maxWidth, setMaxWidth] = useState(800);
  const [isHeroMode, setIsHeroMode] = useState(externalHeroMode);
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isRestoringState, setIsRestoringState] = useState(true);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const heroAnchorRef = useRef<HTMLDivElement>(null);
  const prevHeroModeRef = useRef<boolean>(externalHeroMode);

  // Character limit constant
  const CHARACTER_LIMIT = 10000;
  const characterCount = prompt.length;
  const isOverLimit = characterCount > CHARACTER_LIMIT;

  const showcaseTexts = useMemo(
    () => [
      t("showcaseTexts.rsiDivergence"),
      t("showcaseTexts.movingAverage"),
      t("showcaseTexts.volumeBreakout"),
      t("showcaseTexts.trendFollowing"),
      t("showcaseTexts.volatilityStrategy"),
    ],
    [t]
  );

  // Smooth fade transition effect
  useEffect(() => {
    if (!isHeroMode || isMobile || isExpanded) {
      setDisplayText(t("collapsedText"));
      return;
    }

    const cycleTexts = () => {
      setCurrentTextIndex(
        (prevIndex) => (prevIndex + 1) % showcaseTexts.length
      );
    };

    setDisplayText(showcaseTexts[currentTextIndex]);
    const intervalId = setInterval(cycleTexts, 3000);

    return () => clearInterval(intervalId);
  }, [isHeroMode, isMobile, isExpanded, currentTextIndex, showcaseTexts, t]);

  // Set mounted before first paint so hero input / portal do not pop in (CLS).
  useEffect(() => {
    setMounted(true);
  }, []);

  // Responsive width & device detection
  useEffect(() => {
    const updateWidth = () => {
      const screenWidth = window.innerWidth;
      setMaxWidth(Math.min(screenWidth * 0.9, 800));
      setIsMobile(screenWidth < 768);
      setIsMobileOrTablet(screenWidth < 1024);
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Initialize ref with current hero mode state
  useEffect(() => {
    if (!externalHeroMode) {
      setIsHeroMode(false);
      prevHeroModeRef.current = false;
      return;
    }

    if (heroAnchorRef.current) {
      const rect = heroAnchorRef.current.getBoundingClientRect();
      const inHero = rect.bottom > 60;
      setIsHeroMode(inHero);
      prevHeroModeRef.current = inHero;
    } else {
      const initialScrollY = window.scrollY;
      const heroThreshold = Math.max(window.innerHeight * 0.7, 500);
      const inHero = initialScrollY < heroThreshold;
      setIsHeroMode(inHero);
      prevHeroModeRef.current = inHero;
    }
  }, [externalHeroMode]);

  // Scroll detection for minimize effect
  useEffect(() => {
    if (!externalHeroMode) {
      setIsHeroMode(false);
      prevHeroModeRef.current = false;
      return;
    }

    let scrollTimeout: NodeJS.Timeout | null = null;
    const handleScroll = () => {
      if (scrollTimeout) return;
      scrollTimeout = setTimeout(() => {
        scrollTimeout = null;

        // If user is currently interacting with the input in hero mode, NEVER leave hero mode
        const isInteracting = isExpanded || (inputRef.current && document.activeElement === inputRef.current);
        if (prevHeroModeRef.current && isInteracting) {
          return;
        }

        let nowInHeroMode = true;
        if (heroAnchorRef.current) {
          const rect = heroAnchorRef.current.getBoundingClientRect();
          nowInHeroMode = rect.bottom > 60;
        } else {
          const scrollY = window.scrollY;
          const heroThreshold = Math.max(window.innerHeight * 0.7, 500);
          nowInHeroMode = scrollY < heroThreshold;
        }

        const prevHeroMode = prevHeroModeRef.current;

        // Update hero mode state
        setIsHeroMode(nowInHeroMode);

        // If transitioning from hero to non-hero mode and there's no content and not interacting, collapse it
        if (prevHeroMode && !nowInHeroMode && !prompt.trim() && !isInteracting) {
          setIsExpanded(false);
        }

        // Update ref for next scroll event
        prevHeroModeRef.current = nowInHeroMode;

        // If we're past hero and there's no content and expanded and not interacting, collapse it
        if (!nowInHeroMode && !prompt.trim() && isExpanded && !isInteracting) {
          setIsExpanded(false);
        }
      }, 100);
    };

    // Execute once initially without throttle
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (scrollTimeout) clearTimeout(scrollTimeout);
    };
  }, [externalHeroMode, prompt, isExpanded]);

  // Detect mobile menu open state
  useEffect(() => {
    const checkMobileMenu = () => {
      const menuOpen = document.body.hasAttribute("data-mobile-menu-open");
      setIsMobileMenuOpen(menuOpen);
    };

    // Check initially
    checkMobileMenu();

    // Watch for changes using MutationObserver
    const observer = new MutationObserver(checkMobileMenu);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-mobile-menu-open"],
    });

    return () => observer.disconnect();
  }, []);

  // Initialize user identification
  useEffect(() => {
    let isMounted = true;
    const initializeUser = async () => {
      try {
        const ip = await getUserIp();
        let email = null;
        if (ip) {
          email = await getEmailByIp(ip);
        }
        if (isMounted) setUserEmail(email);
      } catch (error) {
        logger.error("Error initializing user state", error);
      } finally {
        if (isMounted) setIsRestoringState(false);
      }
    };

    initializeUser();
    return () => { isMounted = false; };
  }, []);

  // Auto-grow textarea height
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      const textarea = inputRef.current;
      textarea.style.height = "auto";

      const lineHeight = 24;
      const maxHeight = lineHeight * 7; // ~168px max-height before vertical scrolling

      if (textarea.scrollHeight <= maxHeight) {
        textarea.style.overflowY = "hidden";
        textarea.style.height = `${textarea.scrollHeight}px`;
      } else {
        textarea.style.overflowY = "auto";
        textarea.style.height = `${maxHeight}px`;
      }
    } else if (!isExpanded && inputRef.current) {
      inputRef.current.style.height = "";
      inputRef.current.style.overflowY = "hidden";
    }
  }, [prompt, isExpanded]);

  // Focus textarea when expanded
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      if (document.activeElement !== inputRef.current) {
        inputRef.current.focus({ preventScroll: true });
      }
      const len = inputRef.current.value.length;
      if (len > 0)
        inputRef.current.setSelectionRange(len, len);
    }
  }, [isExpanded]);

  // Save prompt immediately when user types (debounced)
  useEffect(() => {
    if (!prompt.trim() || isRestoringState) return;

    let isMounted = true;

    const saveTimeout = setTimeout(async () => {
      try {
        const result = await savePromptImmediately(prompt.trim(), userEmail);
        if (!isMounted) return;
        if (!result.success) {
          setSaveError(result.error || "Failed to save prompt");
          setTimeout(() => { if (isMounted) setSaveError(null); }, 5000);
        } else {
          setSaveError(null);
        }
      } catch (error) {
        if (!isMounted) return;
        logger.error("Error saving prompt", error);
        setSaveError("Failed to save prompt");
        setTimeout(() => { if (isMounted) setSaveError(null); }, 5000);
      }
    }, 1000);

    return () => {
      isMounted = false;
      clearTimeout(saveTimeout);
    };
  }, [prompt, userEmail, isRestoringState]);

  const handleGenerate = async () => {
    if (!prompt.trim() || isOverLimit) return;

    try {
      const result = await savePromptImmediately(prompt.trim(), userEmail);
      if (!result.success) {
        logger.error("Failed to save prompt before generation", {
          error: result.error,
        });
      }
    } catch (error) {
      logger.error("Error saving prompt before generation", error);
    }

    const encodedPrompt = safeEncodeURIComponent(prompt.trim());
    if (typeof window !== "undefined") {
      localStorage.setItem("pendingAppPrompt", prompt.trim());
    }

    let authed = isAuthenticated;
    if (!authed) {
      try {
        const fresh = await fetchUserAuth(true);
        authed = fresh.isAuthenticated;
      } catch {
        authed = false;
      }
    }

    if (authed) {
      router.push(`/app?prompt=${encodedPrompt}`);
    } else {
      router.push("/login");
    }
  };

  const handleClick = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    inputRef.current?.focus({ preventScroll: true });
    setIsExpanded(true);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    // relatedTarget holds the element that is about to receive focus.
    // If it is a descendant of the current target, then it's a true blur
    const container = e.currentTarget.closest("[data-prompt-container='true']");
    if (container && e.relatedTarget && container.contains(e.relatedTarget as Node)) {
      return;
    }

    setTimeout(() => {
      // If the user's cursor is still in the textarea, keep it open!
      if (inputRef.current && document.activeElement === inputRef.current) {
        return;
      }

      if (!prompt.trim()) {
        setIsExpanded(false);
      }
    }, 150);
  };

  const inputComponent = (
    <m.div
      className={`${!isHeroMode ? "fixed bottom-6 px-4" : "w-full flex justify-center"
        } ${className ?? ""}`}
      initial={{
        opacity: !isHeroMode ? 0 : 1,
        x: !isHeroMode ? "-50%" : 0,
        y: !isHeroMode ? 20 : 0,
      }}
      animate={{
        opacity: 1,
        x: !isHeroMode ? "-50%" : 0,
        y: 0,
      }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      style={
        !isHeroMode
          ? {
            position: "fixed",
            bottom: "50px",
            left: "50%",
            zIndex: isMobileOrTablet ? 99998 : 100000,
          }
          : undefined
      }
    >
      <m.div
        initial={{ width: isHeroMode ? Math.min(maxWidth, 801) : 240 }}
        animate={{
          width: isExpanded
            ? Math.min(maxWidth, 801)
            : isHeroMode
              ? Math.min(maxWidth, 801)
              : 240,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative w-full max-w-[801px]"
      >
        <m.div
          data-prompt-container="true"
          onClick={!isExpanded ? handleClick : undefined}
          whileHover={
            isHeroMode && !isExpanded && !isMobile ? { scale: 1.02 } : {}
          }
          className={`bg-[#303030] border border-[#757171] focus-within:border-[#767EF6] focus-within:ring-2 focus-within:ring-[#767EF6]/20 rounded-[16px] overflow-hidden cursor-text transition-all duration-300 ${isExpanded
            ? "flex flex-col justify-between min-h-[105px] p-3 sm:p-3.5"
            : "flex items-center justify-between h-[55px] py-2 px-2 relative"
            }`}
        >
          {/* Always mounted single textarea - preserves focus and prevents iOS Safari keyboard dismissal */}
          <textarea
            ref={inputRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={isExpanded ? t("placeholder") : ""}
            onFocus={() => setIsExpanded(true)}
            onBlur={handleBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!isOverLimit) {
                  handleGenerate();
                }
              }
            }}
            rows={isExpanded ? 2 : 1}
            style={{ fontSize: "16px" }}
            aria-label="Ask PineGen"
            className={`outline-none resize-none font-normal leading-6 edit-scrollbar ${isExpanded
              ? "relative z-10 w-full text-[#FCFAFA] text-base sm:text-lg bg-transparent px-2 py-1 placeholder:text-gray-500 opacity-100"
              : "absolute inset-0 w-full h-full opacity-0 z-10 cursor-text px-4 py-3 text-base text-[#FCFAFA] bg-transparent"
              }`}
          />

          {isExpanded && (
            <div className="relative z-10 flex items-center justify-end pt-2">
              <m.button
                onClick={handleGenerate}
                onMouseDown={(e) => e.preventDefault()}
                disabled={!prompt.trim() || isOverLimit}
                aria-label="Submit Prompt"
                className={`w-[36px] h-[36px] rounded-[10px] flex items-center justify-center transition-all duration-300 shrink-0 ${!prompt.trim() || isOverLimit
                  ? "cursor-not-allowed opacity-50 bg-[#767EF6]"
                  : "cursor-pointer bg-[#767EF6] hover:bg-[#656BE0]"
                  }`}
                whileHover={
                  !prompt.trim() || isOverLimit ? {} : { scale: 1.05 }
                }
                whileTap={
                  !prompt.trim() || isOverLimit ? {} : { scale: 0.95 }
                }
              >
                <m.div>
                  <ArrowUpRight
                    size={20}
                    className="text-black"
                    strokeWidth={2.5}
                  />
                </m.div>
              </m.button>
            </div>
          )}

          {!isExpanded && (
            <>
              <div className="relative z-0 flex-1 text-base sm:text-lg px-4 sm:px-6 py-3 sm:py-4 select-none overflow-hidden flex items-center min-w-0 pointer-events-none">
                {isHeroMode && !isMobile ? (
                  <AnimatePresence mode="wait">
                    <m.span
                      key={currentTextIndex}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{
                        duration: 0.5,
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                      className="inline-block text-gray-400 font-normal whitespace-nowrap truncate"
                    >
                      {displayText}
                    </m.span>
                  </AnimatePresence>
                ) : (
                  <span className="text-gray-400 font-normal whitespace-nowrap truncate">
                    {t("collapsedText")}
                  </span>
                )}
              </div>

              <m.button
                onClick={handleClick}
                onMouseDown={(e) => e.preventDefault()}
                aria-label="Submit Prompt"
                className="relative z-20 w-[36px] h-[36px] rounded-[10px] flex items-center justify-center transition-all duration-300 shrink-0 cursor-pointer bg-[#767EF6] hover:bg-[#656BE0]"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <m.div>
                  <ArrowUpRight
                    size={20}
                    className="text-black"
                    strokeWidth={2.5}
                  />
                </m.div>
              </m.button>
            </>
          )}
        </m.div>

        {/* Character Counter */}
        <AnimatePresence>
          {isExpanded && characterCount > 0 && (
            <m.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{
                duration: 0.3,
                ease: [0.4, 0, 0.2, 1],
              }}
              className="mt-2 px-2 text-xs flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <m.span
                  className={`transition-colors duration-300 ${isOverLimit
                    ? "text-red-400 font-semibold"
                    : characterCount > CHARACTER_LIMIT * 0.9
                      ? "text-yellow-400"
                      : "text-gray-500"
                    }`}
                  animate={{
                    scale: [1, 1.05, 1],
                  }}
                  transition={{
                    duration: 0.2,
                    ease: "easeInOut",
                  }}
                  key={
                    isOverLimit
                      ? "red"
                      : characterCount > CHARACTER_LIMIT * 0.9
                        ? "yellow"
                        : "gray"
                  }
                >
                  {characterCount.toLocaleString()} /{" "}
                  {CHARACTER_LIMIT.toLocaleString()} characters
                </m.span>
                {isOverLimit && (
                  <m.span
                    initial={{ opacity: 0, scale: 0.8, x: -10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8, x: -10 }}
                    transition={{
                      duration: 0.3,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    className="text-red-400 text-xs"
                  >
                    • Character limit exceeded
                  </m.span>
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </m.div>
    </m.div >
  );

  // Hero: reserve layout on SSR / first pass; interactivity attaches after mount.
  if (!mounted && externalHeroMode) {
    return (
      <div
        ref={heroAnchorRef}
        className={`w-full flex justify-center ${className ?? ""}`}
        aria-hidden
      >
        <div className="relative w-full max-w-[801px]">
          <div className="flex h-[55px] items-center rounded-[16px] border border-[#757171] bg-[#303030] px-2 py-2">
            <div className="flex-1 px-4 py-3 text-base text-gray-400 sm:px-6 sm:text-lg sm:py-4">
              {t("collapsedText")}
            </div>
            <div className="mr-1 h-[36px] w-[36px] rounded-[10px] bg-[#767EF6]" />
          </div>
        </div>
      </div>
    );
  }

  if (!mounted) {
    return null;
  }

  // Hide input bar when mobile menu is open (only for fixed/floating mode)
  if (!isHeroMode && isMobileMenuOpen) {
    return null;
  }

  if (!isHeroMode && mounted) {
    return (
      <>
        {/* Placeholder to reserve space and prevent layout shifts (CLS) when floating */}
        {externalHeroMode && (
          <div ref={heroAnchorRef} className="w-full h-[57px]" aria-hidden />
        )}
        {createPortal(<LazyMotion features={domAnimation}>{inputComponent}</LazyMotion>, document.body)}
      </>
    );
  }

  return (
    <div ref={heroAnchorRef} className="w-full flex justify-center">
      <LazyMotion features={domAnimation}>{inputComponent}</LazyMotion>
    </div>
  );
};

export default PromptInput;
