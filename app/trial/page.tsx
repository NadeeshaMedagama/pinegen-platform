"use client";
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  Suspense,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "@/lib/routes";
import CountrySwitcher from "../components/CountrySwitcher";
import { useTranslations } from "next-intl";
import { LocaleProvider } from "../lib/LocaleProvider";
import {
  FiArrowUp,
  FiCheck,
  FiMic,
} from "react-icons/fi";
import { FaSquare } from "react-icons/fa";
import { GoGear } from "react-icons/go";
import ImageZoomModal from "../components/landing/ImageZoomModal";
import { RxHamburgerMenu } from "react-icons/rx";
import { IoMdClose } from "react-icons/io";
import { CircleAlert, CircleArrowDown, Ban, Info, ChevronDown, Paperclip, X } from "lucide-react";
import FloatingCursor from "../components/FloatingCursor";
import { safeGetURLParam } from "../lib/urlUtils";
import { TypewriterCode } from "../app/components/code/TypewriterCode";
import { TypewriterText } from "../app/components/utils/TypewriterText";
import { motion, AnimatePresence } from "framer-motion";
import { simplifyPromptForRetry } from "../app/utils/inputHelpers";
import { LoadingBar } from "../app/components/status/LoadingBar";
import { PipelineStatusCard } from "../app/components/status/pipeline-animations/PipelineStatusCard";
import {
  validateImageFile,
  fileToBase64DataUri,
  extractImagesFromClipboard,
} from "../app/utils/imageUtils";
import {
  getLastPromptState,
  getUserIp as getUserIpFromPersistence,
  getEmailByIp as getEmailByIpFromPersistence,
} from "@/lib/promptPersistence";
import getConfig from "../utils/config";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
// Server-side logging for generate page
import { generateLogger } from "@/lib/generateLogger";
import TradingStrategy from "../components/landing/tradingStrategy";
import StartBuilding from "../components/landing/startBuilding";
import { getTrialRequestHeaders, getOrCreateTrialDeviceId } from "@/lib/trialDeviceId";
import {
  EXCLUSIVE_PANEL_IDS,
  useExclusivePanel,
} from "@/app/lib/ExclusivePanelContext";


// test for revert code

const ChatThinkingSpinner = () => (
  <div className="flex flex-col items-center justify-center w-full h-32">
    <div className="flex space-x-2 mt-8">
      <span
        className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
        style={{ animationDelay: "0ms" }}
      ></span>
      <span
        className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
        style={{ animationDelay: "150ms" }}
      ></span>
      <span
        className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
        style={{ animationDelay: "300ms" }}
      ></span>
    </div>
  </div>
);

// Utility functions from Hero.tsx
const getDeviceType = (): "desktop" | "mobile" | "tablet" | "unknown" => {
  if (typeof navigator !== "undefined") {
    const ua = navigator.userAgent;
    if (
      /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
    ) {
      return "mobile";
    }
  }
  return "desktop"; // API expects desktop | mobile | tablet | unknown
};

const TRIAL_CREDIT_STORAGE_KEY = "trialCreditUsage";

// Utility function to round credits up (ceiling) to 4 decimal places for calculations
const roundCreditsCeiling = (value: number): number => {
  return Math.ceil(value * 10000) / 10000;
};

// Utility function to format credits for display - show 1 decimal place
const formatCredits = (value: number): string => {
  return value.toFixed(1);
};

const TRIAL_CREDIT_TOTAL = 5;

async function fetchTrialCreditBalance(apiUrl: string): Promise<{
  used: number;
  total: number;
} | null> {
  try {
    const headers = getTrialRequestHeaders();
    const res = await fetch(`${apiUrl}/trial/credit-balance`, {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== "object") return null;
    const total =
      typeof data.total === "number" ? data.total : TRIAL_CREDIT_TOTAL;
    // Use backend values as-is for accurate display (no rounding)
    const used =
      typeof data.used === "number"
        ? data.used
        : typeof data.remaining === "number"
          ? Math.max(0, total - data.remaining)
          : 0;
    return { used, total };
  } catch (err) {
    return null;
  }
}

// MinimalHeader for /trial - same country switcher as the landing page Header
const MinimalHeader = () => {
  const { getLocalizedRoute } = useLocalizedRoute();
  const t = useTranslations("Generate");
  const { activePanelId, openPanel, closePanel } = useExclusivePanel();
  const P = EXCLUSIVE_PANEL_IDS;
  const mobileMenuOpen = activePanelId === P.HEADER_MOBILE_MENU;

  const toggleMobileMenu = () => {
    if (mobileMenuOpen) closePanel(P.HEADER_MOBILE_MENU);
    else openPanel(P.HEADER_MOBILE_MENU);
  };

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && mobileMenuOpen) {
        closePanel(P.HEADER_MOBILE_MENU);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [mobileMenuOpen, closePanel]);

  return (
    <>
      {/* Fixed Header - Full Width - Same as main Header */}
      <header className="fixed top-0 left-0 right-0 w-full z-[100001] lg:z-[99999] bg-[#191919] py-[10px]">
        <div className="w-full h-16 flex items-center justify-between px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
          {/* Logo - Same as main Header */}
          <Link
            href={getLocalizedRoute(ROUTES.HOME)}
            className="flex items-center flex-shrink-0  "
            aria-label="PineGen AI - Home"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-header.webp"
              alt="PineGen AI"
              width={180}
              height={48}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              className="h-full w-auto max-w-[180px] sm:max-w-[200px] md:max-w-[220px] lg:max-w-[240px] object-contain object-left"
            />
          </Link>

          {/* Desktop Navigation - Hidden (not showing links) */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8 flex-grow justify-center">
            {/* Navigation links hidden for /trial page */}
          </nav>

          {/* Desktop Right Side Actions - Hidden on mobile - Same as main Header */}
          <div className="hidden lg:flex items-center gap-4 flex-shrink-0">
            <CountrySwitcher isMobile={false} />

            {/* Sign Up Button - Same styling as GetStartedButton (login button) */}
            <Link
              href={ROUTES.SIGNUP}
              className="bg-[#3541ED] text-[#FFFFFF] font-semibold hover:bg-[#3541ED]/90 transition-colors duration-200 px-[50px] py-[10px] text-[18px] rounded-[25px] whitespace-nowrap"
            >
              {t("signUp")}
            </Link>
          </div>

          {/* Mobile Right Side Actions - Visible only below 1024px - Same as main Header */}
          <div className="lg:hidden flex items-center gap-2 flex-shrink-0">
            <CountrySwitcher isMobile={true} />

            {/* Mobile Menu Button */}
            <button
              onClick={toggleMobileMenu}
              className="p-2 text-white hover:text-white/80 transition-colors duration-200 flex-shrink-0"
              aria-label="Toggle mobile menu"
            >
              <RxHamburgerMenu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay - Only visible below 1024px; min-h-dvh ensures full coverage on mobile with dynamic address bar */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[100002] min-h-[100dvh]"
          style={{ minHeight: "100dvh" }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm sm:left-0 sm:right-auto sm:w-1/2"
            onClick={() => closePanel(P.HEADER_MOBILE_MENU)}
          />

          {/* Menu Content - touch scroll on real devices */}
          <div
            className="relative bg-[#191919] w-full h-full sm:w-1/2 sm:ml-auto overflow-y-auto"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {/* Header with Logo and Close Button - same as main header (image only) */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-[#D2D1D1]/20">
              <Link
                href={getLocalizedRoute(ROUTES.HOME)}
                className="flex items-center flex-shrink-0"
                aria-label="PineGen AI - Home"
              >
                <Image
                  src="/logo-header.webp"
                  alt="PineGen AI"
                  width={180}
                  height={48}
                  className="h-full w-auto max-w-[260px] object-contain object-left"
                  priority
                />
              </Link>
              <button
                onClick={() => closePanel(P.HEADER_MOBILE_MENU)}
                className="p-2 text-[#D2D1D1] hover:text-white transition-colors duration-200"
                aria-label="Close mobile menu"
              >
                <IoMdClose className="w-6 h-6" />
              </button>
            </div>

            {/* Mobile Navigation Links */}
            <div className="px-4 py-4 space-y-4 mt-auto">
              <Link
                href={ROUTES.SIGNUP}
                className="block w-full px-4 py-3 bg-[#3541ED] text-white font-semibold rounded-lg text-center hover:bg-[#3541ED]/90 transition-colors"
                onClick={() => closePanel(P.HEADER_MOBILE_MENU)}
              >
                {t("signUp")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Utility function to process and format backtest data
const processBacktestData = (
  backtestDataRaw: any,
): {
  total_pnl: string;
  max_drawdown_value: string;
  max_drawdown_pct: string;
  total_trades: string;
  win_rate: string;
  profit_factor: string;
} | null => {
  if (!backtestDataRaw) return null;

  // Handle both direct backtest object and nested structure
  const backtest = backtestDataRaw.backtest || backtestDataRaw;

  // Check if backtest data is valid (has at least one meaningful value)
  const totalPnlUsd = backtest.total_pnl_usd ?? 0;
  const totalPnlPercentage = backtest.total_pnl_percentage ?? 0;
  const maxDrawdown = backtest.max_equity_drawdown ?? 0;
  const maxDrawdownPct = backtest.max_equity_drawdown_percentage ?? 0;
  const totalTrades = backtest.total_trades ?? 0;
  const profitableTradesPct = backtest.profitable_trades_percentage ?? 0;
  const profitFactor = backtest.profit_factor ?? 0;

  // If all values are zero/empty, consider it as no backtest data
  if (
    totalPnlUsd === 0 &&
    totalPnlPercentage === 0 &&
    maxDrawdown === 0 &&
    maxDrawdownPct === 0 &&
    totalTrades === 0 &&
    profitableTradesPct === 0 &&
    profitFactor === 0
  ) {
    return null;
  }

  // Format values for display
  const formatPnl = (usd: number, pct: number) => {
    if (usd === 0 && pct === 0) return "-";
    const sign = usd >= 0 ? "+" : "";
    return `${sign}$${usd.toFixed(2)} (${sign}${pct.toFixed(2)}%)`;
  };

  const formatDrawdown = (value: number) => {
    if (value === 0) return "-";
    return `$${Math.abs(value).toFixed(2)}`;
  };

  const formatDrawdownPct = (pct: number) => {
    if (pct === 0) return "-";
    return `${Math.abs(pct).toFixed(2)}%`;
  };

  const formatWinRate = (pct: number) => {
    return `${pct.toFixed(2)}%`;
  };

  const formatProfitFactor = (factor: number) => {
    return factor.toFixed(2);
  };

  return {
    total_pnl: formatPnl(totalPnlUsd, totalPnlPercentage),
    max_drawdown_value: formatDrawdown(maxDrawdown),
    max_drawdown_pct: formatDrawdownPct(maxDrawdownPct),
    total_trades: totalTrades > 0 ? totalTrades.toString() : "-",
    win_rate: formatWinRate(profitableTradesPct),
    profit_factor: formatProfitFactor(profitFactor),
  };
};

const trackUserAction = async (click = false, promptInput = "") => {
  try {
    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceType: getDeviceType(),
        ...(click && { click: true }),
        ...(promptInput && { promptInput }),
      }),
    });
  } catch (err) {
    // Optionally handle tracking errors (usually you can ignore)
    generateLogger.error("Tracking error", err, { action: "trackUserAction" });
  }
};

const getUserIp = async () => {
  try {
    const res = await fetch("/api/get-ip");
    const contentType = res.headers.get("content-type");
    if (!res.ok || !contentType?.includes("application/json")) {
      return null;
    }
    const text = await res.text();
    const data = JSON.parse(text) as { ip?: string };
    return data.ip ?? null;
  } catch {
    return null;
  }
};

const getEmailByIp = async (ip: string) => {
  try {
    const res = await fetch("/api/auth/email-by-ip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ip }),
    });
    const contentType = res.headers.get("content-type");
    if (!res.ok || !contentType?.includes("application/json")) {
      return null;
    }
    const text = await res.text();
    const data = JSON.parse(text) as { email?: string };
    return data.email ?? null;
  } catch {
    return null;
  }
};


const GeneratePageContent = () => {
  const TRADING_VIEW_CROP_TOP_PX = 32;
  const TRADING_VIEW_CROP_BOTTOM_PX = 60;
  const TRADING_VIEW_IMAGE_INSET_PX = 8;
  const t = useTranslations("Generate");
  const { getLocalizedRoute } = useLocalizedRoute();
  const [prompt, setPrompt] = useState("");
  const promptRef = useRef<string>(prompt);
  useEffect(() => {
    promptRef.current = prompt;
  }, [prompt]);
  const [userPrompt, setUserPrompt] = useState("");
  const [showUserPrompt, setShowUserPrompt] = useState(false);
  const [isUserPromptExpanded, setIsUserPromptExpanded] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [explanation, setExplanation] = useState(""); // For Explain/Other/Chat types
  const [chartImage, setChartImage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [error, setError] = useState("");
  const [showCopied, setShowCopied] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  // Internal tracking for response type and explanation (not displayed in UI)
  const responseTypeRef = useRef<string>("Generate"); // Track detected type: "Generate", "Explain", "Other"
  const explanationRef = useRef<string>(""); // Track explanation for Explain/Other types
  const router = useRouter();
  const searchParams = useSearchParams();
  const trialStartedTrackedRef = useRef(false);
  const trialEndedTrackedRef = useRef(false);
  const isResendingRef = useRef(false); // Prevent infinite loops
  const handleResendRequestRef = useRef<
    ((requestBody: any, promptToUse: string) => Promise<void>) | null
  >(null);
  const [serverBusy, setServerBusy] = useState(false);
  const [serverAvailable, setServerAvailable] = useState(false);
  const pollServerStatus = useRef<NodeJS.Timeout | null>(null);
  const [sendButtonState, setSendButtonState] = useState<
    "idle" | "generating" | "compiling" | "image-loading"
  >("idle");
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStatus, setGenerationStatus] = useState("Processing...");
  // Backtest data state
  const [codeResetKey, setCodeResetKey] = useState<number>(0); // For /app TypewriterCode reset (same as /app)
  // Key that increments each request so visual results (chart + backtest) are scoped to the current request only
  const [chartGenerationKey, setChartGenerationKey] = useState<number>(0);
  const [backtestData, setBacktestData] = useState<{
    total_pnl: string;
    max_drawdown_value: string;
    max_drawdown_pct: string;
    total_trades: string;
    win_rate: string;
    profit_factor: string;
  } | null>(null);
  const hasAutoGeneratedRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputTextareaRef = useRef<HTMLTextAreaElement>(null);
  const multiRowInputTextareaRef = useRef<HTMLTextAreaElement>(null);
  const showMultiRowInputRef = useRef(false);
  const singleRowWidthRef = useRef<number>(0);
  const chatInputContainerRef = useRef<HTMLDivElement | null>(null);
  const savedCursorPositionRef = useRef<number | null>(null);
  const savedSelectionStartRef = useRef<number | null>(null);
  const savedSelectionEndRef = useRef<number | null>(null);
  const shouldRestoreCursorRef = useRef(false);
  const [showCharLimitError, setShowCharLimitError] = useState(false);
  const [showMultiRowInput, setShowMultiRowInput] = useState(false);
  const [singleRowHeight, setSingleRowHeight] = useState<number>(24);
  const [textareaHeight, setTextareaHeight] = useState(72);
  const [showCreditLimitPopup, setShowCreditLimitPopup] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Function to check if input exceeds one row - wrapper to use refs
  const checkInputRows = useCallback(
    (text: string) => {
      // Reset to single row if input is empty
      if (!text.trim()) {
        setShowMultiRowInput(false);
        showMultiRowInputRef.current = false;
        setSingleRowHeight(24);
        return;
      }

      // Check if text has manual newlines
      const hasNewlines = text.includes("\n");

      // Save single row width when available
      if (
        inputTextareaRef.current &&
        inputTextareaRef.current.offsetWidth > 0
      ) {
        singleRowWidthRef.current = inputTextareaRef.current.offsetWidth;
      }

      // Determine single row available width for mode switching decision
      let singleRowAvailableWidth = singleRowWidthRef.current;
      if (!singleRowAvailableWidth || singleRowAvailableWidth <= 0) {
        if (
          chatInputContainerRef.current &&
          chatInputContainerRef.current.offsetWidth > 0
        ) {
          singleRowAvailableWidth = Math.max(
            chatInputContainerRef.current.offsetWidth - 120,
            200,
          );
        } else {
          singleRowAvailableWidth = 600;
        }
      }

      const activeTextarea = showMultiRowInputRef.current
        ? multiRowInputTextareaRef.current
        : inputTextareaRef.current;

      const textarea =
        activeTextarea ||
        inputTextareaRef.current ||
        multiRowInputTextareaRef.current;

      const computedStyle = textarea
        ? window.getComputedStyle(textarea)
        : null;
      const fontFamily =
        computedStyle?.fontFamily ||
        'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      const fontSize = computedStyle?.fontSize || "16px";
      const fontWeight = computedStyle?.fontWeight || "400";
      const letterSpacing = computedStyle?.letterSpacing || "normal";
      const lineHeight = 24;

      // Measure text height using a hidden off-DOM clone
      const tempDiv = document.createElement("div");
      tempDiv.style.cssText = `
        position: absolute;
        visibility: hidden;
        white-space: pre-wrap;
        word-wrap: break-word;
        font-family: ${fontFamily};
        font-size: ${fontSize};
        font-weight: ${fontWeight};
        line-height: ${lineHeight}px;
        letter-spacing: ${letterSpacing};
        box-sizing: border-box;
        padding: 0;
        margin: 0;
        border: 0;
        top: -9999px;
        left: -9999px;
      `;
      document.body.appendChild(tempDiv);

      try {
        // 1. Measure for single-row wrap decision (consistently using single-row width)
        tempDiv.style.width = `${singleRowAvailableWidth}px`;
        tempDiv.textContent = text;
        const singleRowTextHeight = tempDiv.offsetHeight;
        const singleRowLines = Math.ceil(singleRowTextHeight / lineHeight);

        // Switch to multi-row ONLY when text exceeds 2 lines
        const shouldShowMultiRow = singleRowLines > 2;
        setShowMultiRowInput(shouldShowMultiRow);
        showMultiRowInputRef.current = shouldShowMultiRow;

        if (!shouldShowMultiRow) {
          // In pill mode: 1 line = 24px, 2 lines = 48px
          const pillHeight = singleRowLines >= 2 ? 48 : 24;
          setSingleRowHeight(pillHeight);
        } else {
          // 2. If multi-row, calculate height based on multi-row width
          let multiRowAvailableWidth = singleRowAvailableWidth + 70;
          if (
            multiRowInputTextareaRef.current &&
            multiRowInputTextareaRef.current.offsetWidth > 0
          ) {
            multiRowAvailableWidth =
              multiRowInputTextareaRef.current.offsetWidth;
          } else if (
            chatInputContainerRef.current &&
            chatInputContainerRef.current.offsetWidth > 0
          ) {
            multiRowAvailableWidth = Math.max(
              chatInputContainerRef.current.offsetWidth - 48,
              240,
            );
          }

          tempDiv.style.width = `${multiRowAvailableWidth}px`;
          tempDiv.textContent = text;
          const multiRowTextHeight = tempDiv.offsetHeight;
          const multiRowLines = Math.ceil(multiRowTextHeight / lineHeight);

          // Calculate dynamic height: 72px for up to 3 lines, expanding up to 192px (8 rows)
          const calculatedHeight = Math.min(
            Math.max(multiRowLines * 24, 72),
            192,
          );
          setTextareaHeight(calculatedHeight);
        }
      } finally {
        // Always remove the temp node to prevent DOM memory leaks
        if (tempDiv.parentNode) {
          tempDiv.parentNode.removeChild(tempDiv);
        }
      }

    },
    [setShowMultiRowInput, setTextareaHeight],
  );

  // Reset textarea heights when input is cleared
  useEffect(() => {
    if (!prompt.trim()) {
      setSingleRowHeight(24);
      setTextareaHeight(72);
      setShowMultiRowInput(false);
      showMultiRowInputRef.current = false;
    }
  }, [prompt]);

  // Adjust textarea rows on external prompt changes (e.g. suggestions / retry)
  useEffect(() => {
    checkInputRows(prompt);
  }, [prompt, checkInputRows]);

  // Auto-focus textarea when switching between single-row and multi-row and restore cursor position.
  // Only runs when shouldRestoreCursorRef is true (i.e., the switch was triggered by user typing),
  // to avoid stealing focus after send/clear which would keep the mobile keyboard open.
  useEffect(() => {
    if (!shouldRestoreCursorRef.current) return;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const rafId = requestAnimationFrame(() => {
      timeoutId = setTimeout(() => {
        const activeTextarea = showMultiRowInputRef.current
          ? multiRowInputTextareaRef.current
          : inputTextareaRef.current;

        if (activeTextarea) {
          activeTextarea.focus();

          const currentLen = activeTextarea.value.length;
          const targetPos =
            savedCursorPositionRef.current !== null
              ? Math.min(savedCursorPositionRef.current, currentLen)
              : currentLen;

          const selectionStart =
            savedSelectionStartRef.current !== null
              ? Math.min(savedSelectionStartRef.current, currentLen)
              : targetPos;

          const selectionEnd =
            savedSelectionEndRef.current !== null
              ? Math.min(savedSelectionEndRef.current, currentLen)
              : targetPos;

          activeTextarea.setSelectionRange(selectionStart, selectionEnd);
          shouldRestoreCursorRef.current = false;
          savedCursorPositionRef.current = null;
          savedSelectionStartRef.current = null;
          savedSelectionEndRef.current = null;
        }
      }, 0);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [showMultiRowInput]);

  const shouldShowFloatingStatus =
    showSpinner ||
    isLoading ||
    sendButtonState !== "idle";
  const cleanedGeneratedCode = useMemo(() => {
    const compiledStatusTextPattern =
      /(?:^|\n)\s*(?:âœ…\s*)?Compiled\s*&\s*Ready\s*to\s*Use\s*(?:\r?\n)\s*This\s+Pine\s+Script\s+code\s+has\s+been\s+successfully\s+compiled\s+with\s+no\s+errors\.?\s*/gi;

    let code = generatedCode
      .replace(compiledStatusTextPattern, "\n")
      .replace(/^```[a-zA-Z]*\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/^\s*\n/, "")
      .trimEnd();

    // Strip markdown code block backticks if they wrap the entire code
    code = code.replace(/^```[a-zA-Z]*\n?/, "");
    code = code.replace(/\n?```$/, "");
    return code;
  }, [generatedCode]);
  const showCompiledSuccessBanner =
    sendButtonState === "idle" &&
    generationStatus === "Completed" &&
    generationProgress === 100 &&
    generatedCode.length > 0 &&
    cleanedGeneratedCode !== generatedCode;

  // Mobile detection for dropdown display
  useEffect(() => {
    if (typeof window === "undefined") return;

    const computeIsMobile = () => {
      const width = window.innerWidth;
      const isMobileUA =
        /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent,
        );
      const isMobileScreen = width < 1024; // Match /app page mobile breakpoint
      setIsMobile(isMobileScreen || isMobileUA);
    };

    computeIsMobile();
    window.addEventListener("resize", computeIsMobile);
    window.addEventListener("orientationchange", computeIsMobile);

    return () => {
      window.removeEventListener("resize", computeIsMobile);
      window.removeEventListener("orientationchange", computeIsMobile);
    };
  }, []);

  // Character limit constant
  const CHAR_LIMIT = 10000;

  // Animate prompt bar in
  const [promptBarVisible, setPromptBarVisible] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isRestoringState, setIsRestoringState] = useState(true);

  const [creditUsage, setCreditUsage] = useState<{
    used: number;
    total: number;
  }>({ used: 0, total: 5 });

  useEffect(() => {
    if (trialStartedTrackedRef.current) return;
    trialStartedTrackedRef.current = true;
    const entry = searchParams.get("entry") || "anonymous";

  }, [searchParams]);

  useEffect(() => {
    if (creditUsage.total <= 0) return;
    if (creditUsage.used < creditUsage.total) return;
    if (trialEndedTrackedRef.current) return;
    trialEndedTrackedRef.current = true;

  }, [creditUsage.used, creditUsage.total]);

  // Voice recording state and refs
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Image upload state and handlers
  const [trialImages, setTrialImages] = useState<string[]>([]);
  const trialFileInputRef = useRef<HTMLInputElement>(null);
  const [trialImageError, setTrialImageError] = useState<string | null>(null);
  const [isProcessingTrialImage, setIsProcessingTrialImage] = useState(false);
  const [isTrialDragging, setIsTrialDragging] = useState(false);

  const handleTrialImageFiles = async (files: FileList | File[]) => {
    setTrialImageError(null);
    setIsProcessingTrialImage(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const validation = validateImageFile(file);
        if (!validation.valid) {
          setTrialImageError(validation.error || "Invalid image");
          setTimeout(() => setTrialImageError(null), 4000);
          continue;
        }
        const dataUri = await fileToBase64DataUri(file);
        setTrialImages((prev) => [...prev, dataUri]);
      }
    } catch (err) {
      console.error("Failed to process image:", err);
      setTrialImageError("Failed to process image. Please try again.");
      setTimeout(() => setTrialImageError(null), 4000);
    } finally {
      setIsProcessingTrialImage(false);
      if (trialFileInputRef.current) {
        trialFileInputRef.current.value = "";
      }
    }
  };

  const handleTrialPaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const images = extractImagesFromClipboard(e);
    if (images.length > 0) {
      e.preventDefault();
      await handleTrialImageFiles(images);
    }
  };

  const recognitionRef = useRef<any>(null);
  const isManualStopRef = useRef(false);
  const lastInterimTextRef = useRef("");
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const streamReaderRef =
    useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const activeStreamThreadIdRef = useRef<string | null>(null);
  const activePromptRef = useRef<string>("");
  const activeCodeRef = useRef<string>("");
  const isStreamStoppedRef = useRef<boolean>(false);
  // Synchronous single-flight lock to prevent duplicate concurrent requests.
  const requestInFlightRef = useRef<boolean>(false);
  // Tracks the latest active request so late events from older requests are ignored
  const latestRequestIdRef = useRef(0);
  // Bumped on each new stream and on stop so stale async work cannot block resubmits.
  const streamGenerationRef = useRef(0);

  // On initial mount, hydrate credits from localStorage so refresh doesn't show 0/5
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(TRIAL_CREDIT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { used?: number; total?: number };
      if (typeof parsed.used === "number" && typeof parsed.total === "number") {
        setCreditUsage({ used: parsed.used, total: parsed.total || 5 });
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        setSpeechSupported(true);
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsRecording(true);
          isManualStopRef.current = false;
          lastInterimTextRef.current = "";
        };

        recognition.onresult = (event: any) => {
          let finalTranscript = "";
          let interimTranscript = "";

          for (let i = 0; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          if (interimTranscript) {
            let baseInput = promptRef.current;
            if (lastInterimTextRef.current) {
              baseInput = promptRef.current.slice(0, -lastInterimTextRef.current.length);
            }
            lastInterimTextRef.current = interimTranscript;
            const newValue = baseInput + interimTranscript;
            setPrompt(newValue);
          }

          if (finalTranscript) {
            if (silenceTimerRef.current) {
              clearTimeout(silenceTimerRef.current);
            }
            let baseInput = promptRef.current;
            if (lastInterimTextRef.current) {
              baseInput = promptRef.current.slice(0, -lastInterimTextRef.current.length);
            }
            lastInterimTextRef.current = "";
            const finalValue = baseInput + finalTranscript + " ";
            setPrompt(finalValue);

            silenceTimerRef.current = setTimeout(() => {
              if (!isManualStopRef.current && recognitionRef.current) {
                isManualStopRef.current = true;
                try {
                  recognitionRef.current.stop();
                } catch (error) {
                  generateLogger.error(
                    "Error stopping voice recognition (auto-stop)",
                    error,
                    { action: "voiceRecognitionAutoStop" },
                  );
                }
              }
            }, 1000);
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          isManualStopRef.current = false;
        };

        recognition.onerror = (event: any) => {
          setIsRecording(false);
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          switch (event.error) {
            case "not-allowed":
              setVoiceError(
                "Microphone access denied. Please allow microphone permissions.",
              );
              break;
            case "no-speech":
              setVoiceError("No speech detected. Please try again.");
              break;
            default:
              setVoiceError("Speech recognition error. Please try again.");
          }
          setTimeout(() => setVoiceError(null), 5000);
        };

        recognitionRef.current = recognition;
      }
    }
  }, [prompt]);

  // Toggle voice recording
  const toggleVoiceRecording = useCallback(async () => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      isManualStopRef.current = true;
      try {
        recognitionRef.current.stop();
      } catch (error) {
        generateLogger.error("Error stopping voice recognition", error, {
          action: "toggleVoiceRecording",
        });
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        recognitionRef.current.start();
      } catch (error) {
        generateLogger.error("Error starting voice recognition", error, {
          action: "toggleVoiceRecording",
        });
        setVoiceError("Failed to start recording. Please try again.");
        setTimeout(() => setVoiceError(null), 5000);
      }
    }
  }, [isRecording]);


  const handleStopStream = useCallback(async () => {

    streamGenerationRef.current += 1;
    latestRequestIdRef.current += 1;
    requestInFlightRef.current = false;

    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem("pendingAppPrompt")
      }
      catch { }
    }

    isStreamStoppedRef.current = true;
    if (streamReaderRef.current) {
      try {
        await streamReaderRef.current.cancel();
      } catch {
        // Reader already cancelled or closed
      }
      streamReaderRef.current = null;
    }
    const threadId = activeStreamThreadIdRef.current;
    const apiUrl = getConfig().BACKEND_URL;
    const isValidThreadId =
      threadId &&
      typeof threadId === "string" &&
      threadId.trim().length > 0 &&
      threadId !== "null" &&
      threadId !== "undefined";
    if (isValidThreadId && apiUrl) {
      fetch(`${apiUrl}/event/stop`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thread_id: String(threadId).trim() }),
      }).catch(() => { });
    }

    const stoppedPrompt = activePromptRef.current;
    if (stoppedPrompt) {
      void fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: threadId || undefined,
          deviceId: getOrCreateTrialDeviceId(),
          prompt: stoppedPrompt,
          responseType: "Generate",
          generatedCode: activeCodeRef.current || "",
          explanation: "",
          credits: 0.05,
          stopped: true,
        }),
      }).catch((e) => console.error("Failed to log stopped trial query:", e));
    }

    activeStreamThreadIdRef.current = null;
    activePromptRef.current = "";
    activeCodeRef.current = "";
    setShowSpinner(false);
    setIsLoading(false);
    setSendButtonState("idle");
    setGenerationStatus("idle");
    setGeneratedCode("");
    setExplanation("");
    setChartImage("");
    setBacktestData(null);
    setError("Generation Stopped - Start a New Request to Continue");
  }, []);

  // Persist credit usage locally whenever it changes so refresh keeps the latest value
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        TRIAL_CREDIT_STORAGE_KEY,
        JSON.stringify(creditUsage),
      );
    } catch {
      // Ignore storage errors
    }
  }, [creditUsage]);

  useEffect(() => {
    setPromptBarVisible(true);
    // Ensure clean initial state - no auto-restored content
    setGeneratedCode("");
    setExplanation("");
    setChartImage("");
    setUserPrompt("");
    setShowUserPrompt(false);
    setBacktestData(null);
    responseTypeRef.current = "Generate";
    explanationRef.current = "";
  }, []);

  // Initialize user identification and restore state
  useEffect(() => {
    const initializeUser = async () => {
      try {
        // Attempt to resolve authenticated user via auth token first
        let resolvedEmail: string | null = null;

        try {
          const authUserRes = await fetch("/api/auth/user", {
            method: "GET",
            headers: { "Cache-Control": "no-cache" },
          });
          if (authUserRes.ok) {
            const authUserData = await authUserRes.json();
            if (authUserData?.user?.email) {
              resolvedEmail = authUserData.user.email;
            }
          }
        } catch (authErr) {
          generateLogger.warn("Failed to resolve auth user via token", {
            error: authErr,
            action: "initializeUser",
          });
        }

        // Fallback: resolve email by IP if token lookup failed
        if (!resolvedEmail) {
          const ip = await getUserIpFromPersistence();
          let email = null;
          if (ip) {
            email = await getEmailByIpFromPersistence(ip);
          }
          resolvedEmail = email;
        }
        setUserEmail(resolvedEmail);

        // For trial mode (/trial), do NOT restore previous state
        // Only show content when user enters a prompt directly or from URL
        // This ensures a clean, empty state until user action
      } catch (error) {
        generateLogger.error("Error initializing user state", error, {
          action: "initializeUser",
        });
      } finally {
        setIsRestoringState(false);
      }
    };

    initializeUser();
  }, [searchParams]);

  // Handle URL parameters for prompt (only from landing page)
  useEffect(() => {
    // Only proceed if restoration is complete
    if (isRestoringState) return;

    const urlPrompt = safeGetURLParam(searchParams, "prompt");
    // Only auto-generate if there's a valid prompt in URL and we haven't already processed it
    if (urlPrompt && urlPrompt.trim() && !hasAutoGeneratedRef.current) {
      hasAutoGeneratedRef.current = true;

      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem("pendingAppPrompt")
        }
        catch { }
      }

      setPrompt(urlPrompt);
      setUserPrompt(urlPrompt);
      // Auto-generate if prompt is provided via URL (from landing page)
      // Small delay to ensure component is fully loaded
      setTimeout(() => {
        handleGenerateWithPrompt(urlPrompt.trim());
        // Clear the URL parameter after generation starts to prevent auto-generation on refresh
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("prompt");
        window.history.replaceState({}, "", newUrl.toString());
      }, 100);
    }
  }, [searchParams, isRestoringState]);

  // Handle code/explanation copy
  const handleCopy = async () => {
    const textToCopy = generatedCode ? cleanedGeneratedCode : explanation || "";
    navigator.clipboard.writeText(textToCopy);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 1200);
    // --- Feedback tracking logic (from CodeEditor) ---
    try {
      const ip = await getUserIp();
      let email = userEmail;
      if (!email && ip) {
        email = await getEmailByIp(ip);
        if (email) {
          setUserEmail(email);
        }
      }
      let shouldShowFeedback = true;
      try {
        const checkRes = await fetch("/api/copy-feedback/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ip, email }),
        });
        const checkData = await checkRes.json();
        if (
          checkData &&
          (checkData.showFeedback === false || checkData.recordId)
        ) {
          shouldShowFeedback = false;
          generateLogger.debug("Copy feedback check result", {
            checkData,
            shouldShowFeedback: false,
          });
        }
      } catch (err) {
        shouldShowFeedback = true;
      }
      if (shouldShowFeedback) {
        localStorage.setItem("showFeedbackOnReturn", "true");
        await fetch("/api/copy-feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
      }
    } catch (err) {
      // Ignore feedback errors
    }
  };

  // Server status polling
  const checkServerStatus = async () => {
    const apiUrl = getConfig().BACKEND_URL;
    try {
      const res = await fetch(`${apiUrl}/run/status`);
      const data = await res.json();
      return data.is_deepseek_running === false;
    } catch {
      return false;
    }
  };

  // Handle resend request
  const handleResendRequest = useCallback(
    async (requestBody: any, promptToUse: string) => {
      if (requestInFlightRef.current) {
        generateLogger.warn(
          "Request already in progress, skipping resend request",
          { promptPreview: String(promptToUse || "").substring(0, 50) },
        );
        return;
      }
      requestInFlightRef.current = true;
      const apiUrl = getConfig().BACKEND_URL;
      const requestId = ++latestRequestIdRef.current;

      setGeneratedCode("");
      setExplanation("");
      setChartImage("");
      setBacktestData(null);
      setChartGenerationKey((k) => k + 1);
      setLogs([]);
      setIsLoading(true);
      setShowSpinner(true);
      setError("");
      setSendButtonState("generating");

      try {
        const response = await fetch(`${apiUrl}/event/trial`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
            ...getTrialRequestHeaders(),
          },
          credentials: "include",
          body: JSON.stringify(requestBody),
        });

        if (!response.body) throw new Error("No response body");
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let partialCode = "";
        let done = false;

        while (!done) {
          const { value, done: streamDone } = await reader.read();
          done = streamDone;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            let lines = buffer.split(/\n\n/);
            buffer = lines.pop() || "";
            for (const line of lines) {
              if (!line.trim()) continue;
              const dataLine = line
                .split("\n")
                .find((l) => l.startsWith("data: "));
              if (!dataLine) continue;
              try {
                const eventData = JSON.parse(dataLine.replace("data: ", ""));

                // New LangGraph format: events have type and data fields only
                const eventType = eventData.type;
                const eventPayload = eventData.data || {};

                // Handle progress updates (type 1)
                if (
                  eventType === 1 ||
                  (typeof eventType === "number" && eventType === 1)
                ) {
                  const progressValue = eventPayload.progress || 0;
                  setGenerationProgress(progressValue);
                  if (eventPayload.message) {
                    setGenerationStatus(eventPayload.message);
                  }
                }

                // Handle node event types
                if (eventType === "code_generation") {
                  if (eventPayload.generated_code) {
                    partialCode = eventPayload.generated_code;
                    setSendButtonState("generating");
                    setGenerationStatus("Generating Code...");
                    setGeneratedCode(partialCode);
                  }
                } else if (eventType === "explain") {
                  setGenerationStatus("Generating Explanation...");
                  const explanationText = eventPayload.explanation || "";
                  if (explanationText) {
                    explanationRef.current = explanationText;
                    setExplanation(explanationText);
                  }
                } else if (eventType === "code_compile") {
                  setSendButtonState("compiling");
                  setGenerationStatus("Validating Your Script");
                  const compiledSuccessfully =
                    eventPayload.compiled_successfully;

                  if (compiledSuccessfully === true) {
                    setLogs((prev) => [
                      ...prev,
                      "Script Validated Successfully!",
                    ]);
                    setGenerationStatus("Script Validated Successfully!");
                  } else if (compiledSuccessfully === false) {
                    setLogs((prev) => [
                      ...prev,
                      "Validation Failed - Improving Script",
                    ]);
                    setGenerationStatus("Validation Failed - Improving Script");

                    // Check if exhausted
                    if (
                      eventPayload.status === "exhausted" ||
                      (eventPayload.compilation_errors &&
                        eventPayload.compilation_errors.length > 0)
                    ) {
                      // Extract and format actual compilation errors from backend
                      const compilationErrors =
                        eventPayload.compilation_errors || [];
                      let errorMessage = eventPayload.error || eventPayload.message || t("errors.compilationFailed");

                      if (
                        Array.isArray(compilationErrors) &&
                        compilationErrors.length > 0
                      ) {
                        const formattedErrors = compilationErrors
                          .map((error: any) => {
                            if (typeof error === "string") {
                              return error;
                            } else if (error && typeof error === "object") {
                              if (error.message) {
                                return error.message;
                              } else if (error.error) {
                                return error.error;
                              } else if (error.text) {
                                return error.text;
                              }
                              return JSON.stringify(error);
                            }
                            return String(error);
                          })
                          .filter((err: string) => err && err.trim())
                          .join("\n\n");

                        if (formattedErrors) {
                          errorMessage = formattedErrors;
                        }
                      }

                      setGeneratedCode("");
                      setError(errorMessage);
                      setShowSpinner(false);
                      setIsLoading(false);
                      setSendButtonState("idle");
                    }
                  } else {
                    setLogs((prev) => [...prev, "Validating Your Script"]);
                  }
                } else if (
                  eventType === "normalize_input" ||
                  eventType === "intent_classification" ||
                  eventType === "rewrite_query" ||
                  eventType === "retrieve_context"
                ) {
                  // Update status based on node type
                  let message = "";
                  switch (eventType) {
                    case "normalize_input":
                      message = "Preparing Your Request";
                      break;
                    case "intent_classification":
                      message = "Analyzing Your Request";
                      break;
                    case "rewrite_query":
                      message = "Refining Your Query";
                      break;
                    case "retrieve_context":
                      message = "Searching for Trading Logics";
                      break;
                  }
                  setLogs((prev) => [...prev, message]);
                  setGenerationStatus(message);
                } else if (eventType === "completed") {
                  // Final content is already accumulated from node events
                  const finalCode = partialCode;
                  const finalImageUrl = eventPayload.image_url;
                  const finalExplanation = explanationRef.current;
                  const finalResponseType = finalCode
                    ? "Generate"
                    : finalExplanation
                      ? "Explain"
                      : responseTypeRef.current;

                  responseTypeRef.current = finalResponseType;
                  if (finalExplanation) {
                    explanationRef.current = finalExplanation;
                    setExplanation(finalExplanation);
                  }

                  setGeneratedCode(finalCode);
                  if (finalImageUrl) setChartImage(finalImageUrl);
                  setShowSpinner(false);
                  setIsLoading(false);
                  setSendButtonState("idle");
                  // Set progress to 100% and completion status
                  setGenerationProgress(100);
                  setGenerationStatus("Completed");

                  void fetch("/api/trial", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      threadId: requestBody.thread_id || undefined,
                      deviceId: getOrCreateTrialDeviceId(),
                      prompt: promptToUse,
                      responseType: finalResponseType,
                      generatedCode: finalCode || "",
                      explanation: finalExplanation || "",
                      credits: 0.05,
                      stopped: false,
                    }),
                  }).catch((e) => console.error("Failed to log trial query:", e));

                  done = true;
                  break;
                } else if (eventType === "error") {
                  const errorMessage =
                    eventPayload.error || t("errors.somethingWentWrong");
                  setGeneratedCode("");
                  setError(errorMessage);
                  setShowSpinner(false);
                  setIsLoading(false);
                  setSendButtonState("idle");
                  done = true;
                  break;
                } else if (eventPayload.status) {
                  // Handle status updates from any node
                  setLogs((prev) => [...prev, eventPayload.status]);
                }
              } catch { }
            }
          }
        }
      } catch (err) {
        setGeneratedCode("");
        setError(t("errors.somethingWentWrong"));
        setShowSpinner(false);
        setIsLoading(false);
        setSendButtonState("idle");
      } finally {
        requestInFlightRef.current = false;
      }
    },
    [],
  ); // Empty deps - only uses setState functions

  // Store function in ref for access from callbacks
  useEffect(() => {
    handleResendRequestRef.current = handleResendRequest;
  }, [handleResendRequest]);

  // Handle prompt submit
  const handleGenerate = async () => {
    let promptToSend = prompt;
    if (!promptToSend.trim()) {
      return;
    }
    const imagesToSend = [...trialImages];
    setTrialImages([]);
    handleGenerateWithPrompt(promptToSend, imagesToSend);
  };

  // Handle clicking a predefined suggestion pill - populates input instead of auto-generating
  const handleSuggestionClick = (text: string) => {
    setPrompt(text);
    setShowCharLimitError(false);
    checkInputRows(text);
    requestAnimationFrame(() => {
      setTimeout(() => {
        const target = showMultiRowInputRef.current
          ? multiRowInputTextareaRef.current
          : inputTextareaRef.current;
        if (target) {
          target.focus();
          const len = text.length;
          target.setSelectionRange(len, len);
        }
      }, 0);
    });
  };

  const handleGenerateWithPrompt = async (promptToUse: string, imagesToUse?: string[]) => {
    const generationStartTime = Date.now();
    const requestId = ++latestRequestIdRef.current;

    if (!promptToUse.trim()) {
      generateLogger.warn("Empty prompt provided to handleGenerateWithPrompt");
      return;
    }
    if (requestInFlightRef.current) {
      generateLogger.warn(
        "Request lock active, skipping duplicate request",
        { promptPreview: promptToUse.substring(0, 50) },
      );
      return;
    }

    const streamGeneration = ++streamGenerationRef.current;
    isStreamStoppedRef.current = false;
    requestInFlightRef.current = true;
    activePromptRef.current = promptToUse;
    activeCodeRef.current = "";

    // Clear previous request's visual results so only the new request's data is shown
    setChartImage("");
    setBacktestData(null);
    setChartGenerationKey((k) => k + 1);

    // Log generation start
    await generateLogger.generationStart(
      promptToUse,
      "code",
      userEmail,
      creditUsage,
    );

    setUserPrompt(promptToUse);
    setShowUserPrompt(true);
    setPrompt(""); // Clear input immediately

    // Dismiss keyboard on iOS/mobile devices
    try {
      inputTextareaRef.current?.blur();
      multiRowInputTextareaRef.current?.blur();
      if (
        typeof document !== "undefined" &&
        document.activeElement instanceof HTMLElement
      ) {
        document.activeElement.blur();
      }
    } catch {
      // Safe no-op
    }

    // Reset textarea heights to default after sending message
    setTextareaHeight(72);
    setTimeout(() => {
      if (inputTextareaRef.current) {
        inputTextareaRef.current.style.height = "auto";
      }
      if (multiRowInputTextareaRef.current) {
        multiRowInputTextareaRef.current.style.height = "72px";
      }
    }, 0);
    setGeneratedCode("");
    setExplanation(""); // Reset explanation
    setLogs([]);
    // Reset internal tracking
    responseTypeRef.current = "Generate";
    explanationRef.current = "";
    setIsLoading(true);
    setShowSpinner(true);
    setError("");
    setServerBusy(false);
    setServerAvailable(false);
    setSendButtonState("generating");
    setGenerationProgress(0);
    setGenerationStatus("Preparing Your Request");
    try {
      const deviceType = getDeviceType();
      const ip = await getUserIp();
      let email = userEmail;
      if (!email && ip) {
        email = await getEmailByIp(ip);
        if (email) {
          setUserEmail(email);
        }
      }

      // Track generate button click per verified user
      const generateClickResponse = email
        ? await fetch("/api/generate-click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, source: "trial", deviceType }),
        }).catch((err) => {
          generateLogger.warn("generate-click tracking failed", {
            error: err,
            email,
            deviceType,
          });
          return null;
        })
        : null;

      // Log 400 errors from generate-click if they occur
      if (generateClickResponse && !generateClickResponse.ok) {
        generateLogger.warn("generate-click returned error", {
          status: generateClickResponse.status,
          statusText: generateClickResponse.statusText,
          email,
          deviceType,
        });
      }

      // test for redirect
      const preCheckRedirect =
        !!generateClickResponse && generateClickResponse.status === 403;

      const apiUrl = getConfig().BACKEND_URL;

      // Trial credits: check balance via backend (device ID in header/cookie)
      try {
        await generateLogger.info("Credit check initiated", {
          currentCredits: creditUsage.used,
          totalCredits: creditUsage.total,
        });
        const balance = await fetchTrialCreditBalance(apiUrl);
        if (balance) {
          setCreditUsage({ used: balance.used, total: balance.total });
          if (balance.used >= balance.total) {
            await generateLogger.creditCheck(
              "code",
              1.0,
              balance.used,
              balance.total,
              "blocked",
            );
            setCreditUsage({ used: balance.used, total: balance.total });
            setShowCreditLimitPopup(true);
            setShowSpinner(false);
            setIsLoading(false);
            setSendButtonState("idle");
            return;
          }
        }
      } catch (err) {
        generateLogger.error("Error checking trial credit balance", err);
        setError(t("errors.errorCheckingLimit"));
        setShowSpinner(false);
        setIsLoading(false);
        setSendButtonState("idle");
        return;
      }
      const promptedAt = new Date().toISOString();
      setCodeResetKey((k) => k + 1); // Reset code block for new generation (same as /app)
      await generateLogger.info("[Trial Stream] Starting stream request", {
        endpoint: `${apiUrl}/event/trial`,
        promptLength: promptToUse.length,
      });

      // Get or create threadId if user has email (for trial, we can use null for anonymous users)
      let threadId: string | null = null;
      if (email) {
        try {
          // Try to get the latest thread for this user
          const threadsRes = await fetch(
            `${apiUrl}/thread/list?email=${encodeURIComponent(email)}`,
            { cache: "no-store" },
          );
          if (threadsRes.ok) {
            const threadsData = await threadsRes.json();
            if (threadsData.threads && threadsData.threads.length > 0) {
              threadId = threadsData.threads[0]._id;
            } else {
              // Create a new thread if none exists
              const createRes = await fetch(`${apiUrl}/thread/create`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
              });
              if (createRes.ok) {
                const createData = await createRes.json();
                threadId = createData.threadId;
              }
            }
          }
        } catch (threadErr) {
          generateLogger.warn("Failed to get/create thread", {
            error: threadErr,
            email,
            action: "threadManagement",
          });
          // Continue without threadId for trial mode
        }
      }

      // Trial uses dedicated endpoint BACKEND_URL/event/trial (thread_id + prompt). Credits by device ID.
      const requestBody: {
        thread_id: string | null;
        user_prompt: string;
        user_selected_type: null;
        images?: string[] | null;
      } = {
        thread_id: threadId || null,
        user_prompt: promptToUse,
        user_selected_type: null, // Backend handles type detection
        ...(imagesToUse && imagesToUse.length > 0 ? { images: imagesToUse } : {}),
      };

      const backendCallStart = Date.now();
      await generateLogger.info("Sending request to backend API", {
        endpoint: `${apiUrl}/event/trial`,
        method: "POST",
        threadId: threadId || "null",
        queryLength: promptToUse.length,
        userSelectedType: null, // Backend handles type detection
        deviceType,
      });

      setLogs((prev) => [...prev, `â†’ POST ${apiUrl}/event/trial`]);

      isStreamStoppedRef.current = false;
      activeStreamThreadIdRef.current = threadId;

      const response = await fetch(`${apiUrl}/event/trial`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...getTrialRequestHeaders(),
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });
      const backendCallDuration = Date.now() - backendCallStart;
      await generateLogger.backendCall(
        `${apiUrl}/event/trial`,
        "POST",
        backendCallDuration,
        response.status,
        response.ok,
      );

      // Handle 400/402 (e.g. insufficient credits) and other HTTP errors
      if (!response.ok) {
        let errorData: {
          error?: string;
          message?: string;
          used?: number;
          total?: number;
        } = {};
        try {
          errorData = await response.json();
        } catch {
          // ignore
        }
        const errorMessage =
          errorData.error ||
          errorData.message ||
          `HTTP ${response.status}: ${response.statusText}`;
        if (response.status === 402 || response.status === 400) {
          const balance = await fetchTrialCreditBalance(apiUrl);
          if (balance) {
            setCreditUsage({ used: balance.used, total: balance.total });
          }
          setShowCreditLimitPopup(true);
          setShowSpinner(false);
          setIsLoading(false);
          setSendButtonState("idle");
        }
        await generateLogger.error(
          "Backend API error",
          new Error(errorMessage),
          {
            endpoint: `${apiUrl}/event/trial`,
            status: response.status,
            requestBody: JSON.stringify(requestBody),
          },
        );
        throw new Error(errorMessage);
      }

      if (!response.body) {
        await generateLogger.error(
          "No response body from backend",
          new Error("No response body"),
          { endpoint: `${apiUrl}/event/trial` },
        );
        throw new Error("No response body");
      }
      const reader = response.body.getReader();
      streamReaderRef.current = reader;
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let partialCode = "";
      let done = false;
      let iterationCount = 0;
      const MAX_ITERATIONS = 1000000;
      const startTime = Date.now();
      const MAX_DURATION = 300000; // 5 minutes

      await generateLogger.info(
        "[Trial Stream] Reading response body started",
        {
          action: "streamStart",
        },
      );
      while (
        !done &&
        streamGeneration === streamGenerationRef.current &&
        !isStreamStoppedRef.current &&
        iterationCount < MAX_ITERATIONS &&
        Date.now() - startTime < MAX_DURATION
      ) {
        iterationCount++;
        try {
          const { value, done: streamDone } = await reader.read();
          done = streamDone;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            let lines = buffer.split(/\n\n/);
            buffer = lines.pop() || "";
            for (const line of lines) {
              if (!line.trim()) continue;
              const dataLine = line
                .split("\n")
                .find((l) => l.startsWith("data: "));
              if (!dataLine) continue;
              try {
                const eventData = JSON.parse(dataLine.replace("data: ", ""));

                // New LangGraph format: events have type and data fields only (same as /app)
                const eventType = eventData.type;
                const eventPayload = eventData.data || {};

                await generateLogger.debug("[Trial Stream] event", {
                  eventType,
                  eventTypeOf: typeof eventType,
                  hasCode: !!(
                    eventPayload?.generated_code || eventPayload?.chunk
                  ),
                  hasProgress: eventPayload?.progress != null,
                });

                await generateLogger.streamEvent(
                  eventType,
                  eventData,
                  eventPayload.stage,
                  eventPayload.phase,
                );

                // Handle progress updates (type 1) - same as /event/trial
                if (
                  eventType === 1 ||
                  (typeof eventType === "number" && eventType === 1)
                ) {
                  const progressValue = eventPayload.progress || 0;
                  setGenerationProgress(progressValue);
                  if (eventPayload.message) {
                    setGenerationStatus(eventPayload.message);
                  }
                }

                // Numeric event types (same as /app useStreaming) for exact streaming behavior
                if (typeof eventType === "number") {
                  if (eventType === 3) {
                    // Code chunk - accumulate and update UI
                    const codeChunk = eventPayload.chunk || "";
                    partialCode += codeChunk;
                    activeCodeRef.current = partialCode;
                    setSendButtonState("generating");
                    setGeneratedCode(partialCode);
                    void generateLogger.debug("[Trial Stream] code chunk", {
                      chunkLength: codeChunk.length,
                      totalLength: partialCode.length,
                    });
                  } else if (eventType === 6) {
                    // Finished result - same as /app type 6
                    const success = eventPayload.success;
                    const hasStreamedCode =
                      partialCode && partialCode.trim().length > 0;
                    const generatedCodeFinal = hasStreamedCode
                      ? partialCode
                      : (eventPayload.generated_code || "");
                    const finalImageUrl = eventPayload.image_url;
                    const resultText = eventPayload.text;
                    if (resultText) explanationRef.current = resultText;
                    if (!success) {
                      const finalErrors =
                        eventPayload.errors ||
                        eventPayload.compilation_errors ||
                        [];
                      let errorMessage = eventPayload.error || eventPayload.message || t("errors.compilationFailed");
                      if (
                        Array.isArray(finalErrors) &&
                        finalErrors.length > 0
                      ) {
                        const formatted = finalErrors
                          .map((e: any) =>
                            typeof e === "string"
                              ? e
                              : (e?.message ?? e?.error ?? JSON.stringify(e)),
                          )
                          .filter((s: string) => s?.trim())
                          .join("\n\n");
                        if (formatted) errorMessage = formatted;
                      }
                      setGeneratedCode("");
                      setError(errorMessage);
                      setShowSpinner(false);
                      setIsLoading(false);
                      setSendButtonState("idle");
                      void generateLogger.warn("[Trial Stream] type 6 failed", {
                        errorMessage,
                      });
                      done = true;
                      break;
                    } else {
                      partialCode = generatedCodeFinal;
                      const backtestDataRaw = eventPayload.backtest || null;
                      const processedBacktestData =
                        processBacktestData(backtestDataRaw);
                      // Only update backtest summary if this is still the latest request
                      if (latestRequestIdRef.current === requestId) {
                        setBacktestData(processedBacktestData);
                      }
                      const finalResponseType = partialCode
                        ? "Generate"
                        : resultText
                          ? "Explain"
                          : responseTypeRef.current;
                      responseTypeRef.current = finalResponseType;
                      setSendButtonState("idle");
                      setGeneratedCode(partialCode);
                      if (finalImageUrl) setChartImage(finalImageUrl);
                      if (resultText) {
                        explanationRef.current = resultText;
                        setExplanation(resultText);
                      }
                      setShowSpinner(false);
                      setIsLoading(false);
                      setGenerationProgress(100);
                      setGenerationStatus("Completed");
                      setPrompt("");
                      if (inputTextareaRef.current)
                        inputTextareaRef.current.style.height = "auto";
                      if (multiRowInputTextareaRef.current)
                        multiRowInputTextareaRef.current.style.height = "72px";
                      setTextareaHeight(72);
                      void generateLogger.info(
                        "[Trial Stream] type 6 success",
                        {
                          codeLen: partialCode.length,
                          hasImage: !!finalImageUrl,
                        },
                      );
                      const generationDuration =
                        Date.now() - generationStartTime;
                      await generateLogger.generationEnd(
                        true,
                        generationDuration,
                        finalResponseType,
                        !!partialCode,
                        !!resultText,
                        !!finalImageUrl,
                      );
                      if (
                        email &&
                        (partialCode || finalImageUrl || resultText)
                      ) {
                        try {
                          let currentThreadId = threadId;
                          if (!currentThreadId) {
                            try {
                              const threadsRes = await fetch(
                                `${apiUrl}/thread/list?email=${encodeURIComponent(email)}`,
                                { cache: "no-store" },
                              );
                              if (threadsRes.ok) {
                                const threadsData = await threadsRes.json();
                                if (threadsData.threads?.length > 0)
                                  currentThreadId = threadsData.threads[0]._id;
                              }
                            } catch (_) { }
                          }
                          if (currentThreadId) {
                            await fetch(`${apiUrl}/thread/update`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                threadId: currentThreadId,
                                query: promptToUse,
                                code: partialCode || "",
                                image_url: finalImageUrl || "",
                                explanation: resultText || "",
                                type: finalResponseType || "Generate",
                                backtest: backtestDataRaw || null,
                              }),
                            }).catch(() => { });
                          }
                          await fetch("/api/general-click", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              email,
                              promptInput: promptToUse,
                              generatedCode: partialCode,
                              deviceType,
                              promptedAt,
                              repliedAt: new Date().toISOString(),
                            }),
                          }).catch(() => { });
                        } catch (_) { }
                      }
                      await trackUserAction(false, promptToUse);
                      void fetch("/api/trial", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          threadId: threadId || undefined,
                          deviceId: getOrCreateTrialDeviceId(),
                          prompt: promptToUse,
                          responseType: finalResponseType,
                          generatedCode: partialCode || "",
                          explanation: resultText || "",
                          credits: 0.05,
                          stopped: false,
                        }),
                      }).catch((e) => console.error("Failed to log trial query:", e));
                      activePromptRef.current = "";
                      activeCodeRef.current = "";
                      try {
                        const apiUrlRefresh2 = getConfig().BACKEND_URL;
                        const balance =
                          await fetchTrialCreditBalance(apiUrlRefresh2);
                        if (balance) {
                          setCreditUsage({
                            used: balance.used,
                            total: balance.total,
                          });
                          if (balance.used >= balance.total)
                            setShowCreditLimitPopup(true);
                        }
                      } catch (_) { }
                    }
                    done = true;
                    break;
                  } else if (eventType === 7) {
                    setGenerationProgress(100);
                    setGenerationStatus("Completed");
                    void generateLogger.info(
                      "[Trial Stream] stream end (type 7)",
                    );
                    done = true;
                    break;
                  } else if (eventType === 8) {
                    partialCode = "";
                    setGeneratedCode("");
                    setSendButtonState("generating");
                    setGenerationStatus("Generating Code...");
                    void generateLogger.info(
                      "[Trial Stream] code streaming started (type 8)",
                    );
                  } else if (eventType === 18) {
                    setSendButtonState("compiling");
                    setGenerationStatus("Validating Your Script");
                    setLogs((prev) => [...prev, "Validating Your Script"]);
                    void generateLogger.info(
                      "[Trial Stream] validation started (type 18)",
                    );
                  } else if (eventType === 19) {
                    setGenerationStatus("Script Validated Successfully!");
                    setLogs((prev) => [
                      ...prev,
                      "Script Validated Successfully!",
                    ]);
                    void generateLogger.info(
                      "[Trial Stream] validation success (type 19)",
                    );
                  } else if (eventType === 20) {
                    const errors =
                      eventPayload.errors ||
                      eventPayload.compilation_errors ||
                      [];
                    setGenerationStatus("Validation Failed - Improving Script");
                    setLogs((prev) => [
                      ...prev,
                      "Validation Failed - Improving Script",
                    ]);
                    if (
                      eventPayload.status === "exhausted" ||
                      (Array.isArray(errors) && errors.length > 0) ||
                      eventPayload.error ||
                      eventPayload.message
                    ) {
                      let errorMessage = eventPayload.error || eventPayload.message || t("errors.compilationFailed");
                      if (Array.isArray(errors) && errors.length > 0) {
                        const formatted = errors
                          .map((e: any) =>
                            typeof e === "string"
                              ? e
                              : (e?.message ?? e?.error ?? JSON.stringify(e)),
                          )
                          .filter((s: string) => s?.trim())
                          .join("\n\n");
                        if (formatted) errorMessage = formatted;
                      }
                      setGeneratedCode("");
                      setError(errorMessage);
                      setShowSpinner(false);
                      setIsLoading(false);
                      setSendButtonState("idle");
                      void generateLogger.warn(
                        "[Trial Stream] validation failed (type 20)",
                      );
                      done = true;
                      break;
                    }
                    void generateLogger.warn(
                      "[Trial Stream] validation failed (type 20)",
                    );
                  } else if (eventType === 21) {
                    setGenerationStatus("Improving Script");
                    setLogs((prev) => [...prev, "Improving Script"]);
                    void generateLogger.info(
                      "[Trial Stream] refining (type 21)",
                    );
                  } else if (eventType === 22) {
                    const errs =
                      eventPayload.compilation_errors ||
                      eventPayload.errors ||
                      [];
                    let errorMessage = eventPayload.error || eventPayload.message || t("errors.compilationFailed");
                    if (Array.isArray(errs) && errs.length > 0) {
                      const formatted = errs
                        .map((e: any) =>
                          typeof e === "string"
                            ? e
                            : (e?.message ?? e?.error ?? JSON.stringify(e)),
                        )
                        .filter((s: string) => s?.trim())
                        .join("\n\n");
                      if (formatted) errorMessage = formatted;
                    }
                    setGeneratedCode("");
                    setError(errorMessage);
                    setShowSpinner(false);
                    setIsLoading(false);
                    setSendButtonState("idle");
                    void generateLogger.warn(
                      "[Trial Stream] exhausted (type 22)",
                    );
                    done = true;
                    break;
                  }
                }
                // String event types (LangGraph node names) - keep for backward compatibility
                else if (eventType === "code_generation") {
                  if (eventPayload.generated_code) {
                    partialCode = eventPayload.generated_code;
                    setSendButtonState("generating");
                    setGeneratedCode(partialCode);
                    void generateLogger.debug(
                      "[Trial Stream] code_generation",
                      {
                        codeLength: partialCode.length,
                      },
                    );
                  }
                } else if (eventType === "explain") {
                  const explanationText = eventPayload.explanation || "";
                  if (explanationText) {
                    explanationRef.current = explanationText;
                    setExplanation(explanationText);
                  }
                } else if (eventType === "code_compile") {
                  setSendButtonState("compiling");
                  const compiledSuccessfully =
                    eventPayload.compiled_successfully;

                  if (compiledSuccessfully === true) {
                    setLogs((prev) => [
                      ...prev,
                      "Script Validated Successfully!",
                    ]);
                  } else if (compiledSuccessfully === false) {
                    setLogs((prev) => [
                      ...prev,
                      "Validation Failed - Improving Script",
                    ]);

                    // Check if exhausted
                    if (
                      eventPayload.status === "exhausted" ||
                      (eventPayload.compilation_errors &&
                        eventPayload.compilation_errors.length > 0) ||
                      eventPayload.error ||
                      eventPayload.message
                    ) {
                      // Extract and format actual compilation errors from backend
                      const compilationErrors =
                        eventPayload.compilation_errors || [];
                      let errorMessage = eventPayload.error || eventPayload.message || t("errors.compilationFailed");

                      if (
                        Array.isArray(compilationErrors) &&
                        compilationErrors.length > 0
                      ) {
                        const formattedErrors = compilationErrors
                          .map((error: any) => {
                            if (typeof error === "string") {
                              return error;
                            } else if (error && typeof error === "object") {
                              if (error.message) {
                                return error.message;
                              } else if (error.error) {
                                return error.error;
                              } else if (error.text) {
                                return error.text;
                              }
                              return JSON.stringify(error);
                            }
                            return String(error);
                          })
                          .filter((err: string) => err && err.trim())
                          .join("\n\n");

                        if (formattedErrors) {
                          errorMessage = formattedErrors;
                        }
                      }

                      setGeneratedCode("");
                      setError(errorMessage);
                      setShowSpinner(false);
                      setIsLoading(false);
                      setSendButtonState("idle");
                    }
                  } else {
                    setLogs((prev) => [...prev, "Validating Your Script"]);
                  }
                } else if (
                  eventType === "normalize_input" ||
                  eventType === "intent_classification" ||
                  eventType === "rewrite_query" ||
                  eventType === "retrieve_context"
                ) {
                  // Update status based on node type
                  let message = "";
                  switch (eventType) {
                    case "normalize_input":
                      message = "Preparing Your Request";
                      break;
                    case "intent_classification":
                      message = "Analyzing Your Request";
                      break;
                    case "rewrite_query":
                      message = "Refining Your Query";
                      break;
                    case "retrieve_context":
                      message = "Searching for Trading Logics";
                      break;
                  }
                  setLogs((prev) => [...prev, message]);
                } else if (eventPayload.status) {
                  // Handle status updates from any node
                  setLogs((prev) => [...prev, eventPayload.status]);
                } else if (eventType === "completed") {
                  void generateLogger.info("[Trial Stream] completed", {
                    codeLen: partialCode.length,
                  });
                  // Final content is already accumulated from node events
                  const finalCode = partialCode;
                  const finalImageUrl = eventPayload.image_url;
                  const finalExplanation = explanationRef.current;
                  const backtestDataRaw = eventPayload.backtest || null;
                  const finalResponseType = finalCode
                    ? "Generate"
                    : finalExplanation
                      ? "Explain"
                      : responseTypeRef.current;

                  // Process backtest data if available
                  const processedBacktestData =
                    processBacktestData(backtestDataRaw);
                  // Only update backtest summary if this is still the latest request
                  if (latestRequestIdRef.current === requestId) {
                    setBacktestData(processedBacktestData);
                  }

                  const generationDuration = Date.now() - generationStartTime;
                  await generateLogger.generationEnd(
                    true,
                    generationDuration,
                    finalResponseType,
                    !!finalCode,
                    !!finalExplanation,
                    !!finalImageUrl,
                  );

                  responseTypeRef.current = finalResponseType;
                  if (finalExplanation) {
                    explanationRef.current = finalExplanation;
                    setExplanation(finalExplanation);
                  }

                  // Stop streaming and trigger typewriter effect
                  setSendButtonState("idle");
                  setGeneratedCode(finalCode);
                  if (finalImageUrl) setChartImage(finalImageUrl);
                  setShowSpinner(false);
                  setIsLoading(false);
                  // Set progress to 100% and completion status
                  setGenerationProgress(100);
                  setGenerationStatus("Completed");
                  setPrompt("");
                  if (inputTextareaRef.current) {
                    inputTextareaRef.current.style.height = "auto";
                  }
                  if (multiRowInputTextareaRef.current) {
                    multiRowInputTextareaRef.current.style.height = "72px";
                  }
                  setTextareaHeight(72);

                  // Save to backend using thread/update
                  if (
                    email &&
                    (finalCode || finalImageUrl || finalExplanation)
                  ) {
                    try {
                      const messageTimestamp = new Date().toISOString();
                      // Use the threadId from the request, or get the latest thread if not available
                      let currentThreadId = threadId;

                      // If no threadId, get the latest thread for this user
                      if (!currentThreadId) {
                        try {
                          const threadsRes = await fetch(
                            `${apiUrl}/thread/list?email=${encodeURIComponent(email)}`,
                            { cache: "no-store" },
                          );
                          if (threadsRes.ok) {
                            const threadsData = await threadsRes.json();
                            if (
                              threadsData.threads &&
                              threadsData.threads.length > 0
                            ) {
                              // Use the most recent thread
                              currentThreadId = threadsData.threads[0]._id;
                            }
                          }
                        } catch (threadErr) {
                          generateLogger.warn("Failed to fetch thread", {
                            error: threadErr,
                            email,
                            action: "threadFetch",
                          });
                        }
                      }

                      // Save message to backend thread if we have a threadId
                      if (currentThreadId) {
                        await fetch(`${apiUrl}/thread/update`, {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            threadId: currentThreadId,
                            query: promptToUse,
                            code: finalCode || "",
                            image_url: finalImageUrl || "",
                            explanation: finalExplanation || "",
                            type: finalResponseType || "Generate",
                            backtest: backtestDataRaw || null,
                          }),
                        }).catch((updateErr) => {
                          generateLogger.warn("Failed to update thread", {
                            error: updateErr,
                            threadId,
                            action: "threadUpdate",
                          });
                        });
                      }

                      // Also track in frontend for analytics
                      const repliedAt = new Date().toISOString();
                      await fetch("/api/general-click", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          email,
                          promptInput: promptToUse,
                          generatedCode: finalCode,
                          deviceType,
                          promptedAt,
                          repliedAt,
                        }),
                      }).catch((err) => {
                        generateLogger.warn("Failed to track generation", {
                          error: err,
                          email,
                          action: "generationTracking",
                        });
                      });
                    } catch (err) {
                      generateLogger.error(
                        "Failed to save message to backend",
                        err,
                        { email, threadId, action: "saveMessage" },
                      );
                    }
                  }
                  await trackUserAction(false, promptToUse);
                  void fetch("/api/trial", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      threadId: threadId || undefined,
                      deviceId: getOrCreateTrialDeviceId(),
                      prompt: promptToUse,
                      responseType: finalResponseType || "Generate",
                      generatedCode: finalCode || "",
                      explanation: finalExplanation || "",
                      credits: 0.05,
                      stopped: false,
                    }),
                  }).catch((e) => console.error("Failed to log trial query:", e));
                  activePromptRef.current = "";
                  activeCodeRef.current = "";
                  // Refresh trial credit balance from backend (device ID)
                  try {
                    const apiUrlRefresh = getConfig().BACKEND_URL;
                    const balance =
                      await fetchTrialCreditBalance(apiUrlRefresh);
                    if (balance) {
                      setCreditUsage({
                        used: balance.used,
                        total: balance.total,
                      });
                      if (balance.used >= balance.total) {
                        setShowCreditLimitPopup(true);
                      }
                    }
                  } catch (err) {
                    generateLogger.error("Error fetching credit count", err, {
                      action: "creditCountFetch",
                    });
                    setCreditUsage((prev) => prev);
                  }
                  done = true;
                  break;
                } else if (eventType === "busy") {
                  await generateLogger.serverStatus(
                    "busy",
                    "Backend server is busy",
                  );
                  setServerBusy(true);
                  setShowSpinner(false);
                  setIsLoading(false);
                  setSendButtonState("idle");
                  if (!pollServerStatus.current) {
                    let pollAttempts = 0;
                    const MAX_POLL_ATTEMPTS = 150; // 5 minutes max (150 * 2000ms)

                    pollServerStatus.current = setInterval(async () => {
                      pollAttempts++;
                      if (pollAttempts > MAX_POLL_ATTEMPTS) {
                        if (pollServerStatus.current) {
                          clearInterval(pollServerStatus.current);
                          pollServerStatus.current = null;
                        }
                        return;
                      }

                      try {
                        const available = await checkServerStatus();
                        if (available) {
                          await generateLogger.serverStatus(
                            "available",
                            "Backend server is now available",
                          );
                          setServerBusy(false);
                          setServerAvailable(true);
                          if (pollServerStatus.current) {
                            clearInterval(pollServerStatus.current);
                            pollServerStatus.current = null;
                          }
                          setTimeout(() => setServerAvailable(false), 2000);
                        }
                      } catch (error) {
                        const logger = await import("@/lib/logger");
                        await logger.logger.error(
                          "Server status check error",
                          error instanceof Error
                            ? error
                            : new Error(String(error)),
                          { pollAttempts },
                        );
                        // Continue polling on error
                      }
                    }, 2000);
                  }
                  done = true;
                  break;
                } else if (eventType === "error") {
                  const errorMessage =
                    eventPayload.error || t("errors.somethingWentWrong");
                  const generationDuration = Date.now() - generationStartTime;
                  await generateLogger.generationEnd(
                    false,
                    generationDuration,
                    undefined,
                    false,
                    false,
                    false,
                  );
                  await generateLogger.error(
                    "Generation error from backend",
                    new Error(errorMessage),
                    { eventType: "error" },
                  );

                  setGeneratedCode("");
                  setError(errorMessage);
                  setShowSpinner(false);
                  setIsLoading(false);
                  setSendButtonState("idle");
                  setPrompt("");
                  if (inputTextareaRef.current) {
                    inputTextareaRef.current.style.height = "auto";
                  }
                  if (multiRowInputTextareaRef.current) {
                    multiRowInputTextareaRef.current.style.height = "72px";
                  }
                  setTextareaHeight(72);
                  // Refresh trial credit balance after error
                  try {
                    const apiUrlErr = getConfig().BACKEND_URL;
                    const balance = await fetchTrialCreditBalance(apiUrlErr);
                    if (balance) {
                      setCreditUsage({
                        used: balance.used,
                        total: balance.total,
                      });
                    }
                  } catch (err) {
                    generateLogger.error(
                      "Error refreshing credit count after error",
                      err,
                      { action: "creditCountRefresh" },
                    );
                    setCreditUsage((prev) => prev);
                  }
                  done = true;
                  break;
                }
              } catch (parseError) {
                await generateLogger.error(
                  "Error parsing stream event",
                  parseError instanceof Error
                    ? parseError
                    : new Error(String(parseError)),
                  {
                    email,
                    promptToUse,
                    bufferPreview: buffer.substring(0, 200),
                  },
                );
              }
            }
          }
        } catch (readError) {
          await generateLogger.error(
            "Stream read error",
            readError instanceof Error
              ? readError
              : new Error(String(readError)),
            { email, promptToUse, iterationCount, action: "streamRead" },
          );
          done = true; // Break on error
        }
      }
    } catch (err) {
      const generationDuration = Date.now() - generationStartTime;
      await generateLogger.generationEnd(
        false,
        generationDuration,
        undefined,
        false,
        false,
        false,
      );
      await generateLogger.error(
        "Fatal error in handleGenerateWithPrompt",
        err,
        { promptPreview: promptToUse.substring(0, 50) },
      );

      setGeneratedCode("");
      setError(t("errors.somethingWentWrong"));
      setShowSpinner(false);
      setIsLoading(false);
      setPrompt("");
      if (inputTextareaRef.current) {
        inputTextareaRef.current.style.height = "auto";
      }
      if (multiRowInputTextareaRef.current) {
        multiRowInputTextareaRef.current.style.height = "72px";
      }
      setTextareaHeight(72);
    } finally {
      if (streamGeneration === streamGenerationRef.current) {
        requestInFlightRef.current = false;
        setSendButtonState("idle");
        setShowSpinner(false);
        setIsLoading(false);
      }
      streamReaderRef.current = null;
    }
  };

  // Clean up polling on unmount
  useEffect(() => {
    return () => {
      if (pollServerStatus.current) clearInterval(pollServerStatus.current);
    };
  }, []);

  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Fetch trial credit balance on mount and periodically (GET /trial/credit-balance with device ID)
  useEffect(() => {
    const fetchCreditUsage = async () => {
      try {
        const apiUrl = getConfig().BACKEND_URL;
        const balance = await fetchTrialCreditBalance(apiUrl);
        if (balance) {
          setCreditUsage((prev) =>
            prev.used === balance.used && prev.total === balance.total
              ? prev
              : { used: balance.used, total: balance.total },
          );
        } else {
          setCreditUsage((prev) =>
            prev.used > 0 ? prev : { used: 0, total: TRIAL_CREDIT_TOTAL },
          );
        }
      } catch (err) {
        generateLogger.error("Error fetching credit usage", err, {
          action: "fetchCreditUsage",
        });
        setCreditUsage((prev) =>
          prev.used > 0 ? prev : { used: 0, total: TRIAL_CREDIT_TOTAL },
        );
      }
    };

    if (!isRestoringState) {
      fetchCreditUsage();
      const refreshInterval = setInterval(fetchCreditUsage, 5000);
      return () => clearInterval(refreshInterval);
    }
  }, [userEmail, isRestoringState]);

  return (
    <>
      <MinimalHeader />
      <AnimatePresence>
        {shouldShowFloatingStatus && (
          <motion.div
            key="trial-floating-generation-status"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="pointer-events-none fixed left-1/2 top-10 sm:top-6 z-[95] flex w-[calc(100vw-2rem)] max-w-[420px] -translate-x-1/2 items-center justify-center gap-1.5 rounded-full bg-[#2a2a2a] px-3 py-2 sm:px-4 sm:py-2.5 shadow-md shadow-black/25"
          >
            <>
              <span className="min-w-0 truncate text-center text-xs sm:text-sm font-medium text-[#e67e22]">
                {generationStatus || "Processing..."}
              </span>
              <span
                className="inline-flex shrink-0 items-end gap-0.5"
                aria-hidden
              >
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="inline-block h-1 w-1 rounded-full bg-[#e67e22]"
                    animate={{
                      y: [0, -3, 0],
                      opacity: [0.45, 1, 0.45],
                    }}
                    transition={{
                      duration: 0.55,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.12,
                    }}
                  />
                ))}
              </span>
            </>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Main Parent Container - Auto Height */}
      <div
        className="min-h-screen bg-[#191919] flex flex-col pt-20"
        style={{
          height: "auto",
        }}
      >
        {/* Top Div - 70% Height - Contains Headers and Generate Content Area */}
        <div
          className="flex flex-col items-center relative"
          style={{
            height: "60vh",
            minHeight: "60vh",
            overflow: "hidden",
          }}
        >
          {/* Free Trial Mode Heading */}
          <div className="text-center mb-4 pt-4 px-4 flex-shrink-0">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">
              {t("freeTrialMode")}
            </h1>
            <p className="text-white text-lg md:text-xl max-w-2xl mx-auto">
              {(() => {
                const desc = t("description");
                const finalDesc =
                  desc && !desc.includes("Generate.description")
                    ? desc
                    : "Pinegen AI can generate [strong]100% bug-free[/strong], fully compiled code.\n[link]Sign up[/link] to unlock unlimited access.";

                const lines = finalDesc.split("\n");
                return lines.map((line, lineIndex) => {
                  const parts = line.split(
                    /(\[strong\].*?\[\/strong\]|\[link\].*?\[\/link\])/g,
                  );
                  return (
                    <React.Fragment key={lineIndex}>
                      {lineIndex > 0 && <br />}
                      {parts.map((part, partIndex) => {
                        if (
                          part.startsWith("[strong]") &&
                          part.endsWith("[/strong]")
                        ) {
                          return (
                            <strong key={partIndex}>
                              {part.slice(8, -9)}
                            </strong>
                          );
                        }
                        if (
                          part.startsWith("[link]") &&
                          part.endsWith("[/link]")
                        ) {
                          return (
                            <a
                              key={partIndex}
                              href={ROUTES.SIGNUP}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline hover:text-blue-400 cursor-pointer"
                            >
                              {part.slice(6, -7)}
                            </a>
                          );
                        }
                        return part;
                      })}
                    </React.Fragment>
                  );
                });
              })()}
            </p>
          </div>

          {/* Fixed 80% Width Container for User Prompts and Backend Responses - 80vh Height, Scrollable */}
          <div
            className="w-full md:w-[50%]   mx-auto flex-1 overflow-y-auto px-4 pb-4"
            style={{
              height: "70vh",
              maxHeight: "70vh",
              WebkitOverflowScrolling: "touch",
              touchAction: "pan-y",
            }}
          >
            {/* User request appears FIRST (at top) */}
            {showUserPrompt && userPrompt && (
              <motion.div
                className="flex justify-end mb-4 mt-4 w-full"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="flex flex-col items-end max-w-xl">
                  <div
                    className="bg-[#2A2A2A] text-white rounded-3xl px-5 py-3 text-base font-normal leading-relaxed text-left whitespace-pre-wrap break-words relative overflow-hidden w-full"
                    style={{
                      maxHeight: !isUserPromptExpanded && (userPrompt.split('\n').length > 15 || userPrompt.length > 1000) ? "380px" : (userPrompt.split('\n').length > 15 || userPrompt.length > 1000) ? "5000px" : "none",
                      transition: (userPrompt.split('\n').length > 15 || userPrompt.length > 1000) ? 'max-height 0.5s ease-in-out' : 'none'
                    }}
                  >
                    {userPrompt}

                    {!isUserPromptExpanded && (userPrompt.split('\n').length > 15 || userPrompt.length > 1000) && (
                      <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-[#2A2A2A] via-[#2A2A2A]/80 to-transparent pointer-events-none rounded-b-3xl" />
                    )}
                  </div>

                  {(userPrompt.split('\n').length > 15 || userPrompt.length > 1000) && (
                    <div className="flex w-full mt-2 mb-1 justify-end pr-2">
                      <button
                        onClick={() => setIsUserPromptExpanded(!isUserPromptExpanded)}
                        className="text-[13px] font-medium text-[#C5C5E0] hover:text-white flex items-center gap-1 transition-colors group"
                      >
                        {isUserPromptExpanded ? "Show less" : "See more"}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 text-[#6B7DF0] group-hover:text-[#8b9bf5] ${isUserPromptExpanded ? "rotate-180" : ""
                            }`}
                        />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Progress Bar - Sticky at top when scrolling (same as /app): status text above bar, sticks with page */}
            {(showSpinner ||
              isLoading ||
              sendButtonState !== "idle") && (
                <motion.div
                  className=" top-0 z-20 w-full mt-20 mb-4 flex flex-col gap-2 justify-start py-3 px-1 -mx-1 bg-transparent "
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <PipelineStatusCard
                    progress={generationProgress}
                    status={{
                      stage: 'generating',
                      phase: null,
                      message: generationStatus,
                      isCompiling: generationStatus.toLowerCase().includes('validat'),
                      isRegenerating: generationStatus.toLowerCase().includes('improv')
                    }}
                    flowSequence={[
                      'preparing_request',
                      'keyword_search',
                      'requirement_extraction',
                      'checklist_generation',
                      'code_generation',
                      'validator',
                      'code_compile'
                    ]}
                    isVisible={true}
                  />
                  {/* Terminal log - endpoint and status messages */}
                  {/* {logs.length > 0 && (
                  <div className="w-full max-w-md font-mono text-xs text-gray-400 overflow-x-auto rounded border border-white/5 bg-[#1E1E1E]/80 px-3 py-2 max-h-24 overflow-y-auto no-scrollbar">
                    {logs.map((line, index) => (
                      <div
                        key={index}
                        className="text-left whitespace-pre-wrap break-all text-gray-300"
                      >
                        <span className="text-[#666666] select-none mr-2">
                          [{index + 1}]
                        </span>
                        {line}
                      </div>
                    ))}
                  </div>
                )} */}
                </motion.div>
              )}

            {/* Code response appears BELOW user request */}
            {generatedCode && !error && (
              <div className="w-full mb-8">
                <motion.div
                  className="bg-[#2C2C2C] rounded-xl p-4 md:p-6 text-[#F1F5F9] overflow-x-auto font-mono text-sm relative"
                  layout={sendButtonState !== "generating"}
                  style={{
                    minHeight:
                      sendButtonState === "generating" ? "200px" : "auto",
                  }}
                  transition={{
                    layout: {
                      duration: sendButtonState === "generating" ? 0 : 0.3,
                    },
                  }}
                >
                  {/* Header row */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="uppercase tracking-wider text-xs text-[#A3AAB8] bg-[#191919] px-3 py-1.5 rounded-md font-medium">
                      {t("pinescript")}
                    </span>
                    {sendButtonState === "idle" && !isLoading && !error && (
                      <button
                        onClick={handleCopy}
                        className="px-3 py-1.5 bg-[#191919] text-white text-xs rounded-md hover:bg-[#2A2A2A] transition-colors"
                      >
                        {showCopied ? t("copied") : t("copy")}
                      </button>
                    )}
                  </div>
                  {showCompiledSuccessBanner && (
                    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#00C950]/35 bg-[#1A2422] px-4 py-3">
                      <div
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#15452B]"
                        aria-hidden
                      >
                        <FiCheck
                          className="h-3.5 w-3.5 text-[#00C950]"
                          strokeWidth={2.5}
                        />
                      </div>
                      <span className="text-[14px] font-semibold leading-none text-[#00C950]">
                        Compiled & Ready to Use
                      </span>
                      <div
                        className="hidden h-4 w-px shrink-0 bg-[#979C9C]/45 sm:block"
                        aria-hidden
                      />
                      <span className="hidden min-w-0 flex-1 text-[14px] leading-snug text-[#979C9C] sm:block sm:flex-initial">
                        This Pine Script code has been successfully compiled
                        with no errors.
                      </span>
                    </div>
                  )}
                  {/* Code - Fixed container during streaming */}
                  <div
                    style={{
                      minHeight:
                        sendButtonState === "generating" ? "200px" : "auto",
                      transition:
                        sendButtonState === "generating"
                          ? "none"
                          : "height 0.25s ease-out",
                    }}
                  >
                    <TypewriterCode
                      code={cleanedGeneratedCode}
                      isStreaming={sendButtonState === "generating"}
                      speed={20}
                      resetKey={codeResetKey}
                    />
                  </div>
                </motion.div>
              </div>
            )}
            {chartImage && !error && (
              <div className="w-full mb-8" key={chartGenerationKey}>
                <div className="mt-4 border border-[#333] rounded-xl overflow-hidden">
                  <img
                    key={chartGenerationKey}
                    src={
                      chartImage.includes("?")
                        ? `${chartImage}&_k=${chartGenerationKey}`
                        : `${chartImage}?_k=${chartGenerationKey}`
                    }
                    alt="TradingView Chart"
                    className="w-full cursor-zoom-in object-contain"
                    style={{
                      background: "#1f1f1f",
                      clipPath: `inset(${TRADING_VIEW_CROP_TOP_PX}px 0 ${TRADING_VIEW_CROP_BOTTOM_PX}px 0)`,
                      marginTop: `-${Math.max(TRADING_VIEW_CROP_TOP_PX - TRADING_VIEW_IMAGE_INSET_PX, 0)}px`,
                      marginBottom: `-${TRADING_VIEW_CROP_BOTTOM_PX}px`,
                      marginLeft: `${TRADING_VIEW_IMAGE_INSET_PX}px`,
                      marginRight: `${TRADING_VIEW_IMAGE_INSET_PX}px`,
                      width: `calc(100% - ${TRADING_VIEW_IMAGE_INSET_PX * 2}px)`,
                    }}
                    onClick={() => setZoomedImage(chartImage)}
                  />
                  <div
                    className="text-center text-gray-400 text-sm my-2 cursor-pointer hover:text-gray-300 transition-colors"
                    onClick={() => setZoomedImage(chartImage)}
                  >
                    Click to zoom
                  </div>
                </div>
              </div>
            )}
            {/* Backtest Summary - Display if backtest data is available */}
            {backtestData && !error && (
              <motion.section
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{
                  duration: 0.3,
                  ease: [0.4, 0, 0.2, 1],
                }}
                className="w-full mb-8 mt-4 rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent p-4 md:p-5"
                aria-label="Backtest summary"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-white/90">
                    {t("backtestingSummary") || "Backtest Summary"}
                  </h3>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* Total P&L */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Total P&L
                    </div>
                    <div
                      className={`mt-1 text-lg font-semibold ${/^\+/.test(backtestData.total_pnl)
                        ? "text-emerald-400"
                        : "text-rose-400"
                        }`}
                    >
                      {backtestData.total_pnl || "-"}
                    </div>
                  </div>

                  {/* Max Drawdown Value */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Max drawdown Value
                    </div>
                    <div className="mt-1 text-lg font-semibold text-rose-400">
                      {backtestData.max_drawdown_value || "-"}
                    </div>
                  </div>

                  {/* Max Drawdown Percentage */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Max drawdown Percentage
                    </div>
                    <div className="mt-1 text-lg font-semibold text-white">
                      {backtestData.max_drawdown_pct || "-"}
                    </div>
                  </div>

                  {/* Total Trades */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Total trades
                    </div>
                    <div className="mt-1 text-lg font-semibold text-white">
                      {backtestData.total_trades || "-"}
                    </div>
                  </div>

                  {/* Win Rate */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Win rate
                    </div>
                    <div
                      className={`mt-1 text-lg font-semibold ${parseFloat(
                        (backtestData.win_rate || "").replace("%", ""),
                      ) >= 50
                        ? "text-emerald-400"
                        : parseFloat(
                          (backtestData.win_rate || "").replace("%", ""),
                        ) >= 35
                          ? "text-amber-400"
                          : "text-rose-400"
                        }`}
                    >
                      {backtestData.win_rate || "-"}
                    </div>
                  </div>

                  {/* Profit Factor */}
                  <div className="rounded-xl border border-[#2a2a2a] bg-[#121212] p-4">
                    <div className="text-[11px] uppercase tracking-wide text-gray-400">
                      Profit factor
                    </div>
                    <div
                      className={`mt-1 text-lg font-semibold ${parseFloat(backtestData.profit_factor || "0") >= 1.3
                        ? "text-emerald-400"
                        : parseFloat(backtestData.profit_factor || "0") >= 1.0
                          ? "text-amber-400"
                          : "text-rose-400"
                        }`}
                    >
                      {backtestData.profit_factor || "-"}
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
            {/* Show explanation for Explain/Other/Chat types */}
            {explanation &&
              !generatedCode &&
              (responseTypeRef.current === "Explain" ||
                responseTypeRef.current === "Other") && (
                <motion.div
                  className="flex justify-start mb-6 w-full"
                  initial={{ opacity: 0, x: -30, y: 20 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{
                    duration: 0.5,
                    ease: [0.25, 0.46, 0.45, 0.94],
                    opacity: { duration: 0.4 },
                  }}
                >
                  <motion.div
                    className={`bg-[#2A2A2A] text-white rounded-3xl px-6 py-4 max-w-3xl border border-white/5 text-base ${sendButtonState === "generating"
                      ? "ring-2 ring-[#A146E6]/30"
                      : ""
                      }`}
                    initial={{ scale: 0.92 }}
                    animate={{ scale: 1 }}
                    transition={{
                      duration: 0.45,
                      ease: [0.34, 1.56, 0.64, 1],
                    }}
                  >
                    <div className="space-y-2 whitespace-pre-wrap break-words leading-relaxed">
                      <TypewriterText
                        text={explanation}
                        isStreaming={sendButtonState === "generating"}
                        isNewMessage={true}
                      />
                    </div>
                  </motion.div>
                </motion.div>
              )}
            {/* Error and status messages */}
            {error && (
              <div className="w-full my-4 flex flex-col">
                {error.includes("Generation Stopped") ? (
                  <motion.div
                    className="flex justify-start mb-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <motion.div
                      className="bg-[#2A2A2A] rounded-3xl px-4 py-2 text-sm max-w-md flex items-center gap-2"
                      style={{ border: "1px solid #494FA9" }}
                      initial={{ scale: 0.95 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Ban size={16} className="text-[#C5C5E0] shrink-0" />
                      <span className="font-medium text-[#C5C5E0]">{error}</span>
                    </motion.div>
                  </motion.div>
                ) : null}
              </div>
            )}
            {serverBusy && (
              <div className="w-full my-4 flex">
                <div className="bg-[#2a2a2a] border border-yellow-500/20 text-yellow-300 px-5 py-3 rounded-xl w-fit mr-auto text-left animate-fade-in-up flex items-center gap-2 text-sm">
                  <span className="text-yellow-400 text-xl">⚠️</span>
                  <span>
                    <span className="font-bold">{t("errors.serverBusy")}</span>
                    <span className="text-yellow-300/70 font-normal ml-2">
                      {t("errors.serverBusyDescription")}
                    </span>
                  </span>
                </div>
              </div>
            )}
            {serverAvailable && (
              <div className="w-full my-4 flex">
                <div className="bg-[#2a2a2a] border border-green-500/20 text-green-400 px-5 py-3 rounded-xl w-fit mr-auto text-left animate-fade-in-up flex items-center gap-2 text-sm">
                  <span className="text-green-500 text-xl">✅</span>
                  <span>
                    <span className="font-bold">
                      {t("errors.serverAvailable")}
                    </span>
                    <span className="text-green-400/70 font-normal ml-2">
                      {t("errors.serverAvailableDescription")}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Div - Auto Height - Contains Input Bar */}
        <div
          className="w-full  bg-[#191919] px-4 py-4"
          style={{
            height: "auto",
          }}
        >
          <div className="lg:w-[50%] mx-auto">
            {/* Credit Limit Popup - Positioned above input bar */}
            <AnimatePresence>
              {showCreditLimitPopup && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="mb-4"
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="bg-[#2F2F2F] rounded-xl p-4 w-full"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex-1">
                        <h3 className="text-white font-bold text-base mb-1 flex items-center gap-1">
                          <CircleAlert className="w-4 h-4 text-[#992A2C]" />
                          {t("creditLimitPopup.title")}
                        </h3>
                        <p className="text-white text-md">
                          {t("creditLimitPopup.description")}
                        </p>
                      </div>

                      <Link
                        href={getLocalizedRoute(ROUTES.SIGNUP)}
                        className="bg-[#3541ED] text-white font-semibold hover:bg-[#3541ED]/90 transition-colors px-10 py-2 rounded-full text-[16px] whitespace-nowrap flex-shrink-0"
                        onClick={() => setShowCreditLimitPopup(false)}
                      >
                        {t("creditLimitPopup.signUpButton")}
                      </Link>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
            {/* Credit Usage Summary and Character count in same row */}
            <div className="flex items-center justify-between mb-3">
              {/* Credit Usage Indicator */}
              <div className="flex items-center gap-2 text-white text-sm">
                <span>
                  {t("creditUsage")} {formatCredits(creditUsage.used)}/
                  {formatCredits(creditUsage.total)}
                </span>
              </div>

              {/* Right side: Character count indicator */}
              <div className="flex items-center">
                <motion.div
                  className={`text-xs px-2 py-1 rounded ${prompt.length > CHAR_LIMIT
                    ? "text-red-400 bg-red-900/20"
                    : prompt.length > CHAR_LIMIT * 0.8
                      ? "text-yellow-400 bg-yellow-900/20"
                      : "text-gray-400 bg-gray-800/20"
                    }`}
                  animate={{
                    scale: [1, 1.05, 1],
                  }}
                  transition={{
                    duration: 0.2,
                    ease: "easeInOut",
                  }}
                  key={
                    prompt.length > CHAR_LIMIT
                      ? "red"
                      : prompt.length > CHAR_LIMIT * 0.8
                        ? "yellow"
                        : "gray"
                  }
                >
                  {prompt.length.toLocaleString()}/{CHAR_LIMIT.toLocaleString()}
                </motion.div>
              </div>
            </div>

            <form
              className="w-full flex flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                if (prompt.trim() && !isLoading && sendButtonState === "idle") {
                  handleGenerate();
                }
              }}
              autoComplete="off"
            >
              {/* Input bar matching /app design */}
              <div
                ref={chatInputContainerRef}
                className={`w-full bg-[#2F2F2F] border ${isTrialDragging ? "border-blue-400 bg-[#353535]" : "border-[#565869] focus-within:border-[#3541ED]"} ${showMultiRowInput && prompt.trim() ? "rounded-[15px]" : "rounded-[50px]"} px-6 py-2 transition-all duration-200 chat-input-container scrollbar-hide overflow-hidden ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsTrialDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsTrialDragging(false);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsTrialDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    await handleTrialImageFiles(e.dataTransfer.files);
                  }
                }}
              >
                {/* Attached Images Preview Strip */}
                {(trialImages.length > 0 || isProcessingTrialImage) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 pb-2 px-1 text-left">
                    {trialImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-xl overflow-hidden border border-[#555] bg-black/60 flex-shrink-0"
                      >
                        <img
                          src={img}
                          alt={`Attached screenshot ${idx + 1}`}
                          className="h-16 w-16 object-cover rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTrialImages((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="absolute top-1 right-1 bg-black/80 hover:bg-red-600 text-white rounded-full p-1 opacity-90 transition-colors shadow"
                          aria-label="Remove image"
                          title="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {isProcessingTrialImage && (
                      <div className="h-16 w-16 rounded-xl border border-dashed border-[#666] flex flex-col items-center justify-center bg-black/30 text-[#8e8ea0]">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mb-1" />
                        <span className="text-[10px]">Loading...</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Image Error Alert */}
                {trialImageError && (
                  <div className="flex items-center gap-1.5 text-xs text-red-400 px-2 py-1 bg-red-950/40 border border-red-800/40 rounded-lg mb-2 text-left">
                    <CircleAlert className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{trialImageError}</span>
                  </div>
                )}

                {/* Multi-row input layout - ChatGPT style */}
                <AnimatePresence mode="wait">
                  {showMultiRowInput && prompt.trim() && (
                    <motion.div
                      className="w-full mb-3 overflow-hidden"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{
                        duration: 0.4,
                        ease: [0.4, 0, 0.2, 1],
                        layout: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
                      }}
                      layout
                      style={{ willChange: "height" }}
                    >
                      <textarea
                        ref={multiRowInputTextareaRef}
                        value={prompt}
                        onPaste={handleTrialPaste}
                        onChange={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          const newValue = textarea.value;
                          if (newValue.length <= CHAR_LIMIT) {
                            const selectionStart = textarea.selectionStart;
                            const selectionEnd = textarea.selectionEnd;
                            const previousShowMultiRow =
                              showMultiRowInputRef.current;

                            setPrompt(newValue);
                            setShowCharLimitError(false);
                            checkInputRows(newValue);

                            savedCursorPositionRef.current = selectionStart;
                            savedSelectionStartRef.current = selectionStart;
                            savedSelectionEndRef.current = selectionEnd;

                            const willSwitch =
                              previousShowMultiRow !==
                              showMultiRowInputRef.current;
                            if (willSwitch) {
                              shouldRestoreCursorRef.current = true;
                            }
                          } else {
                            setShowCharLimitError(true);
                            setTimeout(
                              () => setShowCharLimitError(false),
                              3000,
                            );
                          }
                        }}
                        onSelect={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          savedSelectionStartRef.current =
                            textarea.selectionStart;
                          savedSelectionEndRef.current = textarea.selectionEnd;
                          savedCursorPositionRef.current =
                            textarea.selectionStart;
                        }}
                        onClick={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          savedSelectionStartRef.current =
                            textarea.selectionStart;
                          savedSelectionEndRef.current = textarea.selectionEnd;
                          savedCursorPositionRef.current =
                            textarea.selectionStart;
                        }}
                        placeholder={
                          isLoading ? t("placeholderLoading") : t("placeholder")
                        }
                        className="w-full bg-transparent outline-none border-none text-white placeholder-[#8e8ea0] text-base appearance-none resize-none overflow-y-auto whitespace-pre-wrap transition-all duration-200 ease-in-out text-left p-3 edit-scrollbar"
                        style={{
                          height: `${textareaHeight}px`,
                          minHeight: `${textareaHeight}px`,
                          maxHeight: "192px",
                        }}
                        disabled={isLoading}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bottom row with icons and single-line input */}
                <div
                  className={`flex w-full gap-2 ${showMultiRowInput && prompt.trim()
                    ? "items-start"
                    : "items-center"
                    }`}
                >
                  <motion.div
                    className="min-w-0 flex-1 overflow-hidden"
                    layout
                    transition={{
                      duration: 0.5,
                      ease: [0.4, 0, 0.2, 1],
                      layout: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
                    }}
                    style={{ willChange: "height" }}
                  >
                    {!showMultiRowInput || !prompt.trim() ? (
                      <textarea
                        ref={inputTextareaRef}
                        rows={singleRowHeight >= 48 ? 2 : 1}
                        value={prompt}
                        onPaste={handleTrialPaste}
                        onChange={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          const newValue = textarea.value;
                          if (newValue.length <= CHAR_LIMIT) {
                            const selectionStart = textarea.selectionStart;
                            const selectionEnd = textarea.selectionEnd;
                            const previousShowMultiRow =
                              showMultiRowInputRef.current;

                            setPrompt(newValue);
                            setShowCharLimitError(false);
                            checkInputRows(newValue);

                            savedCursorPositionRef.current = selectionStart;
                            savedSelectionStartRef.current = selectionStart;
                            savedSelectionEndRef.current = selectionEnd;

                            const willSwitch =
                              previousShowMultiRow !==
                              showMultiRowInputRef.current;
                            if (willSwitch) {
                              shouldRestoreCursorRef.current = true;
                            }
                          } else {
                            setShowCharLimitError(true);
                            setTimeout(
                              () => setShowCharLimitError(false),
                              3000,
                            );
                          }
                        }}
                        onSelect={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          savedSelectionStartRef.current =
                            textarea.selectionStart;
                          savedSelectionEndRef.current = textarea.selectionEnd;
                          savedCursorPositionRef.current =
                            textarea.selectionStart;
                        }}
                        onClick={(e) => {
                          const textarea = e.target as HTMLTextAreaElement;
                          savedSelectionStartRef.current =
                            textarea.selectionStart;
                          savedSelectionEndRef.current = textarea.selectionEnd;
                          savedCursorPositionRef.current =
                            textarea.selectionStart;
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            if (
                              prompt.trim() &&
                              !isLoading &&
                              sendButtonState === "idle"
                            ) {
                              handleGenerate();
                            }
                          }
                        }}
                        placeholder={
                          isLoading ? t("placeholderLoading") : t("placeholder")
                        }
                        className="w-full bg-transparent outline-none border-none text-white placeholder-[#8e8ea0] text-base appearance-none resize-none overflow-hidden whitespace-pre-wrap transition-all duration-150 ease-in-out text-left py-1 edit-scrollbar"
                        style={{
                          minHeight: "24px",
                          height: `${singleRowHeight}px`,
                          lineHeight: "24px",
                        }}
                        disabled={isLoading}
                      />
                    ) : (
                      <div className="h-0" aria-hidden />
                    )}
                  </motion.div>

                  {/* Right side: Attachment, Microphone and Send button */}
                  <div
                    className={`flex gap-2 flex-shrink-0 ${showMultiRowInput && prompt.trim()
                      ? "items-start pt-1"
                      : "items-center"
                      }`}
                  >
                    {/* Hidden image file input */}
                    <input
                      ref={trialFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleTrialImageFiles(e.target.files);
                        }
                      }}
                    />

                    {/* Image attachment button with NEW badge */}
                    <div className="relative flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => trialFileInputRef.current?.click()}
                        disabled={isLoading || isProcessingTrialImage}
                        className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 bg-transparent hover:bg-[#3a3a3a] text-[#8e8ea0] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Attach chart image or screenshot (New)"
                        title="Attach chart image or screenshot (New)"
                      >
                        <Paperclip className="text-lg" />
                      </button>
                      <span className="absolute -top-1.5 -right-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[8px] font-extrabold px-1 py-[1px] rounded-full uppercase tracking-wider shadow-sm pointer-events-none select-none leading-none">
                        NEW
                      </span>
                    </div>

                    {/* Microphone button */}
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={toggleVoiceRecording}
                        disabled={isLoading}
                        className={`flex-shrink-0 flex items-center justify-center w-8 h-8  rounded-full transition-all duration-200 ${isRecording
                          ? "bg-red-500 hover:bg-red-600 text-white animate-pulse"
                          : "bg-transparent hover:bg-[#3a3a3a] text-[#8e8ea0] hover:text-white"
                          }`}
                        aria-label={
                          isRecording
                            ? "Stop voice recording"
                            : "Start voice recording"
                        }
                        title={
                          isRecording
                            ? "Stop voice recording"
                            : "Start voice recording"
                        }
                      >
                        <FiMic className="  text-lg " />
                      </button>
                    )}

                    {/* Send button */}
                    {sendButtonState === "idle" && (() => {
                      const hasText = prompt.trim().length > 0;
                      return (
                        <button
                          type="submit"
                          disabled={
                            isLoading ||
                            !hasText ||
                            prompt.length > CHAR_LIMIT
                          }
                          className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 disabled:opacity-50 ${hasText
                            ? "bg-white hover:bg-gray-100 text-black"
                            : "bg-[#565869] hover:bg-[#6a6a7a] text-[#8e8ea0]"
                            }`}
                          aria-label="Send"
                        >
                          <FiArrowUp className="text-lg" />
                        </button>
                      );
                    })()}
                    {sendButtonState !== "idle" && (
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={handleStopStream}
                          className="flex items-center justify-center w-8 h-8 rounded-full bg-[#565869] border border-[#565869] hover:bg-[#3a3a3a] transition-colors"
                          aria-label="Stop"
                        >
                          <FaSquare
                            className="w-4 h-4"
                            style={{ color: "#D9D9D9" }}
                          />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Voice error message */}
              {voiceError && (
                <div className="mt-2 text-red-400 text-sm text-center">
                  {voiceError}
                </div>
              )}

              {/* User stats and suggested prompts */}
              <div className="mt-4 text-center text-white text-sm">
                <p
                  className="mb-4"
                  dangerouslySetInnerHTML={{
                    __html: (() => {
                      const stats = t("userStats");
                      // If translation returns the key path, it means it wasn't found - use fallback
                      const finalStats =
                        stats && !stats.includes("Generate.userStats")
                          ? stats
                          : "[strong]400+ users[/strong] actively test strategies on PineGen AI every week.";
                      // Replace custom format tags with HTML tags
                      return finalStats.replace(
                        /\[strong\](.*?)\[\/strong\]/g,
                        "<strong>$1</strong>",
                      );
                    })(),
                  }}
                />

                {/* Suggested Prompt Buttons */}
                <div className="flex flex-wrap justify-center gap-3 mt-4">
                  {[
                    {
                      key: "movingAverage",
                      text: t("suggestedPrompts.movingAverage"),
                    },
                    {
                      key: "bollingerBands",
                      text: t("suggestedPrompts.bollingerBands"),
                    },
                    {
                      key: "rsiDivergence",
                      text: t("suggestedPrompts.rsiDivergence"),
                    },
                  ]
                    .filter((item) => item.text && item.text.trim()) // Filter out empty translations
                    .map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          handleSuggestionClick(item.text);
                        }}
                        disabled={isLoading}
                        className="px-4 py-2 bg-[#2C2C2C] text-white rounded-full text-sm hover:bg-[#3A3A3A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {item.text}
                      </button>
                    ))}
                </div>
              </div>
              <div className="mt-20">
                <StartBuilding quoteKey="default" />
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Zoomed Image Modal */}
      {zoomedImage && (
        <ImageZoomModal
          src={zoomedImage}
          alt="Trading Chart"
          cropTop={TRADING_VIEW_CROP_TOP_PX}
          cropBottom={TRADING_VIEW_CROP_BOTTOM_PX}
          onClose={() => setZoomedImage(null)}
        />
      )}
    </>
  );
};

const GeneratePage = () => {
  return (
    <LocaleProvider>
      <Suspense
        fallback={
          <div className="h-[calc(100vh-20px)] bg-[#191919] flex flex-col pt-20 relative overflow-hidden">
            <div className="flex-1 flex items-center justify-center relative z-20">
              <div className="flex space-x-2">
                <span
                  className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
                  style={{ animationDelay: "0ms" }}
                ></span>
                <span
                  className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
                  style={{ animationDelay: "150ms" }}
                ></span>
                <span
                  className="block w-3 h-3 bg-[#A3AAB8] rounded-full animate-bounce"
                  style={{ animationDelay: "300ms" }}
                ></span>
              </div>
            </div>
            {/* Meaningful SSR content for crawlers to index */}
            <div className="absolute inset-0 z-10 opacity-5 pointer-events-none overflow-hidden" aria-hidden="true">
              <TradingStrategy />
              <StartBuilding />
            </div>
          </div>
        }
      >
        <GeneratePageContent />
      </Suspense>
    </LocaleProvider>
  );
};

export default GeneratePage;

// Animated button components
function PulsingDots() {
  return (
    <div className="flex space-x-1">
      <span className="dot bg-white animate-pulse w-2 h-2 rounded-full" />
      <span className="dot bg-white animate-pulse w-2 h-2 rounded-full delay-150" />
      <span className="dot bg-white animate-pulse w-2 h-2 rounded-full delay-300" />
    </div>
  );
}
function RotatingGear() {
  return <GoGear className="animate-spin text-white text-xl" />;
}
function MovingBars() {
  return (
    <div className="flex space-x-1">
      <div className="w-1 h-4 bg-white animate-bounce" />
      <div className="w-1 h-6 bg-white animate-bounce delay-150" />
      <div className="w-1 h-3 bg-white animate-bounce delay-300" />
    </div>
  );
}

// Add to globals.css:
// @keyframes fadeInUp { from { opacity: 0; transform: translateY(32px);} to { opacity: 1; transform: none;} }
// .animate-fade-in-up { animation: fadeInUp 0.5s cubic-bezier(.4,0,.2,1); }
// @keyframes fadeIn { from { opacity: 0;} to { opacity: 1;} }
// .animate-fade-in { animation: fadeIn 0.5s cubic-bezier(.4,0,.2,1); }

// test comment check to see
