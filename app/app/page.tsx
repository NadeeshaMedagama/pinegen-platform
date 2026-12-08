"use client";
import { sendGTMEvent } from "@next/third-parties/google";
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";
import {
  FiPlus,
  FiUser,
  FiMoreHorizontal,
  FiSmartphone,
  FiCopy,
  FiSettings,
  FiBook,
  FiFileText,
  FiLogOut,
  FiChevronRight,
  FiExternalLink,
  FiShield,
  FiMap,
  FiRefreshCw,
  FiBell,
  FiBarChart2,
  FiLock,
  FiCreditCard,
  FiEdit2,
  FiMail,
  FiSend,
  FiArrowUp,
  FiMic,
  FiPaperclip,
  FiMenu,
  FiX,
  FiArrowLeft,
  FiChevronDown,
  FiChevronLeft,
  FiClock,
  FiAlertTriangle,
  FiSearch,
  FiCode,
  FiSidebar,
  FiMaximize2,
  FiTrash2,
} from "react-icons/fi";
import { MdUsb, MdMenuBook } from "react-icons/md";
import {
  HiOutlineArrowCircleUp,
  HiOutlineMicrophone,
  HiOutlinePaperClip,
} from "react-icons/hi";
import { TbArrowUpRight } from "react-icons/tb";
import { RiDeleteBin6Line } from "react-icons/ri";
import { useRouter } from "next/navigation";
// Dynamic imports for heavy components - code splitting for better performance
import dynamic from "next/dynamic";

const CodeEditor = dynamic(() => import("../components/CodeEditor"), {
  ssr: false,
  loading: () => <div className="animate-pulse bg-[#1F1F1F] h-64 rounded" />,
});

const ChatCodeEditor = dynamic(() => import("../components/ChatCodeEditor"), {
  ssr: false,
  loading: () => <div className="animate-pulse bg-[#1F1F1F] h-64 rounded" />,
});
import { FiGlobe } from "react-icons/fi";
import { FaTelegramPlane, FaGithub } from "react-icons/fa";
import { SiTradingview, SiTelegram, SiGithub } from "react-icons/si";
import { useTheme } from "../hooks/useTheme";
import Notifications from "../components/Notifications";
import FloatingSupportChat from "../components/FloatingSupportChat";
import { ROUTES } from "@/lib/routes";
import type { PlanKey } from "@/lib/pricingPlanRules";
import {
  fetchUserBillingPackage,
  shouldRedirectToAppWithoutCheckout,
  tryStartPaddleCheckout,
} from "@/lib/paidCheckoutFlow";
// Import Pine Script keywords from separate file for better organization and maintainability
// This allows us to keep all Pine Script v6 keywords, functions, and constants in one place
// See app/utils/pineScriptKeywords.ts for the complete list and documentation
import { PINE_SCRIPT_KEYWORDS } from "../utils/pineScriptKeywords";
// Add ImageZoomModal for image zooming in modal
import ImageZoomModal from "../components/landing/ImageZoomModal";
// Requires: npm install @headlessui/react
import { Listbox } from "@headlessui/react";
import { GoGear } from "react-icons/go";
import { motion, AnimatePresence } from "framer-motion";
import LoadingAnimation from "../components/LoadingAnimation";
import {
  BadgeAlert,
  Check,
  MessageCircleWarning,
  CircleArrowDown,
  MessageCircleMore,
  CircleAlert,
  PanelLeft,
  MessageSquare,
} from "lucide-react";
import NewSidebar from "../components/NewSidebar";
import MobileHeader from "../components/MobileHeader";

import { loadStripe } from "@stripe/stripe-js";

// Import extracted components
import { StreamingCursor } from "./components/utils/StreamingCursor";
import { GenerationStatusIndicator } from "./components/status/GenerationStatusIndicator";
import { highlightPineScript } from "./components/code/SyntaxHighlighter";
import { TypewriterCode } from "./components/code/TypewriterCode";
import { formatRichText } from "./components/utils/RichTextFormatter";
import { TypewriterText } from "./components/utils/TypewriterText";
import { FirstVisitModal } from "./components/modals/FirstVisitModal";
import { GenerationLimitModal } from "./components/modals/GenerationLimitModal";
import { BuyExtraCreditsModal } from "./components/modals/BuyExtraCreditsModal";
import { BuildStrategyModal } from "./components/modals/BuildStrategyModal";
import { UpgradePlanModal } from "./components/modals/UpgradePlanModal";
import { ThreadSkeletonLoader } from "./components/utils/ThreadSkeletonLoader";
import { StopButton } from "./components/utils/StopButton";
import { WelcomeView } from "./components/chat/WelcomeView";
import {
  ChatMessages,
  stripCompiledStatusBanner,
} from "./components/chat/ChatMessages";
import { ChatInput } from "./components/chat/ChatInput";
import {
  StrategyWorkspacePane,
  detectMarketInfo,
} from "./components/chat/StrategyWorkspacePane";
import { OptimizerWorkspace } from "./components/optimizer/OptimizerWorkspace";
import { fetchPastOptimizationRuns } from "./services/backtestOptimizerService";
import { VersionHistoryNavigator } from "./components/chat/VersionHistoryNavigator";
import StrategyDrawer, { StrategySubtitleInfo } from "./components/StrategyDrawer";
import {
  formatRelativeTime,
  extractPnlPercentage,
  getFallbackMarketDetail,
  getDeterministicStrategyPnl,
} from "./utils/strategySubtitle";
import ProfileDropdownMenu from "./components/ProfileDropdownMenu";
import { PremiumCreditBanner } from "./components/status/PremiumCreditBanner"; // trigger reload
import { ModelStatusIndicator } from "./components/status/ModelStatusIndicator";
import { getPremiumCreditStatus } from "./utils/creditHelpers";
import { FeedbackSystem } from "./components/feedback/FeedbackSystem";
import { FeedbackInputAnchorProvider } from "./components/feedback/FeedbackInputAnchorContext";
import { useFeedbackTargeting } from "./hooks/useFeedbackTargeting";
import { MovingBars } from "./components/utils/MovingBars";
import { LoadingBar } from "./components/status/LoadingBar";
// Dynamic imports for heavy modal components
const SettingsModal = dynamic(
  () =>
    import("./components/settings/SettingsModalNew").then((mod) => ({
      default: mod.SettingsModal,
    })),
  {
    ssr: false,
  },
);

const AppPricingModal = dynamic(
  () =>
    import("./components/modals/AppPricingModal").then((mod) => ({
      default: mod.AppPricingModal,
    })),
  {
    ssr: false,
    loading: () => null, // Pricing modal doesn't need loading state
  },
);

import type { PricingData } from "./components/modals/AppPricingModal";
import { DEFAULT_PRICING } from "./components/modals/AppPricingModal";
import {
  getTodayGroup,
  formatDateGroup,
  formatDate,
} from "./utils/dateHelpers";
import { useAuth } from "./hooks/useAuth";
import { useAppDeepLinkModals } from "./hooks/useAppDeepLinkModals";
import { useStreaming } from "./hooks/useStreaming";
import { useChatManagement } from "./hooks/useChatManagement";
import { useChatSubmission } from "./hooks/useChatSubmission";
import { GenerationStatus } from "./types/chat";
import { socketService } from "./services/socketService";
import { useChatStore } from "./stores/chatStore";
import { useUIStore } from "./stores/uiStore";
import { useErrorStore } from "./stores/errorStore";
import { isCompilationError } from "./utils/messageState";
import { usePipelinePreview } from "./components/preview/PipelinePreviewContext";
import { PipelinePreviewPanel } from "./components/preview/PipelinePreviewPanel";
import { QAOnboardingButton } from "./components/modals/QAOnboardingButton";

declare global {
  interface Window {
    codeUpdateTimer: ReturnType<typeof setTimeout> | null;
    lastCodeScrollTime: number | null;
  }
}

// Interfaces are now imported from types/chat
import { PromptRequestContext } from "./types/chat";
// Constants and helpers are now imported from utils
import { getPromptCharLimit, PROMPT_SUGGESTIONS } from "./utils/constants";
import { checkInputRows as checkInputRowsUtil } from "./utils/inputHelpers";
import {
  generateStrategyShortName,
  getDisplayUserPrompt,
} from "./utils/strategyNaming";
import { isExplanationRequest } from "./utils/promptTypes";
import getConfig from "../utils/config";

export default function ChatPage() {
  // All hooks must be at the top, before any return or conditional
  const router = useRouter();

  // Zustand stores
  const {
    chats,
    activeChatId,
    input,
    sidebarOpen,
    sidebarCollapsed,
    showMultiRowInput,
    textareaHeight,
    singleRowTextareaHeight,
    chatSingleRowTextareaHeight,
    isChatStarted,
    userScrolled,
    hasScrolled,
    menuOpenId,
    renamingId,
    renameValue,
    loadingThreads,
    isLoadingThread,
    isUserSelection,
    newlySubmittedMessageIndex,
    setChats,
    setActiveChatId,
    setInput,
    setSidebarOpen,
    setSidebarCollapsed,
    setShowMultiRowInput,
    setTextareaHeight,
    setSingleRowTextareaHeight,
    setChatSingleRowTextareaHeight,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
    setMenuOpenId,
    setRenamingId,
    setRenameValue,
    setLoadingThreads,
    setIsLoadingThread,
    setIsUserSelection,
    setNewlySubmittedMessageIndex,
  } = useChatStore();

  const userScrolledRef = useRef(userScrolled);
  const lastChatScrollMetricsRef = useRef<{
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  useEffect(() => {
    userScrolledRef.current = userScrolled;
  }, [userScrolled]);

  const inputRef = useRef(input);
  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  const {
    zoomedImage,
    loadedImages,
    profileMenuOpen,
    profileMenuPosition,
    learnMenuOpen,
    complianceMenuOpen,
    connectMenuOpen,
    helpMenuOpen,
    showPricingModal,
    showFirstVisitModal,
    showPromptBuilder,
    showGenerationLimitModal,
    showUpgradeModal,
    upgradeModalSource,
    showExtraCreditsInPricing,
    showDeleteModal,
    showCancelModal,
    deleteTargetId,
    deleteMessage,
    settingsOpen,
    settingsInitialTab,
    setZoomedImage,
    setLoadedImages,
    setProfileMenuOpen,
    setProfileMenuPosition,
    setLearnMenuOpen,
    setComplianceMenuOpen,
    setConnectMenuOpen,
    setHelpMenuOpen,
    setShowPricingModal,
    setShowFirstVisitModal,
    setShowPromptBuilder,
    setShowGenerationLimitModal,
    setShowUpgradeModal,
    setUpgradeModalSource,
    setShowExtraCreditsInPricing,
    setShowDeleteModal,
    setShowCancelModal,
    setDeleteTargetId,
    setDeleteMessage,
    setSettingsOpen,
    setSettingsInitialTab,
  } = useUIStore();


  const {
    limitError,
    creditLimitMessage,
    generationError,
    lastFailedInput,
    lastFailedThreadId,
    voiceError,
    charLimitError,
    setLimitError,
    setCreditLimitMessage,
    setGenerationError,
    setLastFailedInput,
    setLastFailedThreadId,
    setVoiceError,
    setCharLimitError,
  } = useErrorStore();

  // Local state that doesn't belong in stores
  const [authChecked, setAuthChecked] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isRedirectToOnboarding, setIsRedirectToOnboarding] = useState(false);
  const showMultiRowInputRef = useRef(false); // Ref to track current state for closures

  // Function to check if input exceeds one row - wrapper to use refs.
  // Note: This callback reads from multiple mutable refs (showMultiRowInputRef, multiRowInputTextareaRef,
  // chatMultiRowTextareaRef, inputTextareaRef, chatInputTextareaRef). These refs are intentionally NOT
  // in the dependency array — React refs are stable objects whose .current is always read at call time.
  const checkInputRows = useCallback(
    (text: string) => {
      // Check both textarea refs - inputTextareaRef for new chat, chatInputTextareaRef for existing chat
      // Ensure we check the multi-row textareas as well if they are active
      const activeTextarea = showMultiRowInputRef.current
        ? multiRowInputTextareaRef.current || chatMultiRowTextareaRef.current
        : inputTextareaRef.current || chatInputTextareaRef.current;

      const textarea =
        activeTextarea ||
        inputTextareaRef.current ||
        chatInputTextareaRef.current;

      checkInputRowsUtil(
        text,
        textarea,
        setShowMultiRowInput,
        showMultiRowInputRef,
        setTextareaHeight,
      );
    },
    [setShowMultiRowInput, setTextareaHeight],
  );

  // Prompt suggestions for trading ideas
  const promptSuggestions = PROMPT_SUGGESTIONS;

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
    checkInputRows(suggestion);

    setSingleRowTextareaHeight("auto");
    setChatSingleRowTextareaHeight("auto");

    setTimeout(() => {
      const activeTextarea = showMultiRowInputRef.current
        ? multiRowInputTextareaRef.current || chatMultiRowTextareaRef.current
        : inputTextareaRef.current || chatInputTextareaRef.current;

      if (activeTextarea) {
        const newHeight = Math.min(activeTextarea.scrollHeight, 240);
        if (!showMultiRowInputRef.current) {
          setSingleRowTextareaHeight(newHeight);
          setChatSingleRowTextareaHeight(newHeight);
        }
      }
    }, 0);
  };
  const [userEmail, setUserEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [isAutoSubmitting, setIsAutoSubmitting] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("pendingAppPrompt")?.trim();
      const url = new URLSearchParams(window.location.search).get("prompt")?.trim();
      const hasPending = !!(stored || url);
      if (hasPending) {
        useChatStore.getState().setSidebarCollapsed(true);
        useChatStore.getState().setSidebarOpen(false);
      }
      return hasPending;
    }
    return false;
  });

  useEffect(() => {
    if (isAutoSubmitting) {
      setSidebarCollapsed(true);
      setSidebarOpen(false);
    }
  }, [isAutoSubmitting, setSidebarCollapsed, setSidebarOpen]);

  const emitPromptEvent = useCallback(
    (eventName: string, details: Record<string, any> = {}) => {
      const threadIdContext =
        details.threadId !== undefined
          ? details.threadId
          : activeChatId === "new"
            ? null
            : activeChatId;
      const metadata = {
        ...details,
        threadId: threadIdContext,
      };

      try {
        sendGTMEvent({ event: eventName, value: metadata });
      } catch (error) {
        console.debug("gtag telemetry error:", error);
      }

      try {
        void fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: eventName,
            metadata: {
              ...metadata,
              email: userEmail || undefined,
              timestamp: new Date().toISOString(),
            },
          }),
        });
      } catch (error) {
        console.debug("Analytics tracking error:", error);
      }
    },
    [activeChatId, userEmail],
  );

  const [assistantLoading, setAssistantLoading] = useState(false);

  // Keep track of the most recent image URL provided by the backend so we can
  // still show it if the stream stalls before 'done' transitions the UI.
  const lastImageUrlRef = useRef<string | null>(null);
  // Track the threadId of the generation that owns the current image URL
  const currentImageGenerationThreadIdRef = useRef<string | null>(null);
  const pendingPromptContextsRef = useRef<Map<string, PromptRequestContext>>(
    new Map(),
  );
  // Prevent double recording of a generation in DB
  const hasRecordedGenerationRef = useRef(false);
  const exhaustedCompileRef = useRef(false);
  const exhaustedSavedRef = useRef(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const dropdownRef = useRef(null);
  const [isServerBusy, setIsServerBusy] = useState(false);
  const [showServerBusyAlert, setShowServerBusyAlert] = useState(false);
  const [showServerAvailableAlert, setShowServerAvailableAlert] =
    useState(false);
  const pollServerStatus = useRef(null);
  const profileMenuRef = useRef(null);
  const profileButtonRef = useRef(null);
  const lastModalTriggerRef = useRef<HTMLElement | null>(null);
  const [menuTimeouts, setMenuTimeouts] = useState({
    learn: null,
    compliance: null,
    connect: null,
  });
  // Add state for extra generations and base limit
  const [extraAICodeGenerations, setExtraAICodeGenerations] = useState(0);
  const [baseAICodeGenLimit, setBaseAICodeGenLimit] = useState(0);
  const [numberOfAICodeGenerations, setNumberOfAICodeGenerations] = useState(0);
  // Add state for packageType in ChatPage
  const [packageType, setPackageType] = useState("");
  const [currentThreadCount, setCurrentThreadCount] = useState(0);
  const [threadLimit, setThreadLimit] = useState(1);
  const [threadLimitReached, setThreadLimitReached] = useState(false);
  const [threadLimitModalPlan, setThreadLimitModalPlan] = useState<
    "pro" | "business" | "enterprise" | "hobby" | "free" | "delete" | null
  >(null);
  const [aiCodeGenLimitReached, setAiCodeGenLimitReached] = useState(false);
  const [creditsStatusLoaded, setCreditsStatusLoaded] = useState(false);
  const [showQuotaReset, setShowQuotaReset] = useState(false);
  const [showFeedbackPopup, setShowFeedbackPopup] = useState(false);
  const [forcedFeedbackType, setForcedFeedbackType] = useState<
    "STRATEGY_SIMPLE" | "STRATEGY_DETAILED" | "PAGE_FEEDBACK" | null
  >(null);
  const previousAssistantLoadingRef = useRef(false);
  const previousLastFailedInputRef = useRef<string>("");
  const lastUpgradeProcessedRef = useRef<string | null>(null);
  const [cancelMessage, setCancelMessage] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState("expert");
  const apiUrl = getConfig().BACKEND_URL;
  const socketBootstrappedRef = useRef(false);
  const normalizedPackageType = (packageType || "hobby").trim().toLowerCase();
  const promptCharLimit = useMemo(
    () => getPromptCharLimit(packageType),
    [packageType],
  );
  const isFeedbackTester = useMemo(() => {
    const normalizedEmail = userEmail.trim().toLowerCase();
    return normalizedEmail.endsWith("@test.pinegen");
  }, [userEmail]);

  /** QA accounts that can see the Pipeline Stage Preview panel */
  const isQAAccount = useMemo(
    () => isFeedbackTester || normalizedPackageType === "test",
    [isFeedbackTester, normalizedPackageType],
  );

  const feedbackTargetingScope = useMemo(() => {
    const email = userEmail.trim().toLowerCase();
    return email.length > 0 ? `email:${email}` : "";
  }, [userEmail]);

  const feedbackTargeting = useFeedbackTargeting({
    scope: feedbackTargetingScope,
    enabled:
      !!feedbackTargetingScope &&
      isAuthenticated &&
      !isFeedbackTester &&
      !profileMenuOpen &&
      !settingsOpen,
  });

  // Safety guard: never let feedback overlays compete with profile/settings
  // interactions. This preserves the old modal behavior and prevents click
  // interception regressions.
  useEffect(() => {
    if (!profileMenuOpen && !settingsOpen) return;
    setShowFeedbackPopup(false);
    setForcedFeedbackType(null);
    feedbackTargeting.clearPending();
  }, [profileMenuOpen, settingsOpen, feedbackTargeting.clearPending]);

  // Detect generation lifecycle from existing app state and forward normalized
  // events to the centralized feedback targeting engine.
  useEffect(() => {
    const wasLoading = previousAssistantLoadingRef.current;
    if (wasLoading && !assistantLoading) {
      const failureSurfaced =
        Boolean(generationError) ||
        Boolean(
          lastFailedInput &&
          lastFailedInput !== previousLastFailedInputRef.current,
        );
      if (!failureSurfaced && !isStreamStoppedRef.current) {
        feedbackTargeting.dispatch({
          kind: "generation_completed",
          now: Date.now(),
        });
      }
    }
    previousAssistantLoadingRef.current = assistantLoading;
  }, [assistantLoading, generationError, lastFailedInput, feedbackTargeting]);

  useEffect(() => {
    if (
      lastFailedInput &&
      lastFailedInput !== previousLastFailedInputRef.current
    ) {
      feedbackTargeting.dispatch({
        kind: "generation_failed",
        now: Date.now(),
      });
    }
    previousLastFailedInputRef.current = lastFailedInput || "";
  }, [lastFailedInput, feedbackTargeting]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    const plan = params.get("plan") || "";
    if (payment !== "success") return;
    const dedupeKey = `${plan}:${window.location.search}`;
    if (lastUpgradeProcessedRef.current === dedupeKey) return;
    lastUpgradeProcessedRef.current = dedupeKey;
    feedbackTargeting.dispatch({
      kind: "upgrade_completed",
      now: Date.now(),
    });
  }, [feedbackTargeting]);
  const totalAvailableCredits = baseAICodeGenLimit + extraAICodeGenerations;
  const remainingCredits = Math.max(
    0,
    totalAvailableCredits - numberOfAICodeGenerations,
  );

  const premiumStatus = getPremiumCreditStatus(
    packageType,
    baseAICodeGenLimit,
    extraAICodeGenerations,
    numberOfAICodeGenerations,
  );

  const nearCreditLimitThreshold = 2;
  const effectiveNearAiCodeGenLimit =
    creditsStatusLoaded &&
    premiumStatus.isHobbyOrFree &&
    remainingCredits > 0 &&
    remainingCredits <= nearCreditLimitThreshold;

  const effectiveAiCodeGenLimitReached =
    creditsStatusLoaded &&
    premiumStatus.isHobbyOrFree &&
    totalAvailableCredits > 0 &&
    numberOfAICodeGenerations >= totalAvailableCredits;

  const appPageViewTrackedRef = useRef(false);
  const proLocked = !["pro", "business", "enterprise", "test"].includes(
    normalizedPackageType,
  );
  // Extra generations modal state
  const [showExtraGenModal, setShowExtraGenModal] = useState(false);
  const [extraGenAmount, setExtraGenAmount] = useState("");
  const [extraGenCalculated, setExtraGenCalculated] = useState(0);
  const [extraGenError, setExtraGenError] = useState("");
  const [extraGenLoading, setExtraGenLoading] = useState(false);
  const [showExtraGenPaymentModal, setShowExtraGenPaymentModal] =
    useState(false);
  /** Buy-extra-credits (same flow as ChatInput), opened from GenerationLimitModal for paid tiers */
  const [showBuyExtraCreditsModal, setShowBuyExtraCreditsModal] =
    useState(false);

  // Auto switch to standard model when credits are over for pro, business, and enterprise (not in free)
  useEffect(() => {
    if (!creditsStatusLoaded) return;
    const isBusinessOrPro = ["pro", "business", "enterprise"].includes(
      normalizedPackageType,
    );
    if (isBusinessOrPro) {
      if (!premiumStatus.hasPremiumCredits) {
        if (selectedModel !== "standard") {
          setSelectedModel("standard");
        }
      } else {
        if (selectedModel !== "expert") {
          setSelectedModel("expert");
        }
      }
    } else {
      if (selectedModel !== "expert") {
        setSelectedModel("expert");
      }
    }
  }, [
    creditsStatusLoaded,
    normalizedPackageType,
    premiumStatus.hasPremiumCredits,
    selectedModel,
  ]);

  const handleModelChange = useCallback((modelId: string) => {
    setSelectedModel(modelId);
  }, []);
  // Pricing and user package state for extra generations
  const [pricing, setPricing] = useState<PricingData>(DEFAULT_PRICING);
  const [userPackage, setUserPackage] = useState<
    "hobby" | "pro" | "business" | "enterprise" | null
  >(null);
  const [billingType, setBillingType] = useState<"monthly" | "yearly" | null>(
    null,
  );
  const [autoRenewal, setAutoRenewal] = useState(false);

  // Helper functions for extra generations modal
  const getPricePerGen = () => {
    if (userPackage === "business") {
      return pricing.businessMonthly / 500;
    }
    if (userPackage === "pro") {
      return pricing.proMonthly / 50;
    }
    return 0;
  };

  const handleExtraGenAmountChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const value = e.target.value.replace(/[^0-9.]/g, "");
    setExtraGenAmount(value);
    const dollars = parseFloat(value);
    const pricePerGen = getPricePerGen();
    if (!isNaN(dollars) && dollars > 0 && pricePerGen > 0) {
      setExtraGenCalculated(Math.floor(dollars / pricePerGen));
    } else {
      setExtraGenCalculated(0);
    }
  };

  const handleBuyExtraGenerations = async () => {
    setExtraGenLoading(true);
    setExtraGenError("");
    try {
      const response = await fetch("/api/auth/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "extra-generations",
          email: userEmail,
          amount: parseFloat(extraGenAmount),
          generations: extraGenCalculated,
          package: userPackage,
          origin: window.location.origin,
          autoRenewal: autoRenewal,
        }),
      });
      const data = await response.json();
      if (!data.id) throw new Error("No session ID returned");
      const stripe = await loadStripe(getConfig().STRIPE_PUBLISHABLE_KEY);
      if (!stripe) throw new Error("Failed to load Stripe");
      const result = await stripe.redirectToCheckout({ sessionId: data.id });
      if (result.error) throw new Error(result.error.message);
    } catch (e) {
      setExtraGenError((e as Error).message || "Failed to start payment.");
    }
    setExtraGenLoading(false);
  };

  // Add send button state
  const [sendButtonState, setSendButtonState] = useState<
    "idle" | "generating" | "compiling"
  >("idle");

  // Add detailed generation status state
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({
    stage: "idle", // 'idle', 'preparing', 'extracting_keywords', 'generating', 'sending_script', 'compiling', 'analyzing_output', 'retrying', 'regenerating'
    phase: null, // 'start', 'success', 'fail', 'recompiling'
    message: "",
    isCompiling: false,
    isRegenerating: false,
  });
  // Track if backend has confirmed "Preparing Your Request" status
  const [isPreparingStatusConfirmed, setIsPreparingStatusConfirmed] =
    useState(false);
  // Track if 4 seconds have passed since request started (to show stop button)
  const [canShowStopButton, setCanShowStopButton] = useState(false);
  const stopButtonDelayTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Code regeneration reset key for typewriter effect
  const [codeResetKey, setCodeResetKey] = useState(0);
  // Status event log for current generation
  const [generationStatusLog, setGenerationStatusLog] = useState(
    [] as Array<{
      time: string;
      type: string;
      stage?: string;
      phase?: string | null;
      message?: string;
    }>,
  );

  /** Short gap so top pill and inline LoadingBar do not flash over each other. */
  const PROGRESS_UI_SWITCH_DELAY_MS = 200;
  const [debouncedFloatingGenerationPill, setDebouncedFloatingGenerationPill] =
    useState(false);
  const [debouncedInlineGenerationBar, setDebouncedInlineGenerationBar] =
    useState(true);
  const [inlineProgressInView, setInlineProgressInView] = useState(false);
  const leftThreadBottomDuringGenRef = useRef(false);

  useEffect(() => {
    if (!assistantLoading) return;
    lastChatScrollMetricsRef.current = null;
    leftThreadBottomDuringGenRef.current = false;
  }, [assistantLoading]);

  useEffect(() => {
    const genActive = assistantLoading || generationStatus.stage !== "idle";
    if (!genActive || !isChatStarted) {
      setInlineProgressInView(false);
      return;
    }

    const container = chatContainerRef.current;
    if (!container) {
      setInlineProgressInView(false);
      return;
    }

    const visibilityMap = new Map<Element, boolean>();

    const recomputeVisible = () => {
      const hasVisibleInlineProgress = Array.from(visibilityMap.values()).some(
        Boolean,
      );
      setInlineProgressInView((prev) =>
        prev === hasVisibleInlineProgress ? prev : hasVisibleInlineProgress,
      );
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibilityMap.set(entry.target, entry.isIntersecting);
        });
        recomputeVisible();
      },
      {
        root: container,
        threshold: 0.35,
        // Consolidated safe viewport: inline progress is considered visible only
        // between top header area and bottom input area.
        rootMargin: "-88px 0px -140px 0px",
      },
    );

    const syncObservedInlineBars = () => {
      const inlineProgressNodes = Array.from(
        container.querySelectorAll<Element>('[data-inline-progress="true"]'),
      );

      visibilityMap.forEach((_, element) => {
        if (!inlineProgressNodes.includes(element)) {
          visibilityMap.delete(element);
          intersectionObserver.unobserve(element);
        }
      });

      inlineProgressNodes.forEach((element) => {
        if (!visibilityMap.has(element)) {
          visibilityMap.set(element, false);
          intersectionObserver.observe(element);
        }
      });

      recomputeVisible();
    };

    syncObservedInlineBars();
    const mutationObserver = new MutationObserver(syncObservedInlineBars);
    mutationObserver.observe(container, { childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      intersectionObserver.disconnect();
      setInlineProgressInView(false);
    };
  }, [isChatStarted, assistantLoading, generationStatus.stage]);

  useEffect(() => {
    const genActive = assistantLoading || generationStatus.stage !== "idle";
    // Never show both progress UIs together; floating pill is the fallback
    // when inline progress is outside visible viewport.
    if (!genActive || !isChatStarted || inlineProgressInView) {
      setDebouncedFloatingGenerationPill(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDebouncedFloatingGenerationPill(true);
    }, PROGRESS_UI_SWITCH_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [
    isChatStarted,
    assistantLoading,
    generationStatus.stage,
    inlineProgressInView,
  ]);

  useEffect(() => {
    const genActive = assistantLoading || generationStatus.stage !== "idle";
    if (!genActive) {
      leftThreadBottomDuringGenRef.current = false;
      setDebouncedInlineGenerationBar(true);
      return;
    }
    setDebouncedInlineGenerationBar(true);
  }, [userScrolled, assistantLoading, generationStatus.stage]);

  // Helper function to check if request is in progress
  const isRequestInProgress = () => sendButtonState !== "idle";
  // Add iOS detection
  const [isIOS, setIsIOS] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileDetected, setIsMobileDetected] = useState(false);

  // Support chat state
  const [supportChatOpen, setSupportChatOpen] = useState(false);
  const [supportChatHasUnread, setSupportChatHasUnread] = useState(
    () =>
      typeof window !== "undefined" &&
      localStorage.getItem("supportChatHasUnread") === "true",
  );

  // Immediate mobile detection for hamburger menu visibility
  const [showMobileHeader, setShowMobileHeader] = useState(false);
  // Add chat started state for input positioning
  const [showTooltip, setShowTooltip] = useState(false);
  const [showSidebarTooltip, setShowSidebarTooltip] = useState(false);

  // Immediate mobile detection for hamburger menu
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check if we're on mobile immediately
    const checkMobile = () => {
      const width = window.innerWidth;
      const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      const isMobileUA =
        /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent,
        );

      const isMobileScreen = width < 1024; // Show mobile header on tablets too
      setShowMobileHeader(isMobileScreen);
    };

    checkMobile();

    // Also check on resize
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Bootstrap centralized socket connection on /app load.
  useEffect(() => {
    if (socketBootstrappedRef.current) return;
    socketBootstrappedRef.current = true;
    let retryTimer: ReturnType<typeof setInterval> | null = null;

    const ensureSocketConnected = () => {
      socketService.connect(apiUrl).catch(() => {
        // Keep page usable even if socket bootstrap fails.
        // Retry in background so /app keeps trying to stay connected.
        socketBootstrappedRef.current = false;
      });
    };

    ensureSocketConnected();
    retryTimer = setInterval(() => {
      ensureSocketConnected();
    }, 15000);

    return () => {
      if (retryTimer) {
        clearInterval(retryTimer);
      }
    };
  }, [apiUrl]);

  // Refs for auto-scroll
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef(null);
  const inputTextareaRef = useRef(null);
  const chatInputTextareaRef = useRef(null);
  const multiRowInputTextareaRef = useRef(null); // Ref for multi-row textarea in welcome screen
  const chatMultiRowTextareaRef = useRef(null); // Ref for multi-row textarea in chat
  const promptStartTimeRef = useRef(null);
  // Refs to preserve cursor position when switching between single-row and multi-row textareas
  const savedCursorPositionRef = useRef<number | null>(null);
  const savedSelectionStartRef = useRef<number | null>(null);
  const savedSelectionEndRef = useRef<number | null>(null);
  const shouldRestoreCursorRef = useRef<boolean>(false);
  const scrollEndTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Voice recognition state and refs
  const [isRecording, setIsRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  // voiceError and setVoiceError are now from useErrorStore
  const recognitionRef = useRef<any>(null);
  const isManualStopRef = useRef<boolean>(false);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastInterimTextRef = useRef<string>(""); // Track last interim text
  const streamReaderRef =
    useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null); // Ref to store stream reader for cancellation
  const activeStreamThreadIdRef = useRef<string | null>(null); // Ref to track threadId of active stream
  const isStreamStoppedRef = useRef<boolean>(false); // Ref to track if stream was manually stopped
  const stopActiveStreamRef = useRef<(() => Promise<void>) | null>(null);
  const releaseSubmissionGateRef = useRef<(() => void) | null>(null);

  // Stop stream handler - defined early for use in JSX
  const handleStopStream = async () => {
    try {
      // Notify centralized feedback targeting that the user cancelled.
      feedbackTargeting.dispatch({
        kind: "generation_stopped",
        now: Date.now(),
      });

      // Use the stored threadId from when stream started
      // This is the exact threadId that was sent to /event/stream
      let threadId = activeStreamThreadIdRef.current;

      // Fallback: If stored threadId is not available, try to get it from activeChatId
      // This handles cases where the ref might have been cleared or not set
      if (!threadId && activeChatId && activeChatId !== "new") {
        const activeChat = chats.find((c) => c.threadId === activeChatId);
        threadId = activeChat?.threadId || activeChatId;
      }

      // Atomically cancel/reset stream and release internal request lock.
      // This is critical to allow the user to submit again immediately.
      await stopActiveStreamRef.current?.();
      // Unblock handleSubmit so the user can send a new prompt right away.
      releaseSubmissionGateRef.current?.();

      const isValidThreadId =
        threadId &&
        typeof threadId === "string" &&
        threadId.trim().length > 0 &&
        threadId !== "null" &&
        threadId !== "undefined";

      const logStopToServer = (payload: {
        threadId?: string;
        status: string;
        statusCode?: number;
        errorMessage?: string;
        activeChatId?: string | null;
      }) => {
        fetch("/api/event/stop-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            activeChatId: payload.activeChatId ?? activeChatId,
          }),
        }).catch(() => { });
      };

      if (isValidThreadId && apiUrl) {
        // Send stop request to backend asynchronously (don't wait)
        // This handles the race condition where backend hasn't registered task yet
        const stopBackend = async () => {
          const threadIdString = String(threadId).trim();
          const requestBody = { thread_id: threadIdString };

          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 2000);

            try {
              const response = await fetch(`${apiUrl}/event/stop`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
                signal: controller.signal,
              });

              clearTimeout(timeoutId);

              if (!response.ok) {
                if (response.status === 404) {
                  logStopToServer({
                    threadId: threadIdString,
                    status: "not_found",
                    statusCode: 404,
                    activeChatId,
                  });
                } else {
                  logStopToServer({
                    threadId: threadIdString,
                    status: "backend_error",
                    statusCode: response.status,
                    activeChatId,
                  });
                }
              } else {
                logStopToServer({
                  threadId: threadIdString,
                  status: "success",
                  activeChatId,
                });
              }
            } catch (fetchError: unknown) {
              clearTimeout(timeoutId);
              const err = fetchError as { name?: string; message?: string };
              if (err.name === "AbortError") {
                logStopToServer({
                  threadId: threadIdString,
                  status: "timeout",
                  activeChatId,
                });
              } else {
                logStopToServer({
                  threadId: threadIdString,
                  status: "network_error",
                  errorMessage: err?.message ?? String(fetchError),
                  activeChatId,
                });
              }
            }
          } catch (error) {
            logStopToServer({
              threadId: threadIdString,
              status: "error",
              errorMessage:
                error instanceof Error ? error.message : String(error),
              activeChatId,
            });
          }
        };

        stopBackend().catch(() => { });
      } else {
        logStopToServer({
          threadId: threadId ?? undefined,
          status: "skipped",
          activeChatId,
        });
      }

      // Update the last message to stop streaming, clear code block, and add a system message
      setChats((prevChats) =>
        prevChats.map((chat) => {
          if (chat.threadId === activeChatId && chat.messages.length > 0) {
            // Clear code, explanation, and image from the last message (assistant message)
            const updatedMessages = chat.messages.map((msg, idx, arr) => {
              if (idx === arr.length - 1) {
                // This is the last message - clear code block and stop streaming
                return {
                  ...msg,
                  code: "",
                  explanation: "",
                  image_url: "",
                  isStreaming: false,
                  stopped: true,
                };
              }
              return msg;
            });
            return { ...chat, messages: updatedMessages };
          }
          return chat;
        }),
      );
    } catch (error) {
      // console.error("🛑 [STOP] Error stopping stream:", error);
      // Still reset stream state even if the stop flow throws.
      await stopActiveStreamRef.current?.();
      releaseSubmissionGateRef.current?.();

      // Add system message even on error - also clear code block from last message
      setChats((prevChats) =>
        prevChats.map((chat) => {
          if (chat.threadId === activeChatId && chat.messages.length > 0) {
            // Clear code, explanation, and image from the last message (assistant message)
            const updatedMessages = chat.messages.map((msg, idx, arr) => {
              if (idx === arr.length - 1) {
                // This is the last message - clear code block and stop streaming
                return {
                  ...msg,
                  code: "",
                  explanation: "",
                  image_url: "",
                  isStreaming: false,
                  stopped: true,
                };
              }
              return msg;
            });
            return { ...chat, messages: updatedMessages };
          }
          return chat;
        }),
      );
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Detect iOS devices (including iPadOS)
      const ua = navigator.userAgent;
      const isIOSDevice =
        (/iPad|iPhone|iPod/.test(ua) ||
          (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) &&
        !(window as any).MSStream;
      setIsIOS(Boolean(isIOSDevice));

      // Apply iOS-specific body class if needed
      if (isIOSDevice) {
        document.body.classList.add("ios-device");
      }

      // Check if mobile and apply chat-page-mobile class
      const isMobileDevice =
        window.innerWidth < 768 ||
        /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent,
        ) ||
        (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
      setIsMobile(Boolean(isMobileDevice));
      if (isMobileDevice) {
        document.body.classList.add("chat-page-mobile");
      }

      // Disable first-visit prompt builder popup globally:
      // keep this flag always marked as seen/displayed.
      localStorage.setItem("hasSeenPromptBuilder", "true");
      setShowFirstVisitModal(false);

      // Cleanup function to remove classes when component unmounts
      return () => {
        document.body.classList.remove("chat-page-mobile");
      };
    }
  }, [isAuthenticated]);

  // Prompt builder first-visit popup disabled for all accounts.
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("hasSeenPromptBuilder", "true");
      setShowFirstVisitModal(false);
    }
  }, []);

  // Sync ref with state
  useEffect(() => {
    showMultiRowInputRef.current = showMultiRowInput;
  }, [showMultiRowInput]);

  // Reset textarea heights when input is cleared (Single Source of Truth)
  useEffect(() => {
    if (!input.trim()) {
      setSingleRowTextareaHeight("auto");
      setChatSingleRowTextareaHeight("auto");
    }
  }, [input, setSingleRowTextareaHeight, setChatSingleRowTextareaHeight]);

  // Auto-focus textarea when switching between single-row and multi-row and restore cursor position.
  // Only runs when shouldRestoreCursorRef is true (i.e., the switch was triggered by user typing),
  // to avoid stealing focus after send/clear which would keep the mobile keyboard open.
  useEffect(() => {
    if (!shouldRestoreCursorRef.current) return;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const rafId = requestAnimationFrame(() => {
      timeoutId = setTimeout(() => {
        const activeTextarea = showMultiRowInput
          ? multiRowInputTextareaRef.current || chatMultiRowTextareaRef.current
          : inputTextareaRef.current || chatInputTextareaRef.current;

        if (activeTextarea && document.activeElement !== activeTextarea) {
          activeTextarea.focus();

          // Restore cursor position if we have a saved position
          if (
            shouldRestoreCursorRef.current &&
            savedCursorPositionRef.current !== null
          ) {
            const position = Math.min(
              savedCursorPositionRef.current,
              input.length,
            );
            const selectionStart =
              savedSelectionStartRef.current !== null
                ? Math.min(savedSelectionStartRef.current, input.length)
                : position;
            const selectionEnd =
              savedSelectionEndRef.current !== null
                ? Math.min(savedSelectionEndRef.current, input.length)
                : position;

            activeTextarea.setSelectionRange(selectionStart, selectionEnd);
          }
        }
        shouldRestoreCursorRef.current = false;
        savedCursorPositionRef.current = null;
        savedSelectionStartRef.current = null;
        savedSelectionEndRef.current = null;
      }, 0);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [showMultiRowInput]);

  // Immediate client-side hydration of sidebar chat history from local cache (0ms instant display)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const lastEmail = localStorage.getItem("lastUserEmail");
        if (lastEmail) {
          const cached = localStorage.getItem(`pinegen_cached_chats_${lastEmail}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setChats((prev) => (prev.length === 0 ? parsed : prev));
              setLoadingThreads(false);
            }
          }
        }
      } catch (err) {
        console.warn("Failed to restore initial cached chats:", err);
      }
    }
  }, [setChats, setLoadingThreads]);

  // Persist updated chats to localStorage cache whenever chat history changes
  useEffect(() => {
    if (!userEmail || chats.length === 0) return;
    try {
      localStorage.setItem(`pinegen_cached_chats_${userEmail}`, JSON.stringify(chats));
      localStorage.setItem("lastUserEmail", userEmail);
    } catch {
      try {
        // Fallback for quota limit: cache lightweight summary
        const lightweight = chats.map((c) => ({
          id: c.id,
          threadId: c.threadId,
          title: c.title,
          createdAt: c.createdAt,
          lastMessageAt: c.lastMessageAt,
          dateGroup: c.dateGroup,
          messages: (c.messages || []).slice(0, 2),
        }));
        localStorage.setItem(`pinegen_cached_chats_${userEmail}`, JSON.stringify(lightweight));
        localStorage.setItem("lastUserEmail", userEmail);
      } catch {}
    }
  }, [userEmail, chats]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(max-width: 768px)");
    const uaIsMobile =
      /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent,
      );

    const computeIsMobile = () => {
      const isMobileDevice =
        (mq && mq.matches) || uaIsMobile || window.innerWidth < 768;

      // Add additional mobile detection for better reliability
      const isTouchDevice =
        "ontouchstart" in window || navigator.maxTouchPoints > 0;
      const isSmallScreen = window.innerWidth < 768;
      const isMobileUserAgent =
        /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent,
        );

      const finalMobileState =
        isMobileDevice || (isTouchDevice && isSmallScreen && isMobileUserAgent);

      setIsMobile(finalMobileState);
      setIsMobileDetected(finalMobileState);

      if (finalMobileState) {
        document.body.classList.add("chat-page-mobile");
      } else {
        document.body.classList.remove("chat-page-mobile");
      }
    };

    // Initial evaluation (for production mobile timing differences)
    computeIsMobile();

    // Media query change listener (with fallback for older browsers)
    const mqListener = () => computeIsMobile();
    try {
      mq.addEventListener("change", mqListener);
    } catch (_e) {
      // Safari/iOS fallback
      (mq as any).addListener(mqListener);
    }

    // Additional lifecycle events that differ on mobile browsers
    window.addEventListener("resize", computeIsMobile);
    window.addEventListener("orientationchange", computeIsMobile);
    window.addEventListener("visibilitychange", computeIsMobile);
    window.addEventListener("pageshow", computeIsMobile);

    return () => {
      try {
        mq.removeEventListener("change", mqListener);
      } catch (_e) {
        (mq as any).removeListener(mqListener);
      }
      window.removeEventListener("resize", computeIsMobile);
      window.removeEventListener("orientationchange", computeIsMobile);
      window.removeEventListener("visibilitychange", computeIsMobile);
      window.removeEventListener("pageshow", computeIsMobile);
    };
  }, []);

  // Track and persist user intent for sidebar on mobile
  const userSidebarIntentRef = useRef<null | boolean>(null);
  const updateSidebarOpen = useCallback(
    (
      nextOpen: boolean,
      source: "hamburger" | "overlay" | "closeBtn" | "auto",
    ) => {
      // Record only non-auto sources as explicit user/tour intent
      if (source !== "auto") {
        userSidebarIntentRef.current = nextOpen;
        try {
          if (typeof window !== "undefined") {
            sessionStorage.setItem("sidebarOpenMobile", String(nextOpen));
          }
        } catch (_e) {
          /* ignore */
        }
      }
      setSidebarOpen(nextOpen);
    },
    [],
  );

  // Hydrate persisted sidebar state on mount (mobile only)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      isAutoSubmitting ||
      localStorage.getItem("pendingAppPrompt")?.trim() ||
      new URLSearchParams(window.location.search).get("prompt")?.trim()
    ) {
      setSidebarOpen(false);
      userSidebarIntentRef.current = false;
      hasAutoClosedOnMobileRef.current = true;
      return;
    }

    // Use a small delay to ensure mobile detection has completed
    const timeoutId = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem("sidebarOpenMobile");
        if (saved != null) {
          const savedBool = saved === "true";
          // Only set if we're actually on mobile and no auto-init has happened
          if (isMobile && !hasAutoClosedOnMobileRef.current) {
            setSidebarOpen(savedBool);
            userSidebarIntentRef.current = savedBool;
          }
        } else if (isMobile) {
          // Default closed on mobile so user sees chat interface directly
          setSidebarOpen(false);
          userSidebarIntentRef.current = false;
        }
      } catch (_e) {
        /* ignore */
      }
    }, 100); // Small delay to avoid race conditions

    return () => clearTimeout(timeoutId);
  }, [isMobile, isAutoSubmitting, setSidebarOpen]);

  // Ensure sidebar is closed on mobile by default unless explicitly opened by user
  const hasAutoClosedOnMobileRef = useRef(false);
  useEffect(() => {
    if (isMobile && !hasAutoClosedOnMobileRef.current) {
      const timeoutId = setTimeout(() => {
        const hasPending =
          typeof window !== "undefined" &&
          Boolean(
            isAutoSubmitting ||
              localStorage.getItem("pendingAppPrompt")?.trim() ||
              new URLSearchParams(window.location.search).get("prompt")?.trim()
          );

        if (hasPending || isChatStarted) {
          updateSidebarOpen(false, "auto");
          hasAutoClosedOnMobileRef.current = true;
          return;
        }

        // Respect persisted user intent if explicitly set to true
        const intended = userSidebarIntentRef.current;
        const next = intended === true ? true : false;
        updateSidebarOpen(next, "auto");
        hasAutoClosedOnMobileRef.current = true;
      }, 150);

      return () => clearTimeout(timeoutId);
    }
    if (!isMobile) {
      hasAutoClosedOnMobileRef.current = false;
    }
  }, [isMobile, isAutoSubmitting, isChatStarted, updateSidebarOpen]);

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        setSpeechSupported(true);
        const recognition = new SpeechRecognition();
        recognition.continuous = true; // Keep recording until manually stopped
        recognition.interimResults = true;
        recognition.lang = "en-US";
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsRecording(true);
          isManualStopRef.current = false;
          lastInterimTextRef.current = ""; // Reset interim text on start
        };

        recognition.onresult = (event: any) => {
          let finalTranscript = "";
          let interimTranscript = "";

          // Get all results
          for (let i = 0; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          // Show interim results in real-time as user speaks
          if (interimTranscript) {
            // // console.log("' Interim speech (live):", interimTranscript);

            // Remove previous interim text and add new interim text
            let baseInput = inputRef.current;
            if (lastInterimTextRef.current) {
              baseInput = inputRef.current.slice(
                0,
                -lastInterimTextRef.current.length,
              );
            }
            lastInterimTextRef.current = interimTranscript;
            const newValue = baseInput + interimTranscript;
            setInput(newValue);
            checkInputRows(newValue); // Ensure it switches to multi-row if needed during interim

            // Auto-resize after updating input from speech
            setTimeout(() => {
              const textarea = showMultiRowInputRef.current
                ? multiRowInputTextareaRef.current || chatMultiRowTextareaRef.current
                : inputTextareaRef.current || chatInputTextareaRef.current;

              if (textarea && !showMultiRowInputRef.current) {
                // Only manually resize single-row textareas
                textarea.style.height = "auto";
                textarea.style.height =
                  Math.min(textarea.scrollHeight, 240) + "px";
              }
            }, 0);
          }

          // When we get final results, replace interim with final and add space
          if (finalTranscript) {
            // Clear any existing silence timer
            if (silenceTimerRef.current) {
              clearTimeout(silenceTimerRef.current);
            }

            // Remove interim text and add final text with space
            let baseInput = inputRef.current;
            if (lastInterimTextRef.current) {
              baseInput = inputRef.current.slice(
                0,
                -lastInterimTextRef.current.length,
              );
            }
            lastInterimTextRef.current = ""; // Clear interim tracker
            const finalValue = baseInput + finalTranscript + " ";
            setInput(finalValue);
            checkInputRows(finalValue);

            // Auto-resize after updating input from speech
            setTimeout(() => {
              const textarea = showMultiRowInputRef.current
                ? multiRowInputTextareaRef.current || chatMultiRowTextareaRef.current
                : inputTextareaRef.current || chatInputTextareaRef.current;

              if (textarea && !showMultiRowInputRef.current) {
                // Only manually resize single-row textareas
                textarea.style.height = "auto";
                textarea.style.height =
                  Math.min(textarea.scrollHeight, 240) + "px";
              }
            }, 0);

            // Set timer for 1 second silence to stop recording
            silenceTimerRef.current = setTimeout(() => {
              if (!isManualStopRef.current && recognitionRef.current) {
                // // console.log(
                //   "�"� 1 second silence detected, stopping recording"
                // );
                isManualStopRef.current = true;
                try {
                  recognitionRef.current.stop();
                } catch (error) {
                  console.error(
                    "Error stopping recognition after silence:",
                    error,
                  );
                }
              }
            }, 1000);
          }
        };

        recognition.onend = () => {
          setIsRecording(false);

          // Clear silence timer
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }

          // Reset manual stop flag
          isManualStopRef.current = false;
        };

        recognition.onerror = (event: any) => {
          console.error("🔴 Speech recognition error:", event.error);
          setIsRecording(false);

          // Clear silence timer
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }

          // Handle different error types
          switch (event.error) {
            case "not-allowed":
              setVoiceError(
                "Microphone access denied. Please allow microphone permissions.",
              );
              break;
            case "no-speech":
              setVoiceError("No speech detected. Please try again.");
              break;
            case "network":
              setVoiceError(
                "Network error. Please check your connection and try again.",
              );
              break;
            case "audio-capture":
              setVoiceError(
                "Microphone not available. Please check your microphone.",
              );
              break;
            case "service-not-allowed":
              setVoiceError("Speech service not allowed. Please try again.");
              break;
            case "aborted":
              // Don't show error for intentional aborts
              return;
            default:
              setVoiceError(
                `Voice recognition error: ${event.error}. Please try again.`,
              );
          }

          // Clear error after 4 seconds
          setTimeout(() => setVoiceError(""), 4000);
        };

        recognitionRef.current = recognition;
      } else {
        setSpeechSupported(false);
      }
    }

    // Cleanup function
    return () => {
      if (recognitionRef.current) {
        try {
          isManualStopRef.current = true;
          recognitionRef.current.stop();
          recognitionRef.current = null;
        } catch (error) {
          console.error("Error cleaning up speech recognition:", error);
        }
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, []);

  // Use authentication hook
  useAuth({
    setAuthInitialized,
    setIsAuthenticated,
    setIsRedirectToOnboarding,
    setUserEmail,
    setProfileName,
    setPackageType,
    setShowQuotaReset,
    setLoadingThreads,
    setChats,
    setActiveChatId,
    setIsChatStarted,
    setUserScrolled,
    setHasScrolled,
    apiUrl,
  });

  // Set authChecked after auth hook completes
  useEffect(() => {
    if (authInitialized) {
      setAuthChecked(true);
    }
  }, [authInitialized]);

  useAppDeepLinkModals(authInitialized, isAuthenticated, setShowPricingModal);

  useEffect(() => {
    if (!authChecked || !isAuthenticated || !userEmail || !packageType) return;
    if (appPageViewTrackedRef.current) return;
    appPageViewTrackedRef.current = true;
    const raw = packageType.toLowerCase();
    const plan =
      raw === "test"
        ? "hobby"
        : raw === "hobby" || raw === "pro" || raw === "business"
          ? raw
          : "hobby";
  }, [authChecked, isAuthenticated, userEmail, packageType]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpenId(null);
      }
    }
    if (menuOpenId !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpenId]);

  useEffect(() => {
    if (isServerBusy) {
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
          const busy = await checkServerStatus();
          if (!busy) {
            setIsServerBusy(false);
            setShowServerBusyAlert(false);
            setShowServerAvailableAlert(true);
            if (pollServerStatus.current) {
              clearInterval(pollServerStatus.current);
              pollServerStatus.current = null;
            }
            setTimeout(() => setShowServerAvailableAlert(false), 2000);
          }
        } catch (error) {
          const logger = await import("@/lib/logger");
          await logger.logger.error(
            "Server status check error",
            error instanceof Error ? error : new Error(String(error)),
            { pollAttempts },
          );
          // Continue polling on error
        }
      }, 2000);
    }
    return () => {
      if (pollServerStatus.current) clearInterval(pollServerStatus.current);
    };
  }, [isServerBusy]);

  useEffect(() => {
    function handleProfileClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    }
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleProfileClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleProfileClickOutside);
    };
  }, [profileMenuOpen]);

  // Fetch usage/quota info (extra credits are consumed before monthly base quota on the server)
  const fetchAIGenUsage = useCallback(async () => {
    if (!userEmail) return;
    setCreditsStatusLoaded(false);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      // Next.js route (auth via cookie) - same source as Settings; includes extraAICodeGenerations
      const res = await fetch(
        `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
        {
          cache: "no-store",
          credentials: "include",
          signal: controller.signal,
        },
      );
      if (res.ok) {
        const json = await res.json();
        clearTimeout(timeoutId);
        // handle found:false safely
        const pkg = json?.data ?? json ?? null;
        const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();

        const extraRemaining = Math.max(
          0,
          Number(pkg?.extraAICodeGenerations ?? 0),
        );
        setExtraAICodeGenerations(extraRemaining);
        const fallbackBaseByPlan =
          {
            hobby: 5,
            free: 5,
            pro: 50,
            business: 500,
            enterprise: 2500,
            test: Number.MAX_SAFE_INTEGER,
          }[plan] || 5;
        const totalLimitFromApi = Number(pkg?.aiGenLimit);
        const totalAvailableLimit =
          Number.isFinite(totalLimitFromApi) && totalLimitFromApi > 0
            ? totalLimitFromApi
            : fallbackBaseByPlan + extraRemaining;
        const computedBaseLimit = Math.max(
          0,
          totalAvailableLimit - extraRemaining,
        );
        setBaseAICodeGenLimit(computedBaseLimit);
        const usedBase = Number(pkg?.numberOfAICodeGenerations ?? 0);
        setNumberOfAICodeGenerations(usedBase);
        const pkgType = plan;
        // Block only when actual total available credits are fully exhausted.
        setAiCodeGenLimitReached(
          pkgType !== "test" &&
          totalAvailableLimit > 0 &&
          usedBase >= totalAvailableLimit,
        );
        setCurrentThreadCount(pkg?.numberOfThreads || 0);
        setPackageType(pkgType);
        const rawBilling = String(pkg?.billingType ?? "").toLowerCase();
        setBillingType(rawBilling === "yearly" ? "yearly" : "monthly");
        if (
          pkgType === "pro" ||
          pkgType === "business" ||
          pkgType === "enterprise"
        ) {
          setUserPackage(pkgType);
        } else {
          setUserPackage("hobby");
        }
        const threadLimit =
          {
            hobby: 1,
            pro: 5,
            business: 20,
            enterprise: Number.MAX_SAFE_INTEGER,
            test: Number.MAX_SAFE_INTEGER,
          }[pkgType] || 1;
        setThreadLimit(threadLimit);
        setThreadLimitReached(
          pkgType !== "test" && (pkg?.numberOfThreads ?? 0) >= threadLimit,
        );
      }
    } catch {
    } finally {
      setCreditsStatusLoaded(true);
    }
  }, [userEmail]);

  // Fetch pricing data
  useEffect(() => {
    const fetchPricing = async () => {
      try {
        const response = await fetch("/api/pricing", {
          method: "GET",
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        });
        const data = await response.json();
        if (data.success && data.pricing) {
          setPricing(data.pricing);
        }
      } catch (error) {
        console.error("Error fetching pricing:", error);
      }
    };
    fetchPricing();
  }, []);

  useEffect(() => {
    void fetchAIGenUsage();
  }, [fetchAIGenUsage]);

  useEffect(() => {
    setCreditsStatusLoaded(false);
  }, [userEmail]);

  // After extra-credits checkout, webhook may lag slightly - refetch a few times when returning to /app
  useEffect(() => {
    if (!userEmail || typeof window === "undefined") return;
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment !== "success") return;
    void fetchAIGenUsage();
    const t1 = setTimeout(() => void fetchAIGenUsage(), 2000);
    const t2 = setTimeout(() => void fetchAIGenUsage(), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [userEmail, fetchAIGenUsage]);

  // Fetch user package type when email changes
  useEffect(() => {
    if (!userEmail) return;

    // Fetch user package type (client-side)
    const fetchPackageType = async () => {
      try {
        const pkgRes = await fetch(
          `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
          { cache: "no-store", credentials: "include" },
        );
        if (pkgRes.ok) {
          const json = await pkgRes.json();
          // handle found:false safely
          const pkg = json?.data ?? json ?? null;
          const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();
          setPackageType(plan);
          // also read flags off json.data or json
          if (pkg?.showQuotaResetNotification) {
            setShowQuotaReset(true);
            fetch("/api/user-packages/clear-quota-reset-notification", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ email: userEmail }),
            });
          }
        }
      } catch (error) {
        console.error("Error fetching package type:", error);
      }
    };

    fetchPackageType();
  }, [userEmail]);

  // Track if credit limit modal has been shown on page load
  const creditLimitModalShownRef = useRef(false);

  // Show generation limit modal when limit is reached or nearly reached on page load.
  useEffect(() => {
    if (
      (effectiveAiCodeGenLimitReached || effectiveNearAiCodeGenLimit) &&
      !creditLimitModalShownRef.current &&
      authChecked
    ) {
      // Show modal on page load when credit balance is exhausted or nearly exhausted.
      setShowGenerationLimitModal(true);
      creditLimitModalShownRef.current = true;
    } else if (
      !effectiveAiCodeGenLimitReached &&
      !effectiveNearAiCodeGenLimit
    ) {
      // Reset only the auto-open flag when limit is no longer reached.
      // Do NOT force-close the modal here; this can cause flicker/auto-dismiss
      // during quota refresh races.
      creditLimitModalShownRef.current = false;
    }
  }, [
    effectiveAiCodeGenLimitReached,
    effectiveNearAiCodeGenLimit,
    authChecked,
  ]);

  // After each generation, refetch usage
  const afterGeneration = () => {
    fetchAIGenUsage();
  };

  // Update chat started state when active chat changes
  useEffect(() => {
    const activeChat =
      activeChatId === "new"
        ? null
        : chats.find((c) => c.threadId === activeChatId);

    if (activeChat && activeChat.messages.length > 0) {
      setIsChatStarted(true);
    } else if (
      activeChatId === "new" &&
      sendButtonState === "idle" &&
      !isAutoSubmitting
    ) {
      setIsChatStarted(false);
    }
  }, [activeChatId, chats, sendButtonState, isAutoSubmitting]);
  // Don't reset isChatStarted to false for chats without messages during submission

  // Auto-scroll to bottom when switching to a chat with messages (on initial load)
  useEffect(() => {
    const activeChat =
      activeChatId === "new"
        ? null
        : chats.find((c) => c.threadId === activeChatId);
    if (activeChat && activeChat.messages.length > 0 && !userScrolled) {
      if (isUserSelection) {
        // User-initiated selection already handled in handleSelectChat
        setIsUserSelection(false); // Reset flag
      } else {
        // Page refresh/automatic switching - hide content first, then scroll and show
        setHasScrolled(false); // Hide content immediately
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (messagesEndRef.current) {
              const container = messagesEndRef.current.closest(".chat-message-container");
              if (container) {
                container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
              } else {
                messagesEndRef.current.scrollIntoView({
                  behavior: "smooth",
                  block: "end",
                });
              }
              // Wait for scroll animation to complete (300ms) + small buffer
              setTimeout(() => {
                setHasScrolled(true); // Fade in content after scroll
              }, 400);
            } else {
              // Fallback if ref is not available yet
              setTimeout(() => {
                setHasScrolled(true);
              }, 200);
            }
          }, 150); // Slightly longer delay to ensure DOM is fully ready
        });
      }
    } else if (!activeChat || activeChat.messages.length === 0) {
      // For new chat or empty chat, show content immediately
      requestAnimationFrame(() => {
        setHasScrolled(true);
      });
    }
  }, [activeChatId]);

  useEffect(() => {
    lastChatScrollMetricsRef.current = null;
  }, [activeChatId]);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (!assistantLoading && !userScrolled && messagesEndRef.current) {
      requestAnimationFrame(() => {
        if (messagesEndRef.current) {
          const container = messagesEndRef.current.closest(".chat-message-container");
          if (container) {
            container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
          } else {
            messagesEndRef.current.scrollIntoView({
              behavior: "smooth",
              block: "end",
            });
          }
        }
      });
    }
  }, [chats, userScrolled, assistantLoading]);

  // NOTE: Intentionally no forced auto-scroll during live generation.
  // Users should always be able to scroll up freely while streaming.

  // Handle scroll detection to prevent auto-scroll when user manually scrolls
  const handleScroll = (e) => {
    try {
      const container = e.target;
      if (!container) return;

      const scrollable = container.scrollHeight > container.clientHeight + 1;
      const distFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      /** Hysteresis so pill ↔ inline bar does not flicker at the bottom edge. */
      const SCROLL_AWAY_PX = 56;
      const SCROLL_BACK_PX = 36;

      // Add scrolling class to prevent transitions during scroll
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.add("scrolling");
        if (scrollEndTimerRef.current) {
          clearTimeout(scrollEndTimerRef.current);
        }
        scrollEndTimerRef.current = setTimeout(() => {
          if (document.body) {
            document.body.classList.remove("scrolling");
          }
          scrollEndTimerRef.current = null;
        }, 150); // Remove class after scroll stops
      }

      if (!scrollable) {
        setUserScrolled(false);
        lastChatScrollMetricsRef.current = {
          scrollHeight: container.scrollHeight,
          scrollTop: container.scrollTop,
        };
        return;
      }

      const prev = lastChatScrollMetricsRef.current;
      lastChatScrollMetricsRef.current = {
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
      };

      // First sample after thread switch: only record metrics - avoids treating
      // the next layout growth (new message / streaming) as "user scrolled away".
      if (prev === null) {
        return;
      }

      const looksLikeContentGrowthNotUserScroll =
        container.scrollTop === prev.scrollTop &&
        container.scrollHeight > prev.scrollHeight &&
        distFromBottom > SCROLL_AWAY_PX;

      const pinned = userScrolledRef.current;
      if (!pinned && distFromBottom > SCROLL_AWAY_PX) {
        if (!looksLikeContentGrowthNotUserScroll) {
          setUserScrolled(true);
        }
      } else if (pinned && distFromBottom <= SCROLL_BACK_PX) {
        setUserScrolled(false);
      }
    } catch (error) {
      console.warn("Scroll handler error:", error);
    }
  };

  // Function to scroll to bottom
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      const container = messagesEndRef.current.closest(".chat-message-container");
      if (container) {
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      } else {
        messagesEndRef.current.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      }
      setUserScrolled(false);
    }
  };

  useEffect(() => {
    // Device detection and tracking
    const getDeviceTypeCustomer = () => {
      const ua = navigator.userAgent;
      if (
        /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
      ) {
        return "mobile";
      }
      return "desktop";
    };
    const deviceType = getDeviceTypeCustomer();
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceType }),
    });
    sessionStorage.setItem("deviceTracked", "true");
  }, []);

  // Handle clicking outside profile menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target) &&
        profileButtonRef.current &&
        !profileButtonRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileMenuOpen]);

  const handleMenuEnter = (menuType) => {
    if (isMobile) {
      // Toggle submenu on tap for mobile
      switch (menuType) {
        case "learn":
          setLearnMenuOpen(!learnMenuOpen);
          break;
        case "compliance":
          setComplianceMenuOpen(!complianceMenuOpen);
          break;
        case "connect":
          setConnectMenuOpen(!connectMenuOpen);
          break;
      }
    } else {
      // Desktop hover open behavior
      // Clear any existing timeout for this menu
      if (menuTimeouts[menuType]) {
        clearTimeout(menuTimeouts[menuType]);
        setMenuTimeouts((prev) => ({ ...prev, [menuType]: null }));
      }

      // Close all other menus first
      setLearnMenuOpen(false);
      setComplianceMenuOpen(false);
      setConnectMenuOpen(false);

      // Clear any pending timeouts for other menus
      Object.keys(menuTimeouts).forEach((key) => {
        if (key !== menuType && menuTimeouts[key]) {
          clearTimeout(menuTimeouts[key]);
        }
      });
      setMenuTimeouts((prev) => ({
        learn: null,
        compliance: null,
        connect: null,
        [menuType]: prev[menuType],
      }));

      // Set the appropriate menu state
      switch (menuType) {
        case "learn":
          setLearnMenuOpen(true);
          break;
        case "compliance":
          setComplianceMenuOpen(true);
          break;
        case "connect":
          setConnectMenuOpen(true);
          break;
      }
    }
  };

  const handleMenuLeave = (menuType) => {
    if (!isMobile) {
      // Desktop hover close behavior
      // Set a timeout before closing the menu
      const timeout = setTimeout(() => {
        switch (menuType) {
          case "learn":
            setLearnMenuOpen(false);
            break;
          case "compliance":
            setComplianceMenuOpen(false);
            break;
          case "connect":
            setConnectMenuOpen(false);
            break;
        }
        setMenuTimeouts((prev) => ({ ...prev, [menuType]: null }));
      }, 200); // Changed from 300ms to 200ms for faster response

      setMenuTimeouts((prev) => ({ ...prev, [menuType]: timeout }));
    }
  };

  // Support chat handler
  const handleSupportChatClick = useCallback(() => {
    setSupportChatOpen(true);
    // Close sidebar on mobile when support chat is opened
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile, setSidebarOpen]);

  const handleSupportChatClose = useCallback(() => {
    setSupportChatOpen(false);
  }, []);

  // Prevent the entire app from jumping or scrolling by locking the body on the chat page
  useEffect(() => {
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(menuTimeouts).forEach((timeout) => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, [menuTimeouts]);

  // Reset prompt type to default when switching to new chat
  // Use a ref to track the last processed activeChatId to prevent infinite loops
  const lastProcessedChatIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Only reset if activeChatId changed to "new" and we haven't already processed it
    if (activeChatId === "new" && lastProcessedChatIdRef.current !== "new") {
      lastProcessedChatIdRef.current = "new";
      // Reset state when switching chats
      // (promptType removed - backend handles type detection)
    } else if (activeChatId !== "new") {
      // Reset the ref when switching away from "new" chat
      lastProcessedChatIdRef.current = activeChatId;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatId]);

  // Add touch event handlers to prevent scrolling on mobile
  useEffect(() => {
    if (isMobile) {
      // Prevent touchmove events on the body when on mobile
      const handleTouchMove = (e) => {
        // Allow scrolling only in the message container, sidebar, and modals (e.g. pricing)
        const isMessageContainer = e.target.closest(".chat-message-container");
        const isMainContent = e.target.closest(".main-content-stable");
        const isSidebar = e.target.closest(".sidebar-stable");
        const isOverlay = e.target.closest("[data-overlay]");
        const isModal = e.target.closest("[data-modal]");

        if (
          !isMessageContainer &&
          !isMainContent &&
          !isSidebar &&
          !isOverlay &&
          !isModal
        ) {
          e.preventDefault();
        }
      };

      // Use more specific touch-action instead of "none"
      document.body.style.touchAction = "pan-y pinch-zoom";
      document.addEventListener("touchmove", handleTouchMove, {
        passive: false,
      });

      // Add viewport meta tag for mobile (only if not already present)
      let createdMetaTag = false;
      let metaTag = document.querySelector('meta[name="viewport"]');
      if (!metaTag) {
        metaTag = document.createElement("meta");
        metaTag.setAttribute("name", "viewport");
        metaTag.setAttribute(
          "content",
          "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover",
        );
        document.head.appendChild(metaTag);
        createdMetaTag = true;
      }

      return () => {
        if (document.body) {
          document.body.style.touchAction = "";
        }
        document.removeEventListener("touchmove", handleTouchMove);
        // Remove the meta tag when component unmounts (only if we created it)
        if (createdMetaTag && metaTag && metaTag.parentNode) {
          metaTag.parentNode.removeChild(metaTag);
        }
      };
    }
  }, [isMobile]);

  // Cleanup scroll timer on unmount
  useEffect(() => {
    return () => {
      if (scrollEndTimerRef.current) {
        clearTimeout(scrollEndTimerRef.current);
        scrollEndTimerRef.current = null;
      }
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.remove("scrolling");
      }
    };
  }, []);

  // Memoize activeChat to prevent unnecessary recalculations
  const activeChat = useMemo(() => {
    if (activeChatId === "new") {
      return {
        id: "new",
        title: "New Chat",
        dateGroup: getTodayGroup(),
        messages: [],
        threadId: null,
        createdAt: new Date().toISOString(),
      };
    }
    return chats.find((c) => c.threadId === activeChatId) || null;
  }, [activeChatId, chats]);

  // ── QA Preview: derive effective state overrides ─────────────────────────
  // The PipelinePreviewProvider is rendered below - usePipelinePreview() is
  // safe to call here only because this component is wrapped by that provider
  // at the JSX root. When preview is inactive, all "effective" values are
  // identical to the real values, so nothing changes in production.
  const _preview = usePipelinePreview();
  const effectiveGenerationStatus =
    _preview.mockGenerationStatus ?? generationStatus;
  const effectiveActiveChat = _preview.mockActiveChat ?? activeChat;
  const effectiveAssistantLoading =
    _preview.mockAssistantLoading !== null
      ? _preview.mockAssistantLoading
      : assistantLoading;

  // Synchronize browser tab document title with active chat title
  useEffect(() => {
    if (isChatStarted && effectiveActiveChat?.title) {
      document.title = `${effectiveActiveChat.title} | PineGen AI`;
    } else {
      document.title =
        "PineGen AI App | Generate TradingView Pine Script Strategies with AI";
    }
  }, [isChatStarted, effectiveActiveChat?.title]);

  // Voice recording toggle function
  const toggleVoiceRecording = async () => {
    if (!speechSupported || !recognitionRef.current) {
      setVoiceError("Speech recognition is not supported in this browser.");
      setTimeout(() => setVoiceError(""), 3000);
      return;
    }

    if (isRecording) {
      isManualStopRef.current = true;

      // Clear silence timer
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }

      try {
        recognitionRef.current.stop();
      } catch (error) {
        console.error("Error stopping recognition:", error);
        setIsRecording(false);
      }
    } else {
      setVoiceError(""); // Clear any previous errors

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        stream.getTracks().forEach((track) => track.stop());
        recognitionRef.current.start();
      } catch (error) {
        console.error("Error starting recognition:", error);
        setIsRecording(false);
        setVoiceError("Failed to start voice recording. Please try again.");
        setTimeout(() => setVoiceError(""), 3000);
      }
    }
  };

  // Old handleSubmit removed - now using useChatSubmission hook

  // Server status check function (copied from Hero)
  const checkServerStatus = async () => {
    try {
      const res = await fetch(`${apiUrl}/run/status`);
      const data = await res.json();
      return data.is_deepseek_running;
    } catch {
      // If error, assume busy
      return true;
    }
  };

  // Use streaming hook for sendMessageToAssistant + stop/reset
  const { sendMessageToAssistant, stopActiveStream } = useStreaming({
    setAssistantLoading,
    setGenerationError,
    setLastFailedInput,
    setLastFailedThreadId,
    setLimitError,
    setShowGenerationLimitModal,
    setCreditLimitMessage,
    setSendButtonState,
    setGenerationStatus,
    setIsPreparingStatusConfirmed,
    setCanShowStopButton,
    setGenerationStatusLog,
    setChats,
    setCodeResetKey,
    setIsServerBusy,
    setShowServerBusyAlert,
    lastImageUrlRef,
    currentImageGenerationThreadIdRef,
    stopButtonDelayTimerRef,
    promptStartTimeRef,
    streamReaderRef,
    activeStreamThreadIdRef,
    isStreamStoppedRef,
    exhaustedCompileRef,
    exhaustedSavedRef,
    userEmail,
    apiUrl,
    packageType,
    generationStatus,
    afterGeneration,
  });
  stopActiveStreamRef.current = stopActiveStream;

  // Use chat management hook
  const {
    handleNewChat,
    handleSelectChat,
    handleDeleteChat,
    handleRenameChat,
  } = useChatManagement({
    userEmail,
    apiUrl,
    currentThreadCount,
    threadLimit,
    threadLimitReached,
    packageType,
    setCurrentThreadCount,
    setThreadLimit,
    setPackageType,
    setThreadLimitReached,
    isMobile,
    setDeleteMessage,
    streamReaderRef,
    activeStreamThreadIdRef,
    isStreamStoppedRef,
    messagesEndRef,
    setShowUpgradeModal,
    setThreadLimitModalPlan,
    setShowGenerationLimitModal,
  });

  // Use chat submission hook
  const {
    handleSubmit,
    submitPrompt,
    saveQueryToThreadLogs,
    releaseSubmissionGate,
  } = useChatSubmission({
    userEmail,
    apiUrl,
    aiCodeGenLimitReached: effectiveAiCodeGenLimitReached,
    packageType,
    sendMessageToAssistant,
    setSendButtonState,
    setShowGenerationLimitModal,
    setShowUpgradeModal,
    setThreadLimitModalPlan,
    isRequestInProgress,
    lastFailedInput,
    inputTextareaRef,
    chatInputTextareaRef,
    activeStreamThreadIdRef,
    setGenerationStatus,
  });
  releaseSubmissionGateRef.current = releaseSubmissionGate;

  const handlePollOptionSelect = useCallback(
    async (
      selectedOption: string,
      originalUserMessage: string,
      threadId: string | null,
    ) => {
      // 1. Disable all poll buttons (mark last message as pollDisabled)
      setChats((prevChats) =>
        prevChats.map((chat) => {
          if (chat.threadId !== threadId) return chat;
          return {
            ...chat,
            messages: chat.messages.map((msg, idx, arr) =>
              idx === arr.length - 1 ? { ...msg, pollDisabled: true } : msg,
            ),
          };
        }),
      );

      // 2. Build combined prompt
      const newUserPrompt = selectedOption;

      // 3. Submit as new message on same thread
      if (submitPrompt) {
        await submitPrompt(newUserPrompt, false, true);
      } else {
        await handleSubmit(
          { preventDefault: () => { } } as React.FormEvent,
          newUserPrompt,
          false,
          true,
        );
      }
    },
    [setChats, submitPrompt, handleSubmit],
  );

  // Auto-submit prompt from landing page (via localStorage or URL)
  const hasAutoSubmittedRef = useRef(false);
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !isAuthenticated ||
      !authInitialized ||
      loadingThreads ||
      hasAutoSubmittedRef.current
    )
      return;

    // Check localStorage first (more reliable), fallback to URL params
    const storedPrompt = localStorage.getItem("pendingAppPrompt");
    const params = new URLSearchParams(window.location.search);
    const urlPrompt = params.get("prompt");

    const promptToSubmit = storedPrompt || urlPrompt;

    if (promptToSubmit && promptToSubmit.trim()) {
      hasAutoSubmittedRef.current = true;

      // Collapse sidebar so user has full view of chat and generated strategy code
      setSidebarCollapsed(true);
      if (isMobile) {
        setSidebarOpen(false);
      }

      // Auto-populate the input area just to be safe
      setInput(promptToSubmit);

      // Clean up localStorage immediately
      if (storedPrompt) {
        localStorage.removeItem("pendingAppPrompt");
      }

      // Clean up URL
      if (urlPrompt) {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("prompt");
        window.history.replaceState({}, "", newUrl.toString());
      }

      // Trigger submission using the proper handler
      setTimeout(() => {
        submitPrompt(promptToSubmit);
        setIsAutoSubmitting(false);
      }, 50);
    } else {
      // If there was no prompt to submit, just ensure the loader goes away
      setIsAutoSubmitting(false);
    }
  }, [
    submitPrompt,
    isAuthenticated,
    authInitialized,
    loadingThreads,
    setInput,
  ]);

  // Fallback timer: In case loadingThreads is delayed, ensure auto-submit doesn't get stuck.
  // Only fires if threads have already finished loading to avoid creating duplicate threads
  // for single-thread plan users (Hobby/Free) while the chat list is still being fetched.
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !isAutoSubmitting ||
      !isAuthenticated ||
      !authInitialized
    )
      return;

    const timeout = setTimeout(() => {
      if (hasAutoSubmittedRef.current) return;
      // Do not force-submit while threads are still loading – the primary
      // auto-submit effect will handle it once loadingThreads becomes false.
      if (loadingThreads) return;

      const storedPrompt = localStorage.getItem("pendingAppPrompt");
      const params = new URLSearchParams(window.location.search);
      const urlPrompt = params.get("prompt");
      const promptToSubmit = storedPrompt || urlPrompt;

      if (promptToSubmit && promptToSubmit.trim()) {
        hasAutoSubmittedRef.current = true;
        setSidebarCollapsed(true);
        if (isMobile) {
          setSidebarOpen(false);
        }
        if (storedPrompt) localStorage.removeItem("pendingAppPrompt");
        if (urlPrompt) {
          const newUrl = new URL(window.location.href);
          newUrl.searchParams.delete("prompt");
          window.history.replaceState({}, "", newUrl.toString());
        }
        submitPrompt(promptToSubmit);
        setIsAutoSubmitting(false);
      }
    }, 2000);

    return () => clearTimeout(timeout);
  }, [isAutoSubmitting, isAuthenticated, authInitialized, loadingThreads, submitPrompt]);

  // Old handler functions removed - now using hooks above

  // Add logout handler
  const handleLogout = async () => {
    try {
      // Clear the authentication state immediately
      setIsAuthenticated(false);
      setIsRedirectToOnboarding(false);
      setAuthChecked(false);
      setUserEmail("");
      setProfileName("");

      // Clear chatUserId from localStorage
      localStorage.removeItem("chatUserId");
      localStorage.clear(); // Clear all localStorage

      // Clear session storage
      sessionStorage.clear();

      // Call the logout API to clear server-side session and cookies
      const logoutResponse = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include", // Ensure cookies are sent
      });

      // Clear cookies manually for all possible domain/path combinations
      const domains = ["localhost", ".localhost", "pinegen.ai", ".pinegen.ai"];
      const paths = ["/", "/app"];

      domains.forEach((domain) => {
        paths.forEach((path) => {
          // Try with domain
          if (domain !== "localhost") {
            document.cookie = `auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}; domain=${domain}`;
          }
          // Try without domain (for current host)
          document.cookie = `auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path}`;
        });
      });

      // Force a hard redirect to login page to clear any cached state
      window.location.href = ROUTES.LOGIN;
    } catch (err) {
      console.error("Logout error:", err);
      // Clear state even if there's an error
      setIsAuthenticated(false);
      setIsRedirectToOnboarding(false);
      setAuthChecked(false);
      setUserEmail("");
      setProfileName("");
      localStorage.clear();
      sessionStorage.clear();

      // Clear cookies manually
      document.cookie =
        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
      document.cookie =
        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=localhost";
      document.cookie =
        "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.pinegen.ai";

      // Force redirect
      window.location.href = ROUTES.LOGIN;
    }
  };

  // Add document-level mouse up listener to debug
  useEffect(() => {
    const handleDocumentMouseUp = (e) => { };

    document.addEventListener("mouseup", handleDocumentMouseUp);

    return () => {
      document.removeEventListener("mouseup", handleDocumentMouseUp);
    };
  }, []);

  // V3 Workspace UI States
  const [selectedVersionIndex, setSelectedVersionIndex] = useState<number | null>(null);
  const [showCodeView, setShowCodeView] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<"backtest" | "optimize" | "code">("backtest");
  const [mobileOptimizerOpen, setMobileOptimizerOpen] = useState(false);
  const [optimizationRunsCount, setOptimizationRunsCount] = useState<number>(0);
  const [realisticCosts, setRealisticCosts] = useState(false);
  const [showCopyGuide, setShowCopyGuide] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [workspaceCodeCopied, setWorkspaceCodeCopied] = useState(false);
  const [chatPanelCollapsed, setChatPanelCollapsed] = useState(false);

  // Chat Sidebar Resizable Width State & Handlers
  const DEFAULT_CHAT_WIDTH = 348;
  const MIN_CHAT_WIDTH = 260;
  const [chatWidth, setChatWidth] = useState<number>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("pinegen_chat_width");
        if (saved) {
          const parsed = Number(saved);
          if (!isNaN(parsed) && parsed >= MIN_CHAT_WIDTH && parsed <= 900) {
            return parsed;
          }
        }
      } catch {}
    }
    return DEFAULT_CHAT_WIDTH;
  });
  const [isDraggingChat, setIsDraggingChat] = useState(false);
  const isDraggingChatRef = useRef(false);
  const startDragXRef = useRef(0);
  const startWidthRef = useRef(DEFAULT_CHAT_WIDTH);

  const handleChatResizeStart = useCallback(
    (clientX: number) => {
      isDraggingChatRef.current = true;
      setIsDraggingChat(true);
      startDragXRef.current = clientX;
      startWidthRef.current = chatWidth;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    },
    [chatWidth],
  );

  const handleResetChatWidth = useCallback(() => {
    setChatWidth(DEFAULT_CHAT_WIDTH);
    try {
      localStorage.setItem("pinegen_chat_width", String(DEFAULT_CHAT_WIDTH));
    } catch {}
  }, [DEFAULT_CHAT_WIDTH]);

  useEffect(() => {
    if (!isDraggingChat) return;

    const handlePointerMove = (e: PointerEvent | MouseEvent) => {
      if (!isDraggingChatRef.current) return;
      const delta = e.clientX - startDragXRef.current;
      const maxWidth = Math.min(
        760,
        Math.max(MIN_CHAT_WIDTH + 100, window.innerWidth - 360),
      );
      const newWidth = Math.min(
        maxWidth,
        Math.max(MIN_CHAT_WIDTH, startWidthRef.current + delta),
      );
      setChatWidth(newWidth);
    };

    const handlePointerUp = () => {
      if (isDraggingChatRef.current) {
        isDraggingChatRef.current = false;
        setIsDraggingChat(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isDraggingChat, MIN_CHAT_WIDTH]);

  // Persist width when finished dragging
  useEffect(() => {
    if (!isDraggingChat && typeof window !== "undefined") {
      try {
        localStorage.setItem("pinegen_chat_width", String(chatWidth));
      } catch {}
    }
  }, [chatWidth, isDraggingChat]);

  // Clamp chatWidth on window resize
  useEffect(() => {
    const handleWindowResize = () => {
      const maxWidth = Math.min(
        760,
        Math.max(MIN_CHAT_WIDTH + 100, window.innerWidth - 360),
      );
      setChatWidth((prev) => {
        if (prev > maxWidth) return maxWidth;
        if (prev < MIN_CHAT_WIDTH) return MIN_CHAT_WIDTH;
        return prev;
      });
    };
    window.addEventListener("resize", handleWindowResize);
    return () => window.removeEventListener("resize", handleWindowResize);
  }, [MIN_CHAT_WIDTH]);
  const workspaceTopProfileBtnRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(target)
      ) {
        setMoreMenuOpen(false);
      }
    };
    if (moreMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [moreMenuOpen]);

  // Reset selected version, code view, and menus when switching threads
  useEffect(() => {
    setSelectedVersionIndex(null);
    setShowCodeView(false);
    setWorkspaceTab("backtest");
    setMobileOptimizerOpen(false);
    setMoreMenuOpen(false);
    setChatPanelCollapsed(false);
  }, [activeChatId]);

  useEffect(() => {
    if (isMobile && chatPanelCollapsed) {
      setChatPanelCollapsed(false);
    }
  }, [isMobile, chatPanelCollapsed]);

  // Collapse sidebar by default for free/hobby users once chat is active so workspace has full room
  useEffect(() => {
    const isFreeTier =
      packageType === "free" || packageType === "hobby" || !packageType;
    if (isFreeTier && isChatStarted && !isMobile) {
      setSidebarCollapsed(true);
    }
  }, [packageType, isChatStarted, isMobile, setSidebarCollapsed]);

  // Auto-collapse left history sidebar when entering the Optimize tab so the full-width workspace matches design
  useEffect(() => {
    if (workspaceTab === "optimize" && !isMobile) {
      setSidebarCollapsed(true);
    }
  }, [workspaceTab, isMobile, setSidebarCollapsed]);

  // Sidebar is open by default (sidebarCollapsed: false). User can toggle it via header button or ⌘B.
  const effectiveSidebarCollapsed = sidebarCollapsed || isAutoSubmitting;
  const isSidebarClosed = isMobile ? !sidebarOpen : effectiveSidebarCollapsed;
  const handleOpenSidebar = useCallback(() => {
    if (isMobile) {
      updateSidebarOpen(true, "hamburger");
    } else {
      setSidebarCollapsed(false);
    }
  }, [isMobile, updateSidebarOpen, setSidebarCollapsed]);

  // Compute all generated strategy versions in the active chat for the top header version selector
  const strategyVersions = useMemo(() => {
    const msgs = effectiveActiveChat?.messages || [];
    const list: Array<{
      msgIndex: number;
      versionNum: number;
      label: string;
      changeNote?: string;
      pnl?: string;
    }> = [];
    let v = 0;
    msgs.forEach((m, idx) => {
      if (m.code && String(m.code).trim().length > 0) {
        v += 1;
        const shortName = generateStrategyShortName(m.query, m.code);
        const cleanLabel = getDisplayUserPrompt(shortName) || `Version ${v}`;

        let changeNote = v === 1 ? "Initial" : "Update";
        const q = (m.query || "").toLowerCase();
        if (q.includes("cost") || q.includes("commission") || q.includes("slippage")) {
          changeNote = "Added costs";
        } else if (q.includes("stop") || q.includes("sl")) {
          changeNote = "Stop loss";
        } else if (q.includes("take") || q.includes("tp")) {
          changeNote = "Take profit";
        } else if (q.includes("filter") || q.includes("trend")) {
          changeNote = "Filter";
        } else if (q.includes("simplify") || q.includes("fix")) {
          changeNote = "Fix";
        }

        let pnl: string | undefined = undefined;
        if (m.overview?.total_pnl) {
          const match = m.overview.total_pnl.match(/\(([+-]?[0-9.]+%)\)/);
          if (match) {
            pnl = match[1];
          }
        }

        list.push({ msgIndex: idx, versionNum: v, label: cleanLabel, changeNote, pnl });
      }
    });
    return list;
  }, [effectiveActiveChat?.messages]);

  const activeVersionEntry = useMemo(() => {
    if (strategyVersions.length === 0) return null;
    if (selectedVersionIndex !== null) {
      const found = strategyVersions.find((v) => v.msgIndex === selectedVersionIndex);
      if (found) return found;
    }
    return strategyVersions[strategyVersions.length - 1];
  }, [strategyVersions, selectedVersionIndex]);

  const selectedWorkspaceMessage = useMemo(() => {
    const msgs = effectiveActiveChat?.messages || [];
    const latestMsg = msgs[msgs.length - 1];
    const isExplain =
      effectiveGenerationStatus.phase === "explaining" ||
      (effectiveGenerationStatus.intent || "").toUpperCase() === "EXPLAIN" ||
      (latestMsg?.type || "").toLowerCase() === "explain" ||
      isExplanationRequest(
        latestMsg?.query,
        latestMsg?.type,
        effectiveGenerationStatus.intent,
        effectiveGenerationStatus.phase,
      );

    // If an explanation is being generated or was generated, do NOT replace the workspace
    // with the codeless message. Keep displaying the selected or latest generated strategy code instead.
    if (isExplain) {
      if (
        selectedVersionIndex !== null &&
        msgs[selectedVersionIndex] &&
        msgs[selectedVersionIndex]?.code &&
        String(msgs[selectedVersionIndex].code).trim().length > 0
      ) {
        return msgs[selectedVersionIndex];
      }
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i]?.code && String(msgs[i].code).trim().length > 0) {
          return msgs[i];
        }
      }
      return latestMsg || null;
    }

    // While generating a new strategy, always follow the latest message so live streaming code is visible
    if (
      effectiveAssistantLoading ||
      sendButtonState === "generating" ||
      sendButtonState === "compiling" ||
      (effectiveGenerationStatus.stage !== "idle" &&
        effectiveGenerationStatus.stage !== "error" &&
        effectiveGenerationStatus.phase !== "success")
    ) {
      return latestMsg || null;
    }

    if (
      selectedVersionIndex !== null &&
      msgs[selectedVersionIndex] &&
      msgs[selectedVersionIndex]?.code &&
      String(msgs[selectedVersionIndex].code).trim().length > 0
    ) {
      return msgs[selectedVersionIndex];
    }

    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i]?.code && String(msgs[i].code).trim().length > 0) {
        return msgs[i];
      }
    }
    return latestMsg || null;
  }, [
    effectiveActiveChat?.messages,
    selectedVersionIndex,
    effectiveAssistantLoading,
    sendButtonState,
    effectiveGenerationStatus.stage,
    effectiveGenerationStatus.phase,
    effectiveGenerationStatus.intent,
  ]);

  const headerStrategyTitle = useMemo(() => {
    if (!effectiveActiveChat) return "New strategy";
    return generateStrategyShortName(
      effectiveActiveChat.title && effectiveActiveChat.title !== "New Chat"
        ? effectiveActiveChat.title
        : selectedWorkspaceMessage?.query,
      selectedWorkspaceMessage?.code,
    );
  }, [effectiveActiveChat, selectedWorkspaceMessage]);

  // Update optimization runs count for current message
  useEffect(() => {
    if (!selectedWorkspaceMessage?.message_id) {
      setOptimizationRunsCount(0);
      return;
    }
    let mounted = true;
    fetchPastOptimizationRuns(selectedWorkspaceMessage.message_id).then((res) => {
      if (mounted) {
        if (res.success && Array.isArray(res.data)) {
          setOptimizationRunsCount(res.data.length);
        } else {
          setOptimizationRunsCount(0);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, [selectedWorkspaceMessage?.message_id]);

  // V3 Redesign: Strategy search, grouping, and active status states
  const [strategySearchTerm, setStrategySearchTerm] = useState("");
  const strategySearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ⌘K: Quick search strategies
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setSidebarCollapsed(false);
        setTimeout(() => strategySearchInputRef.current?.focus(), 60);
        return;
      }

      // ⌘B: Toggle strategies drawer
      if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        setSidebarCollapsed(!sidebarCollapsed);
        return;
      }

      // ⌘J: Toggle chat panel collapse / expand
      if ((e.ctrlKey || e.metaKey) && (e.key === "j" || e.key === "J")) {
        e.preventDefault();
        if (!isMobile) {
          setChatPanelCollapsed((prev) => !prev);
        }
        return;
      }

      // Escape: Close drawer if open
      if (e.key === "Escape") {
        if (!sidebarCollapsed) {
          setSidebarCollapsed(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarCollapsed, setSidebarCollapsed, setChatPanelCollapsed, isMobile]);

  const filteredStrategies = useMemo(() => {
    if (!strategySearchTerm.trim()) return chats;
    const term = strategySearchTerm.toLowerCase();
    return chats.filter((c) => (c.title || "").toLowerCase().includes(term));
  }, [chats, strategySearchTerm]);

  const groupedStrategies = useMemo(() => {
    const groups: {
      TODAY: typeof chats;
      YESTERDAY: typeof chats;
      "LAST 7 DAYS": typeof chats;
      OLDER: typeof chats;
    } = {
      TODAY: [],
      YESTERDAY: [],
      "LAST 7 DAYS": [],
      OLDER: [],
    };

    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();
    const yesterdayStart = todayStart - 86400000;
    const sevenDaysAgo = todayStart - 7 * 86400000;

    filteredStrategies.forEach((chat) => {
      const rawDate = chat.lastMessageAt || chat.createdAt;
      const d = rawDate ? new Date(rawDate).getTime() : 0;
      if (!d || d >= todayStart) {
        groups.TODAY.push(chat);
      } else if (d >= yesterdayStart) {
        groups.YESTERDAY.push(chat);
      } else if (d >= sevenDaysAgo) {
        groups["LAST 7 DAYS"].push(chat);
      } else {
        groups.OLDER.push(chat);
      }
    });

    return groups;
  }, [filteredStrategies]);

  const getStrategySubtitle = useCallback(
    (chat: (typeof chats)[0]): StrategySubtitleInfo => {
      const msgs = chat.messages || [];
      let versionCount = 0;
      let latestMsgWithCode: (typeof msgs)[0] | null = null;
      let firstUserPrompt = "";

      for (const m of msgs) {
        if (!firstUserPrompt && m?.query) {
          firstUserPrompt = m.query;
        }
        if (m?.code && String(m.code).trim().length > 0) {
          versionCount++;
          latestMsgWithCode = m;
        }
      }

      const vNum = versionCount > 0 ? versionCount : 1;
      const version = `v${vNum}`;

      const rawDate = chat.lastMessageAt || chat.createdAt;
      const timeStr = formatRelativeTime(
        rawDate,
        chat.id || chat.threadId || "",
      );

      const isIndicator = Boolean(
        (latestMsgWithCode?.code &&
          /\bindicator\s*\(/.test(latestMsgWithCode.code)) ||
          (chat.title &&
            /\bindicator\b/i.test(chat.title) &&
            !/\bstrategy\b/i.test(chat.title)) ||
          (firstUserPrompt &&
            /\bindicator\b/i.test(firstUserPrompt) &&
            !/\bstrategy\b/i.test(firstUserPrompt)),
      );

      let detail = "Indicator";
      let pnl: string | null = null;
      let isPositive = true;

      if (!isIndicator) {
        const marketInfo = detectMarketInfo(
          firstUserPrompt || chat.title || "",
          chat.title || "",
          latestMsgWithCode?.code || "",
        );
        if (marketInfo.symbol === "AAPL" && marketInfo.timeframe === "1D") {
          detail = getFallbackMarketDetail(chat.title || chat.id || "");
        } else {
          detail = `${marketInfo.symbol} ${marketInfo.timeframe}`;
        }

        const pnlInfo = extractPnlPercentage(
          latestMsgWithCode?.overview?.total_pnl,
        );
        if (pnlInfo.pnl) {
          pnl = pnlInfo.pnl;
          isPositive = pnlInfo.isPositive;
        } else {
          pnl = null;
        }
      }

      const prefix = `${version} · ${detail}`;

      return {
        prefix,
        version,
        detail,
        pnl,
        isPositive,
        timeStr,
      };
    },
    [],
  );

  const isCompileError = useMemo(() => {
    if (!selectedWorkspaceMessage) return false;
    return isCompilationError(selectedWorkspaceMessage);
  }, [selectedWorkspaceMessage]);

  const isZeroTrades = useMemo(() => {
    if (!selectedWorkspaceMessage) return false;
    const trades = selectedWorkspaceMessage.overview?.total_trades;
    return trades === "0" || trades === "0 trades";
  }, [selectedWorkspaceMessage]);

  const hasBacktest = useMemo(() => {
    if (!selectedWorkspaceMessage) return false;
    if (isCompileError) return false;
    const code = selectedWorkspaceMessage.code || "";
    // Indicators and studies do not execute trades or produce backtest metrics
    if (/\bindicator\s*\(/.test(code) || /\bstudy\s*\(/.test(code)) {
      return false;
    }
    // Check if backtest overview or raw backtest payload is present
    if (selectedWorkspaceMessage.overview) {
      return true;
    }
    if ((selectedWorkspaceMessage as any).backtest) {
      return true;
    }
    return false;
  }, [selectedWorkspaceMessage, isCompileError]);

  const effectiveShowCodeView = useMemo(() => {
    if (!hasBacktest) return true;
    return showCodeView;
  }, [hasBacktest, showCodeView]);

  const isViewingOlder = useMemo(() => {
    if (
      effectiveAssistantLoading ||
      sendButtonState === "generating" ||
      sendButtonState === "compiling" ||
      (effectiveGenerationStatus.stage !== "idle" &&
        effectiveGenerationStatus.stage !== "error" &&
        effectiveGenerationStatus.phase !== "success")
    ) {
      return false;
    }
    if (strategyVersions.length <= 1) return false;
    if (selectedVersionIndex === null) return false;
    const latestIndex = strategyVersions[strategyVersions.length - 1]?.msgIndex;
    return selectedVersionIndex !== latestIndex;
  }, [
    strategyVersions,
    selectedVersionIndex,
    effectiveAssistantLoading,
    sendButtonState,
    effectiveGenerationStatus.stage,
    effectiveGenerationStatus.phase,
  ]);

  const handleRestoreVersion = useCallback(() => {
    if (activeVersionEntry) {
      submitPrompt(`Restore version v${activeVersionEntry.versionNum}`);
      setSelectedVersionIndex(null);
    }
  }, [activeVersionEntry, submitPrompt]);

  const handleBackToLatest = useCallback(() => {
    setSelectedVersionIndex(null);
  }, []);

  const handleLoosenRules = useCallback(() => {
    submitPrompt("Loosen the entry rules so that the strategy can execute trades during the backtest period.");
  }, [submitPrompt]);

  const handleExplainRules = useCallback(() => {
    submitPrompt("Explain the strategy rules and why it didn't trigger any trades.");
  }, [submitPrompt]);

  const handleExplainCodeLine = useCallback(
    (codeLine: string) => {
      setChatPanelCollapsed(false);
      const cleanLine = codeLine.trim();
      if (!cleanLine) return;
      const prompt = cleanLine.includes("\n")
        ? `Explain this code:\n${cleanLine}`
        : `Explain this code: ${cleanLine}`;
      submitPrompt(prompt);
    },
    [submitPrompt],
  );

  const handleSimplifyPrompt = useCallback(() => {
    submitPrompt("Please simplify the strategy logic to fix the compilation error.");
  }, [submitPrompt]);

  const handleRetryLast = useCallback(() => {
    if (lastFailedInput) {
      submitPrompt(lastFailedInput);
    } else {
      submitPrompt("Please retry generating this strategy.");
    }
  }, [lastFailedInput, submitPrompt]);

  const handleRerunWithCosts = useCallback(
    (commission?: string, slippage?: string) => {
      setChatPanelCollapsed(false);
      setShowCodeView(false);
      const comm = commission || "0.1%";
      const slip = slippage || "1 tick";
      const prompt = `Re-run this strategy with realistic trading costs: ${comm} commission and ${slip} slippage.`;
      submitPrompt(prompt);
    },
    [submitPrompt, setShowCodeView],
  );

  const handleRerunWithoutCosts = useCallback(() => {
    setChatPanelCollapsed(false);
    setShowCodeView(false);
    submitPrompt(
      "Re-run this strategy without trading costs (set commission and slippage to 0).",
    );
  }, [submitPrompt, setShowCodeView]);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target) &&
        workspaceTopProfileBtnRef.current &&
        !workspaceTopProfileBtnRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleGlobalClick);
    return () => document.removeEventListener("mousedown", handleGlobalClick);
  }, [setProfileMenuOpen]);

  const isExplainCurrent = useMemo(() => {
    const latestMsg =
      effectiveActiveChat?.messages?.[effectiveActiveChat.messages.length - 1];
    return (
      effectiveGenerationStatus.phase === "explaining" ||
      (effectiveGenerationStatus.intent || "").toUpperCase() === "EXPLAIN" ||
      (latestMsg?.type || "").toLowerCase() === "explain" ||
      isExplanationRequest(
        latestMsg?.query,
        latestMsg?.type,
        effectiveGenerationStatus.intent,
        effectiveGenerationStatus.phase,
      )
    );
  }, [
    effectiveGenerationStatus.phase,
    effectiveGenerationStatus.intent,
    effectiveActiveChat?.messages,
  ]);

  const isGeneratingStrategy =
    !isExplainCurrent &&
    (effectiveAssistantLoading ||
      sendButtonState === "generating" ||
      sendButtonState === "compiling" ||
      (effectiveGenerationStatus.stage !== "idle" &&
        effectiveGenerationStatus.stage !== "error" &&
        effectiveGenerationStatus.phase !== "success"));

  // Switch out of Optimize / older version view when a new strategy generation begins so live code preview is visible
  useEffect(() => {
    if (isGeneratingStrategy) {
      setSelectedVersionIndex(null);
      setShowCodeView(false);
      setWorkspaceTab("backtest");
      setMobileOptimizerOpen(false);
    }
  }, [isGeneratingStrategy]);

  const isExplainingActive = isExplainCurrent && effectiveAssistantLoading;

  const generationPercent = useMemo(() => {
    if (
      typeof effectiveGenerationStatus.progress === "number" &&
      effectiveGenerationStatus.progress > 0
    ) {
      return Math.round(effectiveGenerationStatus.progress);
    }
    const st = effectiveGenerationStatus.stage;
    if (st === "preparing") return 18;
    if (st === "extracting_keywords") return 32;
    if (st === "generating") return 48;
    if (st === "sending_script") return 68;
    if (st === "compiling" || st === "retrying" || st === "regenerating") return 82;
    if (st === "analyzing_output") return 94;
    return 15;
  }, [effectiveGenerationStatus.stage, effectiveGenerationStatus.progress]);

  const generationStageLabel = useMemo(() => {
    const st = effectiveGenerationStatus.stage;
    if (st === "validating_requirements" || st === "generating_checklist") {
      return "Checking requirements";
    }
    if (st === "extracting_keywords" || st === "extracting_requirements") {
      return "Extracting requirements";
    }
    if (st === "generating") {
      return "Writing Pine Script";
    }
    if (st === "compiling" || st === "retrying" || st === "regenerating") {
      return "Compiling with TradingView";
    }
    if (st === "analyzing_output") {
      return "Running backtest";
    }
    return generationPercent < 50 ? "Checking requirements" : "Building";
  }, [effectiveGenerationStatus.stage, generationPercent]);

  const workspaceUserInitials = useMemo(() => {
    if (profileName && profileName.trim()) {
      const parts = profileName.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return profileName.trim().substring(0, 2).toUpperCase();
    }
    const prefix = (userEmail || "BU").split("@")[0];
    return prefix.substring(0, 2).toUpperCase() || "BU";
  }, [profileName, userEmail]);

  const handleCopyActiveStrategyCode = useCallback(
    (codeOverride?: string) => {
      const rawCode = codeOverride || selectedWorkspaceMessage?.code || "";
      const cleaned = stripCompiledStatusBanner(rawCode).trim();
      if (cleaned && typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(cleaned).catch(() => { });
      }
      setWorkspaceCodeCopied(true);
      setShowCopyGuide(true);
      setTimeout(() => setWorkspaceCodeCopied(false), 2500);
    },
    [selectedWorkspaceMessage?.code],
  );

  // Prompt Builder Modal Handlers
  const handleFirstVisitYes = () => {
    setShowFirstVisitModal(false);
    setShowPromptBuilder(true);
    localStorage.setItem("hasSeenPromptBuilder", "true");
  };

  const handleFirstVisitNo = async () => {
    setShowFirstVisitModal(false);
    localStorage.setItem("hasSeenPromptBuilder", "true");
  };

  const handlePromptBuilderClose = async () => {
    setShowPromptBuilder(false);
  };

  const handlePromptBuilderGenerate = async (
    prompt: string,
    shouldAutoSubmit?: boolean,
  ) => {
    setShowPromptBuilder(false);

    if (shouldAutoSubmit !== false && submitPrompt) {
      setInput(prompt);
      await submitPrompt(prompt);
      return;
    }

    // Put it in the chat box instead (don't auto-submit)
    setInput(prompt);
    checkInputRows(prompt);

    // Force textarea to resize after content is set
    setTimeout(() => {
      const textareaToResize =
        inputTextareaRef.current ||
        multiRowInputTextareaRef.current ||
        chatInputTextareaRef.current ||
        chatMultiRowTextareaRef.current;
      if (textareaToResize) {
        textareaToResize.style.height = "auto";
        textareaToResize.style.height =
          Math.min(textareaToResize.scrollHeight, 240) + "px";
        textareaToResize.focus();
      }
    }, 100);
  };

  const authRedirectViewportStyle = {
    height: "100dvh",
    maxHeight: "100dvh",
    minHeight: "100dvh",
  } as const;

  // Onboarding redirect: show before authChecked gate so we don't flash login copy
  if (isRedirectToOnboarding) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-4 bg-[#1F1F1F] overflow-hidden min-h-[100dvh] text-white"
        style={authRedirectViewportStyle}
      >
        <LoadingAnimation size="large" color="#ffffff" />
        <p className="text-sm text-gray-400">Redirecting to onboarding…</p>
      </div>
    );
  }

  // Return loading state while checking auth (use 100dvh so mobile address bar doesn't cause overflow)
  if (!authChecked) {
    return (
      <div
        className="flex items-center justify-center bg-[#1F1F1F] overflow-hidden min-h-[100dvh]"
        style={authRedirectViewportStyle}
      >
        <LoadingAnimation size="large" color="#ffffff" />
      </div>
    );
  }

  // If not authenticated after check, useAuth redirects to login; show loading until navigation completes
  if (!authInitialized) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-4 bg-[#1F1F1F] overflow-hidden min-h-[100dvh] text-white"
        style={{
          height: "100dvh",
          maxHeight: "100dvh",
          minHeight: "100dvh",
        }}
      >
        <LoadingAnimation size="large" color="#ffffff" />
        <p className="text-sm text-gray-400">Loading your workspace…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-4 bg-[#1F1F1F] overflow-hidden min-h-[100dvh] text-white"
        style={authRedirectViewportStyle}
      >
        <LoadingAnimation size="large" color="#ffffff" />
        <p className="text-sm text-gray-400">Redirecting to login…</p>
      </div>
    );
  }

  // Use dynamic viewport height on mobile so address bar doesn't cause double scroll or wrong height
  const viewportHeight = isMobile ? "100dvh" : "100vh";
  const desktopSidebarWidthPx = sidebarCollapsed ? -280 : -200; // w-20 or w-64
  const floatingStatusLeft = isMobile
    ? "4%"
    : `calc(50% + ${desktopSidebarWidthPx / 2}px)`;

  return (
    <>
      {deleteMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-xl font-semibold text-base bg-green-600 text-white notification-fade-in">
          {deleteMessage}
        </div>
      )}

      {/* Pricing Modal */}
      <AppPricingModal
        showModal={showPricingModal}
        setShowModal={(show) => {
          setShowPricingModal(show);
          if (!show) {
            setShowExtraCreditsInPricing(false);
          }
        }}
        userEmail={userEmail}
        isLoggedIn={isAuthenticated}
        apiUrl={apiUrl}
        onPlanSelected={(plan, billingType, email) => {
          // Collapse sidebar on mobile when plan is selected
          if (isMobile && sidebarOpen) {
            setSidebarOpen(false);
          }

          // Close pricing modal immediately (no intermediate custom checkout UI)
          setShowPricingModal(false);

          (async () => {
            try {
              const intentYearly = billingType === "yearly";
              const sub = await fetchUserBillingPackage(apiUrl, email);
              const raw = (packageType || "hobby").toLowerCase();
              const userPkg: PlanKey =
                sub?.package ??
                (raw === "pro" || raw === "business" || raw === "enterprise"
                  ? raw
                  : "hobby");
              const userBill = sub?.billingType ?? "monthly";

              if (
                shouldRedirectToAppWithoutCheckout({
                  userPackage: userPkg,
                  userBilling: userBill,
                  intentPlan: plan,
                  intentYearly,
                })
              ) {
                window.location.href = ROUTES.APP;
                return;
              }

              if (
                tryStartPaddleCheckout({
                  plan,
                  intentYearly,
                  email,
                })
              ) {
                return;
              }

              const response = await fetch("/api/auth/checkout-session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  type: "subscription",
                  productName: `${plan === "business"
                    ? "Business"
                    : plan === "enterprise"
                      ? "Enterprise"
                      : "Pro"
                    } Plan (${billingType === "yearly" ? "Annual" : "Monthly"})`,
                  productPrice: 0,
                  productDiscount: 0,
                  origin: window.location.origin,
                  email,
                  plan,
                  billing: billingType,
                  autoRenewal: true,
                }),
              });

              const data = await response.json();
              if (!response.ok || !data?.url) {
                throw new Error(
                  data?.error || "Failed to start Stripe checkout.",
                );
              }

              window.location.assign(data.url);
            } catch {
              const qp = new URLSearchParams({
                type: "subscription",
                plan,
                billing: billingType,
                email,
                from: "/app",
              });
              window.location.assign(`/payment-failed?${qp.toString()}`);
            }
          })();
        }}
      />

      {/* Checkout Modal removed: we only redirect to hosted checkout */}

      <div
        className={`layout-stable flex flex-col bg-[#0e1013] w-full overflow-hidden ${isMobile ? "h-screen" : "h-screen"
          }`}
        style={{
          height: isMobile ? "100dvh" : "100vh",
          maxHeight: isMobile ? "100dvh" : "100vh",
          minHeight: isMobile ? "100dvh" : "100vh",
          touchAction: isMobile ? "pan-y" : "auto",
        }}
      >
        {/* Workspace Body Row: Drawer + Main Area */}
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* 48px Desktop Activity Rail */}
          {/* <div className="hidden md:flex w-[48px] flex-col items-center py-2.5 gap-2 bg-[#111419] border-r border-[#1f242d] flex-shrink-0 z-30">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`w-7 h-7 rounded-[7px] border flex items-center justify-center transition-colors ${!sidebarCollapsed
                ? "bg-[#1f283a] border-[#384c73] text-[#7ab0ff]"
                : "bg-[#151921] hover:bg-[#222731] border-[#232832] text-[#9ca3af] hover:text-white"
                }`}
              title="Toggle strategies (⌘B)"
              aria-label="Toggle strategies"
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (proLocked) {
                  setThreadLimitModalPlan(
                    normalizedPackageType as
                    | "pro"
                    | "business"
                    | "enterprise"
                    | "hobby"
                    | "free",
                  );
                  setShowUpgradeModal(true);
                  return;
                }
                handleNewChat();
              }}
              className="w-7 h-7 rounded-[7px] border border-[#232832] bg-[#151921] hover:bg-[#222731] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              title="New strategy"
              aria-label="New strategy"
            >
              <FiPlus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (sidebarCollapsed) {
                  setSidebarCollapsed(false);
                }
                setTimeout(() => {
                  strategySearchInputRef.current?.focus();
                }, 60);
              }}
              className="w-7 h-7 rounded-[7px] border border-[#232832] bg-[#151921] hover:bg-[#222731] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              title="Search strategies (⌘K)"
              aria-label="Search strategies"
            >
              <FiSearch className="w-3.5 h-3.5" />
            </button>
          </div> */}

          {/* Desktop Strategy Sidebar (Docked) */}
          <div
            className={`hidden md:flex flex-shrink-0 h-full z-30 transition-[width] duration-300 ease-in-out overflow-hidden ${
              effectiveSidebarCollapsed ? "w-0" : "w-[280px]"
            }`}
            aria-hidden={effectiveSidebarCollapsed}
          >
            <div
              className={`w-[280px] h-full flex-shrink-0 transition-transform duration-300 ease-in-out ${
                effectiveSidebarCollapsed ? "-translate-x-full pointer-events-none" : "translate-x-0"
              }`}
            >
              <StrategyDrawer
                isOpen={!effectiveSidebarCollapsed}
                onClose={() => setSidebarCollapsed(true)}
                chats={chats}
                activeChatId={activeChatId}
                handleSelectChat={(id) => {
                  handleSelectChat(id);
                  setSidebarCollapsed(true);
                }}
                handleNewChat={() => {
                  handleNewChat();
                  setSidebarCollapsed(true);
                }}
                searchTerm={strategySearchTerm}
                setSearchTerm={setStrategySearchTerm}
                searchInputRef={strategySearchInputRef}
                renamingId={renamingId}
                renameValue={renameValue}
                setRenameValue={setRenameValue}
                setRenamingId={setRenamingId}
                handleRenameChat={handleRenameChat}
                setDeleteTargetId={setDeleteTargetId}
                setShowDeleteModal={setShowDeleteModal}
                getStrategySubtitle={getStrategySubtitle}
                userEmail={userEmail}
                profileName={profileName}
                packageType={packageType}
                billingType={billingType}
                remainingCredits={remainingCredits}
                totalAvailableCredits={totalAvailableCredits}
                currentThreadCount={currentThreadCount}
                threadLimit={threadLimit}
                loadingThreads={loadingThreads}
                onOpenPricing={() => setShowPricingModal(true)}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenPromptBuilder={() => setShowPromptBuilder(true)}
                onOpenSupport={handleSupportChatClick}
                onLogout={handleLogout}
                setThreadLimitModalPlan={setThreadLimitModalPlan}
              />
            </div>
          </div>

          {/* Mobile Drawer Overlay */}
          <AnimatePresence>
            {isMobile && sidebarOpen && (
              <motion.div
                key="mobile-drawer-wrapper"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 z-[100] flex"
              >
                <div
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm"
                  onClick={() => setSidebarOpen(false)}
                />
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "tween", duration: 0.25, ease: "easeInOut" }}
                  className="relative z-10 h-full w-[280px]"
                >
                  <StrategyDrawer
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    isMobile={isMobile}
                    chats={chats}
                    activeChatId={activeChatId}
                    handleSelectChat={(id) => {
                      handleSelectChat(id);
                      setSidebarOpen(false);
                    }}
                    handleNewChat={() => {
                      handleNewChat();
                      setSidebarOpen(false);
                    }}
                    searchTerm={strategySearchTerm}
                    setSearchTerm={setStrategySearchTerm}
                    searchInputRef={strategySearchInputRef}
                    renamingId={renamingId}
                    renameValue={renameValue}
                    setRenameValue={setRenameValue}
                    setRenamingId={setRenamingId}
                    handleRenameChat={handleRenameChat}
                    setDeleteTargetId={setDeleteTargetId}
                    setShowDeleteModal={setShowDeleteModal}
                    getStrategySubtitle={getStrategySubtitle}
                    userEmail={userEmail}
                    profileName={profileName}
                    packageType={packageType}
                    billingType={billingType}
                    remainingCredits={remainingCredits}
                    totalAvailableCredits={totalAvailableCredits}
                    currentThreadCount={currentThreadCount}
                    threadLimit={threadLimit}
                    loadingThreads={loadingThreads}
                    onOpenPricing={() => {
                      setSidebarOpen(false);
                      setShowPricingModal(true);
                    }}
                    onOpenSettings={() => {
                      setSidebarOpen(false);
                      setSettingsOpen(true);
                    }}
                    onOpenPromptBuilder={() => {
                      setSidebarOpen(false);
                      setShowPromptBuilder(true);
                    }}
                    onOpenSupport={() => {
                      setSidebarOpen(false);
                      handleSupportChatClick();
                    }}
                    onLogout={handleLogout}
                    setThreadLimitModalPlan={setThreadLimitModalPlan}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Content Area */}
          <main className="main-content-stable flex-1 flex flex-col bg-[#0e1013] text-white relative z-20 overflow-hidden min-h-0 min-w-0">
            {/* QA Panels */}
            {isQAAccount && isChatStarted && <PipelinePreviewPanel />}

            {/* Mobile Header (when on mobile) */}
            {isMobile && (
              <MobileHeader
                sidebarOpen={sidebarOpen}
                onToggleSidebar={() => updateSidebarOpen(!sidebarOpen, "hamburger")}
                isMobile={isMobile || showMobileHeader}
                onNewChat={handleNewChat}
                proLocked={proLocked}
                onProLockedClick={() => {
                  setThreadLimitModalPlan(
                    normalizedPackageType as
                    | "pro"
                    | "business"
                    | "enterprise"
                    | "hobby"
                    | "free",
                  );
                  setShowUpgradeModal(true);
                }}
                chatTitle={isChatStarted ? effectiveActiveChat?.title : undefined}
              />
            )}

            <PremiumCreditBanner
              status={premiumStatus}
              creditsStatusLoaded={creditsStatusLoaded}
              onBuyMore={() => setShowBuyExtraCreditsModal(true)}
            />

            {/* Top Workspace Header (to the right of StrategyDrawer on desktop) */}
            {isChatStarted && (
              <header className="hidden md:flex h-[48px] bg-[#0e1013] border-b border-[#1f242d] px-4 items-center justify-between gap-3 flex-shrink-0 z-40 select-none">
                {/* Left Title + Status */}
                <div className="flex items-center gap-2.5 min-w-0">
                  {isSidebarClosed && (
                    <button
                      type="button"
                      onClick={handleOpenSidebar}
                      className="hidden md:flex w-6 h-6 rounded-[6px] border border-[#232832] bg-[#161a22] hover:bg-[#1f2430] text-[#8e95a2] hover:text-white items-center justify-center transition-colors flex-shrink-0"
                      title="Open sidebar (⌘B)"
                      aria-label="Open sidebar"
                    >
                      <PanelLeft className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Strategy Short Name */}
                  <span className="text-[14px] font-bold text-white tracking-tight truncate max-w-[160px] sm:max-w-[220px] md:max-w-[300px]">
                    {headerStrategyTitle}
                  </span>

                  {workspaceTab === "optimize" && (
                    <span className="px-2 py-0.5 rounded-md bg-[#161a22] border border-[#232936] text-[11px] font-medium text-[#9ca3af] font-mono">
                      v{activeVersionEntry?.versionNum || Math.max(1, strategyVersions.length)}
                    </span>
                  )}

                  {/* Status Indicator */}
                  <div
                    className={`flex items-center gap-1.5 text-xs font-medium ${
                      isExplainingActive || isGeneratingStrategy
                        ? "text-[#60a5fa]"
                        : isCompileError
                          ? "text-[#ef4444]"
                          : "text-[#22c55e]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isExplainingActive || isGeneratingStrategy
                          ? "bg-[#3b82f6] animate-pulse"
                          : isCompileError
                            ? "bg-[#ef4444]"
                            : "bg-[#22c55e]"
                      }`}
                    />
                    <span>
                      {isExplainingActive
                        ? "Explaining..."
                        : isGeneratingStrategy
                          ? "Building..."
                          : isCompileError
                            ? "Compile error"
                            : "Compiled"}
                    </span>
                  </div>
                </div>

                {/* Right Controls: Tabs (Backtest / Optimize / Code) + BU Avatar */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  {!isGeneratingStrategy && (
                    <div className="hidden sm:flex items-center rounded-lg bg-[#14171f] border border-[#1f242d] p-0.5">
                      {hasBacktest && (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkspaceTab("backtest");
                            setShowCodeView(false);
                          }}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            workspaceTab === "backtest"
                              ? "bg-[#252a36] text-white shadow-sm font-semibold"
                              : "text-[#8e95a2] hover:text-white"
                          }`}
                          title="View Backtest results"
                        >
                          Backtest
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setWorkspaceTab("optimize")}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                          workspaceTab === "optimize"
                            ? "bg-[#252a36] text-white shadow-sm font-semibold"
                            : "text-[#8e95a2] hover:text-white"
                        }`}
                        title="Optimize strategy parameters"
                      >
                        <span className="flex items-center gap-1">
                          <svg className="w-3.5 h-3.5 text-[#60a5fa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="17 1 21 5 17 9"></polyline>
                            <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                            <polyline points="7 23 3 19 7 15"></polyline>
                            <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                          </svg>
                          <span>Optimize</span>
                        </span>
                        {optimizationRunsCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-[#1e293b] text-[#93c5fd] text-[10.5px] font-bold">
                            {optimizationRunsCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspaceTab("code");
                          setShowCodeView(true);
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                          workspaceTab === "code"
                            ? "bg-[#252a36] text-white shadow-sm font-semibold"
                            : "text-[#8e95a2] hover:text-white"
                        }`}
                        title="View Pine Script code"
                      >
                        Code
                      </button>
                    </div>
                  )}

                  {/* User Avatar + Profile Popover */}
                  <div className="relative">
                    <button
                      ref={workspaceTopProfileBtnRef}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setProfileMenuOpen(!profileMenuOpen);
                      }}
                      className="w-7 h-7 rounded-full bg-[#1e40af] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center transition-colors shadow-sm"
                      title={userEmail || "Account"}
                    >
                      {workspaceUserInitials}
                    </button>

                    <ProfileDropdownMenu
                      isOpen={profileMenuOpen}
                      onClose={() => setProfileMenuOpen(false)}
                      userEmail={userEmail}
                      profileName={profileName}
                      packageType={packageType}
                      userInitials={workspaceUserInitials}
                      avatarBgColor="#2e4a90"
                      onOpenSettings={() => {
                        setProfileMenuOpen(false);
                        setSettingsOpen(true);
                      }}
                      onOpenPricing={() => {
                        setProfileMenuOpen(false);
                        setShowPricingModal(true);
                      }}
                      onOpenPromptBuilder={() => {
                        setProfileMenuOpen(false);
                        setShowPromptBuilder(true);
                      }}
                      onOpenSupport={() => {
                        setProfileMenuOpen(false);
                        handleSupportChatClick();
                      }}
                      onLogout={handleLogout}
                      remainingCredits={remainingCredits}
                      totalAvailableCredits={totalAvailableCredits}
                    />
                  </div>
                </div>
              </header>
            )}

            {/* Content View: WelcomeView vs Split Chat & Workspace */}
            {!isChatStarted ? (
              isAutoSubmitting ? (
                <div className="flex flex-col items-center justify-center h-full min-h-[50vh]">
                  <LoadingAnimation size="large" color="#ffffff" />
                  <p className="mt-4 text-sm text-gray-400">Loading your prompt...</p>
                </div>
              ) : (
                <div
                  className="overflow-y-auto flex-1 min-h-0 flex flex-col"
                  style={{
                    WebkitOverflowScrolling: "touch",
                    touchAction: "pan-y",
                  }}
                >
                  <WelcomeView
                    onSubmit={handleSubmit}
                    input={input}
                    setInput={setInput}
                    isServerBusy={isServerBusy}
                    limitError={limitError}
                    sendButtonState={sendButtonState}
                    isIOS={isIOS}
                    inputTextareaRef={inputTextareaRef}
                    multiRowInputTextareaRef={multiRowInputTextareaRef}
                    chatInputTextareaRef={chatInputTextareaRef}
                    chatMultiRowTextareaRef={chatMultiRowTextareaRef}
                    promptSuggestions={promptSuggestions}
                    handleSuggestionClick={handleSuggestionClick}
                    charLimitError={charLimitError}
                    setCharLimitError={setCharLimitError}
                    CHAR_LIMIT={promptCharLimit}
                    isRecording={isRecording}
                    speechSupported={speechSupported}
                    toggleVoiceRecording={toggleVoiceRecording}
                    voiceError={voiceError}
                    showMultiRowInput={showMultiRowInput}
                    showMultiRowInputRef={showMultiRowInputRef}
                    checkInputRows={checkInputRows}
                    isMobile={isMobile}
                    textareaHeight={textareaHeight}
                    savedCursorPositionRef={savedCursorPositionRef}
                    savedSelectionStartRef={savedSelectionStartRef}
                    savedSelectionEndRef={savedSelectionEndRef}
                    shouldRestoreCursorRef={shouldRestoreCursorRef}
                    aiCodeGenLimitReached={effectiveAiCodeGenLimitReached}
                    onShowLimitModal={() => setShowGenerationLimitModal(true)}
                    handleStopStream={handleStopStream}
                    generationStatus={generationStatus}
                    isPreparingStatusConfirmed={isPreparingStatusConfirmed}
                    canShowStopButton={canShowStopButton}
                    singleRowTextareaHeight={singleRowTextareaHeight}
                    setSingleRowTextareaHeight={setSingleRowTextareaHeight}
                    onOpenPromptBuilder={() => setShowPromptBuilder(true)}
                    selectedModel={selectedModel}
                    onModelChange={handleModelChange}
                    packageType={packageType}
                    hasPremiumCredits={premiumStatus.hasPremiumCredits}
                    sidebarCollapsed={sidebarCollapsed}
                    onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
                  />
                </div>
              )
            ) : (
              /* Split Layout: Left CHAT Column + Right Strategy Workspace Pane */
              <div className="flex-1 flex min-h-0 overflow-hidden relative">
                {/* Left CHAT Column with slide animation & resizable width */}
                <div
                  className={`flex-shrink-0 h-full z-20 overflow-hidden ${
                    isDraggingChat
                      ? "transition-none"
                      : "transition-[width] duration-300 ease-in-out"
                  } ${isMobile ? (chatPanelCollapsed ? "w-0" : "w-full") : ""}`}
                  style={{
                    width: isMobile
                      ? undefined
                      : chatPanelCollapsed
                      ? "0px"
                      : `${chatWidth}px`,
                  }}
                  aria-hidden={chatPanelCollapsed}
                >
                  <div
                    className={`h-full flex-shrink-0 bg-[#0e1013] border-r border-[#1f242d] flex flex-col min-h-0 ${
                      isDraggingChat
                        ? "transition-none"
                        : "transition-transform duration-300 ease-in-out"
                    } ${
                      chatPanelCollapsed
                        ? "-translate-x-full pointer-events-none"
                        : "translate-x-0"
                    } ${isMobile ? "w-full" : ""}`}
                    style={{
                      width: isMobile ? undefined : `${chatWidth}px`,
                    }}
                  >
                    {/* Scrollable Chat Messages List */}
                    <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
                      {/* Smooth Cross-fade Skeleton Loader Overlay */}
                      <div
                        className={`absolute inset-0 z-10 transition-opacity duration-300 ease-out bg-[#1F1F1F] ${
                          isLoadingThread
                            ? "opacity-100 pointer-events-auto"
                            : "opacity-0 pointer-events-none"
                        }`}
                        style={{ willChange: "opacity" }}
                      >
                        <ThreadSkeletonLoader />
                      </div>

                      <div
                        ref={chatContainerRef}
                        className={`flex-1 overflow-y-auto overflow-x-hidden min-w-0 max-w-full scroll-smooth text-white chat-message-container transition-opacity duration-300 ease-out ${
                          isMobile ? "px-3 py-2 pb-16 max-w-4xl mx-auto w-full" : "px-3 py-3"
                        } ${isLoadingThread ? "opacity-0" : "opacity-100"}`}
                        style={{
                          WebkitOverflowScrolling: "touch",
                          touchAction: "pan-y",
                          overscrollBehaviorY: "contain",
                          overflowX: "hidden",
                          overflowAnchor: "none",
                          willChange: "opacity",
                        }}
                        onScroll={handleScroll}
                      >
                        <ChatMessages
                              activeChat={effectiveActiveChat}
                              assistantLoading={effectiveAssistantLoading}
                              newlySubmittedMessageIndex={
                                _preview.previewActive
                                  ? null
                                  : newlySubmittedMessageIndex
                              }
                              lastFailedInput={lastFailedInput}
                              lastFailedThreadId={lastFailedThreadId}
                              isServerBusy={isServerBusy}
                              showServerBusyAlert={
                                _preview.previewActive
                                  ? false
                                  : showServerBusyAlert
                              }
                              showServerAvailableAlert={
                                _preview.previewActive
                                  ? false
                                  : showServerAvailableAlert
                              }
                              generationError={
                                _preview.previewActive ? null : generationError
                              }
                              packageType={packageType}
                              setShowPricingModal={setShowPricingModal}
                              sendMessageToAssistant={sendMessageToAssistant}
                              handleSubmit={handleSubmit}
                              submitPrompt={submitPrompt}
                              setGenerationError={setGenerationError}
                              setShowServerBusyAlert={setShowServerBusyAlert}
                              generationStatus={effectiveGenerationStatus}
                              copiedIndex={copiedIndex}
                              setCopiedIndex={setCopiedIndex}
                              codeResetKey={codeResetKey}
                              userScrolled={userScrolled}
                              inlineGenerationBarVisible={
                                _preview.previewActive
                                  ? true
                                  : debouncedInlineGenerationBar
                              }
                              loadedImages={loadedImages}
                              setLoadedImages={setLoadedImages}
                              setSendButtonState={setSendButtonState}
                              setZoomedImage={setZoomedImage}
                              messagesEndRef={messagesEndRef}
                              isMobile={isMobile}
                              onPollOptionSelect={handlePollOptionSelect}
                              selectedMessageIndex={
                                activeVersionEntry?.msgIndex ?? (selectedVersionIndex ?? undefined)
                              }
                              onSelectMessageIndex={(idx) => {
                                setSelectedVersionIndex(idx);
                              }}
                              onViewCode={(idx) => {
                                setSelectedVersionIndex(idx);
                                setWorkspaceTab("code");
                                setShowCodeView(true);
                              }}
                              onOptimizeMessage={(idx) => {
                                setSelectedVersionIndex(idx);
                                setWorkspaceTab("optimize");
                                if (isMobile) {
                                  setMobileOptimizerOpen(true);
                                }
                              }}
                              onOpenCopyGuide={() => setShowCopyGuide(true)}
                              realisticCosts={realisticCosts}
                            />
                          </div>

                      {/* Input Bar at bottom of chat */}
                      <div className="relative flex-shrink-0">
                        <FeedbackInputAnchorProvider>
                          {(showFeedbackPopup ||
                            feedbackTargeting.pendingFeedbackType) &&
                            !profileMenuOpen &&
                            !settingsOpen && (
                              <FeedbackSystem
                                userEmail={userEmail || undefined}
                                isOpen
                                forcedFlowType={
                                  forcedFeedbackType ??
                                  feedbackTargeting.pendingFeedbackType
                                }
                                onShown={(shownType) =>
                                  feedbackTargeting.recordShown(shownType)
                                }
                                onClose={() => {
                                  setShowFeedbackPopup(false);
                                  setForcedFeedbackType(null);
                                  feedbackTargeting.clearPending();
                                }}
                              />
                            )}

                          {userScrolled && isChatStarted && (
                            <button
                              onClick={scrollToBottom}
                              className={`scroll-to-bottom-btn absolute z-[60] bg-[#1b1f27] border border-[#2a303c] text-white rounded-full p-1.5 transition-all hover:bg-[#252b36] flex items-center justify-center shadow-lg ${
                                isMobile
                                  ? "-top-11 right-4"
                                  : "-top-10 left-1/2 -translate-x-1/2"
                              }`}
                              aria-label="Scroll to bottom"
                              title="Scroll to bottom"
                            >
                              <CircleArrowDown className="w-4 h-4" />
                            </button>
                          )}

                          <ChatInput
                            input={input}
                            setInput={setInput}
                            showMultiRowInput={showMultiRowInput}
                            showMultiRowInputRef={showMultiRowInputRef}
                            textareaHeight={textareaHeight}
                            chatSingleRowTextareaHeight={chatSingleRowTextareaHeight}
                            setChatSingleRowTextareaHeight={setChatSingleRowTextareaHeight}
                            setShowMultiRowInput={setShowMultiRowInput}
                            setTextareaHeight={setTextareaHeight}
                            chatInputTextareaRef={chatInputTextareaRef}
                            chatMultiRowTextareaRef={chatMultiRowTextareaRef}
                            inputTextareaRef={inputTextareaRef}
                            multiRowInputTextareaRef={multiRowInputTextareaRef}
                            savedCursorPositionRef={savedCursorPositionRef}
                            savedSelectionStartRef={savedSelectionStartRef}
                            savedSelectionEndRef={savedSelectionEndRef}
                            shouldRestoreCursorRef={shouldRestoreCursorRef}
                            limitError={limitError}
                            creditLimitMessage={creditLimitMessage}
                            packageType={packageType}
                            baseAICodeGenLimit={baseAICodeGenLimit}
                            extraAICodeGenerations={extraAICodeGenerations}
                            numberOfAICodeGenerations={numberOfAICodeGenerations}
                            aiCodeGenLimitReached={effectiveAiCodeGenLimitReached}
                            setShowGenerationLimitModal={setShowGenerationLimitModal}
                            setShowExtraCreditsInPricing={setShowExtraCreditsInPricing}
                            setShowPricingModal={setShowPricingModal}
                            handleSubmit={handleSubmit}
                            isRequestInProgress={isRequestInProgress}
                            checkInputRows={checkInputRows}
                            isRecording={isRecording}
                            speechSupported={speechSupported}
                            toggleVoiceRecording={toggleVoiceRecording}
                            voiceError={voiceError}
                            isMobile={isMobile}
                            isIOS={isIOS}
                            isServerBusy={isServerBusy}
                            sendButtonState={sendButtonState}
                            generationStatus={generationStatus}
                            canShowStopButton={canShowStopButton}
                            handleStopStream={handleStopStream}
                            userEmail={userEmail}
                            pricing={pricing}
                          />
                        </FeedbackInputAnchorProvider>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Resizer Handle (desktop only, when chat is open) */}
                {!chatPanelCollapsed && !isMobile && (
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Resize chat panel"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {}
                      handleChatResizeStart(e.clientX);
                    }}
                    onDoubleClick={handleResetChatWidth}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        setChatWidth((prev) => Math.max(MIN_CHAT_WIDTH, prev - 16));
                      } else if (e.key === "ArrowRight") {
                        e.preventDefault();
                        const maxWidth = Math.min(
                          760,
                          Math.max(MIN_CHAT_WIDTH + 100, window.innerWidth - 360),
                        );
                        setChatWidth((prev) => Math.min(maxWidth, prev + 16));
                      } else if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleResetChatWidth();
                      }
                    }}
                    title="Drag to resize chat panel • Double-click to reset"
                    className={`hidden md:flex w-[8px] -ml-[4px] -mr-[4px] flex-shrink-0 cursor-col-resize z-30 select-none items-center justify-center group relative hover:bg-[#3b82f6]/20 transition-colors ${
                      isDraggingChat ? "bg-[#3b82f6]/30" : "bg-transparent"
                    }`}
                  >
                    {/* Visual center line highlight */}
                    <div
                      className={`w-[2px] h-full transition-colors ${
                        isDraggingChat
                          ? "bg-[#3b82f6]"
                          : "bg-transparent group-hover:bg-[#3b82f6]/80"
                      }`}
                    />
                  </div>
                )}

                {/* Expand Chat Button (shown when chat is collapsed) */}
                <div
                  className={`hidden md:flex flex-col items-center py-3 bg-[#111419] border-r border-[#1f242d] flex-shrink-0 z-20 gap-3 select-none transition-[width,padding,opacity] duration-300 ease-in-out overflow-hidden ${
                    chatPanelCollapsed
                      ? "w-9 px-1 opacity-100"
                      : "w-0 px-0 opacity-0 pointer-events-none border-r-0"
                  }`}
                  aria-hidden={!chatPanelCollapsed}
                >
                  {isSidebarClosed && (
                    <button
                      type="button"
                      onClick={handleOpenSidebar}
                      className="w-7 h-7 rounded-[7px] border border-[#232832] bg-[#161a22] hover:bg-[#202532] text-[#8e95a2] hover:text-white flex items-center justify-center transition-colors shadow-sm flex-shrink-0"
                      title="Open sidebar (⌘B)"
                      aria-label="Open sidebar"
                      tabIndex={chatPanelCollapsed ? 0 : -1}
                    >
                      <PanelLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setChatPanelCollapsed(false)}
                    className="w-7 h-7 rounded-[7px] border border-[#232832] bg-[#161a22] hover:bg-[#202532] text-[#8e95a2] hover:text-white flex items-center justify-center transition-colors shadow-sm flex-shrink-0"
                    title="Expand chat (⌘J)"
                    aria-label="Expand chat"
                    tabIndex={chatPanelCollapsed ? 0 : -1}
                  >
                    <FiChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatPanelCollapsed(false)}
                    className="flex items-center gap-1.5 py-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#7d8596] hover:text-white transition-colors"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    title="Click to expand chat (⌘J)"
                    tabIndex={chatPanelCollapsed ? 0 : -1}
                  >


                  </button>
                </div>

                {/* Right Strategy Workspace Pane (V3 Backtest Results / Candlestick SVG / Errors / Right Code Panel / Optimizer) */}
                <div className="hidden md:flex flex-1 flex-col bg-[#0e1013] h-full min-h-0 overflow-hidden relative">
                  {workspaceTab === "optimize" && !isGeneratingStrategy ? (
                    <OptimizerWorkspace
                      activeChat={effectiveActiveChat}
                      selectedMessage={selectedWorkspaceMessage}
                      selectedVersionNumber={
                        activeVersionEntry?.versionNum ||
                        Math.max(1, strategyVersions.length)
                      }
                      threadId={effectiveActiveChat?.threadId || null}
                      userEmail={userEmail}
                      activeStrategyTitle={headerStrategyTitle}
                      onRunsCountChange={setOptimizationRunsCount}
                      onSendMessageToChat={(msg) => {
                        setWorkspaceTab("backtest");
                        setChatPanelCollapsed(false);
                        handlePromptBuilderGenerate(msg, false);
                      }}
                      onApplyVariantCode={(_code, label) => {
                        setWorkspaceTab("backtest");
                        setShowCodeView(false);
                        setChatPanelCollapsed(false);
                        setSelectedVersionIndex(null);
                        setInput(
                          `Apply these optimized parameter settings to the current strategy: ${label}. Keep all other strategy logic unchanged, compile, and backtest.`
                        );
                      }}
                      onSwitchToView={(tab) => {
                        setWorkspaceTab(tab);
                        if (tab === "code") setShowCodeView(true);
                        else setShowCodeView(false);
                      }}
                      userCredits={numberOfAICodeGenerations}
                    />
                  ) : (
                    <StrategyWorkspacePane
                      activeChat={effectiveActiveChat}
                      selectedMessage={selectedWorkspaceMessage}
                      selectedVersionNumber={
                        activeVersionEntry?.versionNum ||
                        Math.max(1, strategyVersions.length)
                      }
                      assistantLoading={effectiveAssistantLoading}
                      generationStatus={effectiveGenerationStatus}
                      sendButtonState={sendButtonState}
                      showCodeView={effectiveShowCodeView}
                      setShowCodeView={setShowCodeView}
                      realisticCosts={realisticCosts}
                      setRealisticCosts={setRealisticCosts}
                      showCopyGuide={showCopyGuide}
                      setShowCopyGuide={setShowCopyGuide}
                      onCopyCode={handleCopyActiveStrategyCode}
                      codeCopied={workspaceCodeCopied}
                      setZoomedImage={setZoomedImage}
                      isOlderVersion={isViewingOlder}
                      hasBacktest={hasBacktest}
                      activeVersionLabel={
                        activeVersionEntry?.label ||
                        (selectedWorkspaceMessage?.query ? generateStrategyShortName(selectedWorkspaceMessage.query) : null) ||
                        (effectiveActiveChat?.title ? generateStrategyShortName(effectiveActiveChat.title) : null) ||
                        "Strategy"
                      }
                      onRestoreVersion={handleRestoreVersion}
                      onBackToLatest={handleBackToLatest}
                      isCompilationError={isCompileError}
                      isZeroTrades={isZeroTrades}
                      onRetry={handleRetryLast}
                      onSimplifyPrompt={handleSimplifyPrompt}
                      onShowCodeAnyway={() => setShowCodeView(true)}
                      onLoosenRules={handleLoosenRules}
                      onExplainRules={handleExplainRules}
                      onExplainCodeLine={handleExplainCodeLine}
                      onRerunWithCosts={handleRerunWithCosts}
                      onRerunWithoutCosts={handleRerunWithoutCosts}
                      onOpenOptimizer={() => {
                        setWorkspaceTab("optimize");
                        if (isMobile) {
                          setMobileOptimizerOpen(true);
                        }
                      }}
                    />
                  )}
                </div>

                {/* ChatGPT-style Horizontal Short Lines in Right End Center Vertically */}
                <VersionHistoryNavigator
                  versions={strategyVersions}
                  activeVersionNum={
                    activeVersionEntry?.versionNum ||
                    Math.max(1, strategyVersions.length)
                  }
                  selectedVersionIndex={selectedVersionIndex}
                  onSelectVersion={(msgIndex) => {
                    setSelectedVersionIndex(msgIndex);
                    const targetIdx =
                      msgIndex !== null
                        ? msgIndex
                        : strategyVersions.length > 0
                        ? strategyVersions[strategyVersions.length - 1].msgIndex
                        : null;
                    if (targetIdx !== null) {
                      const el = document.getElementById(`chat-message-${targetIdx}`);
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      }
                    }
                  }}
                />
              </div>
            )}

            {/* Floating Support Chat */}
            <FloatingSupportChat
              isOpen={supportChatOpen}
              onClose={handleSupportChatClose}
              sidebarCollapsed={sidebarCollapsed}
              onUnreadChange={setSupportChatHasUnread}
            />

            {/* Image Zoom Modal */}
            {zoomedImage && (
              <ImageZoomModal
                src={zoomedImage}
                alt="Trading Chart"
                cropTop={32}
                cropBottom={60}
                onClose={() => setZoomedImage(null)}
              />
            )}
          </main>
        </div>

        {/* Settings Modal */}
        <AnimatePresence>
          {settingsOpen && (
            <SettingsModal
              onClose={() => {
                setSettingsOpen(false);
                setSettingsInitialTab(null);
                // restore focus to the last trigger for accessibility
                if (lastModalTriggerRef.current) {
                  lastModalTriggerRef.current.focus();
                }
              }}
              handleLogout={handleLogout}
              userEmail={userEmail}
              initialTab={settingsInitialTab}
              setShowPricingModal={(show) => {
                if (show) {
                  setSettingsOpen(false);
                  setSettingsInitialTab(null);
                }
                setShowPricingModal(show);
              }}
              onProfileNameUpdate={(name) => setProfileName(name)}
              packageType={packageType}
              pricing={pricing}
              baseAICodeGenLimit={baseAICodeGenLimit}
              extraAICodeGenerations={extraAICodeGenerations}
              numberOfAICodeGenerations={numberOfAICodeGenerations}
            />
          )}
        </AnimatePresence>

        {showQuotaReset && (
          <div className="fixed top-5 right-5 z-[100200] max-w-md bg-[#141822] border border-emerald-500/30 text-white px-4 py-3 rounded-[12px] shadow-2xl flex items-center justify-between gap-3 backdrop-blur-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center flex-shrink-0">
                <Check size={14} />
              </div>
              <span className="text-xs text-[#d1d5db] leading-relaxed">
                Your subscription has been renewed and your quota has been reset for this period!
              </span>
            </div>
            <button
              onClick={() => setShowQuotaReset(false)}
              className="text-[#8e95a2] hover:text-white text-xs font-medium px-2 py-1 rounded-[6px] hover:bg-[#1f2533] transition-colors flex-shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {showCancelModal && (
          <div
            className="fixed inset-0 z-[100100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            data-modal="true"
            onClick={() => setShowCancelModal(false)}
          >
            <div
              className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl relative text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowCancelModal(false)}
                className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <FiX size={15} />
              </button>

              <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-3.5">
                <FiAlertTriangle size={20} />
              </div>

              <h2 className="text-white text-base font-bold mb-1.5">
                Cancel Auto-Renewal?
              </h2>
              <p className="text-[#8e95a2] text-xs leading-relaxed mb-6">
                Are you sure you want to cancel auto-renewal? You will keep access until the end of your current billing period.
              </p>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#1f2533]">
                <button
                  type="button"
                  className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
                  onClick={() => setShowCancelModal(false)}
                >
                  Keep Subscription
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-[8px] bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors disabled:opacity-50"
                  onClick={async () => {
                    setShowCancelModal(false);
                    setCancelLoading(true);
                    setCancelMessage("");
                    try {
                      const res = await fetch("/api/subscription/cancel", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: userEmail }),
                      });
                      const data = await res.json();
                      if (res.ok && data.success) {
                        setCancelMessage(
                          "Auto-renewal has been canceled. You will keep access until the end of your current billing period.",
                        );
                      } else {
                        setCancelMessage(
                          data.error || "Failed to cancel auto-renewal.",
                        );
                      }
                    } catch {
                      setCancelMessage("Failed to cancel auto-renewal.");
                    }
                    setCancelLoading(false);
                  }}
                  disabled={cancelLoading}
                >
                  {cancelLoading ? "Processing..." : "Confirm Cancellation"}
                </button>
              </div>
            </div>
          </div>
        )}
        {showDeleteModal && (
          <div
            className="fixed inset-0 z-[100100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
            data-modal="true"
            onClick={() => setShowDeleteModal(false)}
          >
            <div
              className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl relative text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowDeleteModal(false)}
                className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <FiX size={15} />
              </button>

              <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-3.5">
                <FiTrash2 size={20} />
              </div>

              <h2 className="text-white text-base font-bold mb-1.5">
                Delete Thread?
              </h2>

              <p className="text-[#8e95a2] text-xs leading-relaxed mb-6">
                Are you sure you want to delete this thread? All messages and generated strategies in this thread will be permanently deleted. This action cannot be undone.
              </p>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#1f2533]">
                <button
                  type="button"
                  className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-[8px] bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors shadow-sm"
                  onClick={async () => {
                    setShowDeleteModal(false);
                    if (deleteTargetId) {
                      await handleDeleteChat(deleteTargetId);
                      setDeleteTargetId(null);
                    }
                  }}
                >
                  Delete Thread
                </button>
              </div>
            </div>
          </div>
        )}
        {cancelMessage && (
          <div className="fixed bottom-5 right-5 z-[100200] max-w-md bg-[#141822] border border-red-500/30 text-red-400 px-4 py-3 rounded-[12px] shadow-2xl flex items-center gap-2 text-xs">
            <span>{cancelMessage}</span>
            <button
              onClick={() => setCancelMessage("")}
              className="ml-auto text-[#8e95a2] hover:text-white"
            >
              <FiX size={14} />
            </button>
          </div>
        )}

        {/* Prompt Builder Modals */}
        <AnimatePresence>
          {showFirstVisitModal && (
            <FirstVisitModal
              key="first-visit-modal"
              onClose={handleFirstVisitNo}
              onYes={handleFirstVisitYes}
              onNo={handleFirstVisitNo}
            />
          )}

          {showPromptBuilder && (
            <BuildStrategyModal
              key="build-strategy-modal"
              onClose={handlePromptBuilderClose}
              onGenerate={handlePromptBuilderGenerate}
              aiCodeGenLimitReached={effectiveAiCodeGenLimitReached}
              setShowGenerationLimitModal={setShowGenerationLimitModal}
            />
          )}

          {showGenerationLimitModal && !premiumStatus.isPaidPlan && (
            <GenerationLimitModal
              key="generation-limit-modal"
              onClose={() => {
                setShowGenerationLimitModal(false);
              }}
              onUpgradePlan={() => {
                setShowGenerationLimitModal(false);
                setShowPricingModal(true);
              }}
              onBuyExtraCredits={() => {
                setShowGenerationLimitModal(false);
                setShowBuyExtraCreditsModal(true);
              }}
              packageType={packageType}
              isNearLimit={
                !effectiveAiCodeGenLimitReached && effectiveNearAiCodeGenLimit
              }
              remainingCredits={remainingCredits}
            />
          )}

          <BuyExtraCreditsModal
            key="buy-extra-credits-modal"
            showModal={showBuyExtraCreditsModal}
            setShowModal={setShowBuyExtraCreditsModal}
            packageType={packageType}
            pricing={pricing}
            onBuyNow={async (credits, amount) => {
              const response = await fetch("/api/auth/checkout-session", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  type: "extra-generations",
                  email: userEmail,
                  amount,
                  generations: credits,
                  package: packageType,
                  origin:
                    typeof window !== "undefined" ? window.location.origin : "",
                  autoRenewal: false,
                }),
              });
              const data = await response.json().catch(() => ({}));
              if (!response.ok || !data?.url) {
                const msg =
                  typeof data?.error === "string"
                    ? data.error
                    : "Failed to start Stripe checkout.";
                throw new Error(msg);
              }
              window.location.assign(data.url as string);
            }}
          />

          {showUpgradeModal && (
            <UpgradePlanModal
              key="upgrade-plan-modal"
              showModal={showUpgradeModal}
              modalSource={upgradeModalSource}
              setShowModal={(show) => {
                setShowUpgradeModal(show);
                if (!show) {
                  setThreadLimitModalPlan(null);
                  setUpgradeModalSource("new_strategy");
                }
              }}
              onUpgrade={() => {
                setShowUpgradeModal(false);
                setThreadLimitModalPlan(null);
                setUpgradeModalSource("new_strategy");
                setShowPricingModal(true);
              }}
              threadLimitPlan={threadLimitModalPlan}
              currentStrategyName={
                headerStrategyTitle && headerStrategyTitle !== "New strategy"
                  ? headerStrategyTitle
                  : undefined
              }
              onContinueInStrategy={() => {
                setShowUpgradeModal(false);
                setThreadLimitModalPlan(null);
                setUpgradeModalSource("new_strategy");
                if (isMobile) {
                  setSidebarOpen(false);
                } else {
                  setSidebarCollapsed(true);
                }
                setChatPanelCollapsed(false);
                setTimeout(() => {
                  const targetTextarea =
                    inputTextareaRef.current || chatInputTextareaRef.current;
                  targetTextarea?.focus();
                }, 80);
              }}
              onManageThreads={() => {
                setShowUpgradeModal(false);
                setThreadLimitModalPlan(null);
                setUpgradeModalSource("new_strategy");
                setSidebarOpen(true);
              }}
            />
          )}

          {/* Full-screen Mobile Optimizer View (Only on mobile) */}
          {isMobile && mobileOptimizerOpen && (
            <div className="fixed inset-0 z-50 bg-[#0a0d12] flex flex-col md:hidden">
              {/* Mobile Top Navigation Bar */}
              <div className="h-12 border-b border-[#1f242d] bg-[#0c0f15] px-3 flex items-center justify-between flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileOptimizerOpen(false)}
                  className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-[#161a22] border border-[#232832] text-xs font-medium text-[#94a3b8] hover:text-white transition-colors"
                >
                  <FiArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[13px] font-bold text-white truncate max-w-[170px]">
                    {headerStrategyTitle}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#161a22] border border-[#232936] text-[10.5px] font-mono text-[#60a5fa] font-semibold">
                    v{activeVersionEntry?.versionNum || Math.max(1, strategyVersions.length)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOptimizerOpen(false)}
                  className="w-7 h-7 rounded-lg bg-[#161a22] border border-[#232832] flex items-center justify-center text-[#94a3b8] hover:text-white transition-colors"
                  aria-label="Close"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Optimizer Content */}
              <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                <OptimizerWorkspace
                  activeChat={effectiveActiveChat}
                  selectedMessage={selectedWorkspaceMessage}
                  selectedVersionNumber={
                    activeVersionEntry?.versionNum ||
                    Math.max(1, strategyVersions.length)
                  }
                  threadId={effectiveActiveChat?.threadId || null}
                  userEmail={userEmail}
                  activeStrategyTitle={headerStrategyTitle}
                  onRunsCountChange={setOptimizationRunsCount}
                  onSendMessageToChat={(msg) => {
                    setMobileOptimizerOpen(false);
                    setWorkspaceTab("backtest");
                    handlePromptBuilderGenerate(msg, false);
                  }}
                  onApplyVariantCode={(_code, label) => {
                    setMobileOptimizerOpen(false);
                    setWorkspaceTab("backtest");
                    setSelectedVersionIndex(null);
                    setInput(
                      `Apply these optimized parameter settings to the current strategy: ${label}. Keep all other strategy logic unchanged, compile, and backtest.`
                    );
                  }}
                  onSwitchToView={(tab) => {
                    setMobileOptimizerOpen(false);
                    setWorkspaceTab(tab);
                    if (tab === "code") setShowCodeView(true);
                    else setShowCodeView(false);
                  }}
                  userCredits={numberOfAICodeGenerations}
                />
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
