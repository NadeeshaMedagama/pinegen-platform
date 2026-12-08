"use client";

import { useState } from "react";
import {
  Bitcoin,
  Calendar,
  ChartColumn,
  ChartLine,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Wheat,
} from "lucide-react";
import { FiFacebook, FiYoutube, FiLinkedin } from "react-icons/fi";
import {
  FaInstagram,
  FaRedditAlien,
  FaXTwitter,
  FaYahoo,
} from "react-icons/fa6";
import { BsBing } from "react-icons/bs";
import { SiOpenai, SiGooglegemini, SiDuckduckgo } from "react-icons/si";
import {
  RiTelegram2Line,
  RiDiscordFill,
  RiAiGenerate,
  RiClaudeFill,
} from "react-icons/ri";
import { PiMediumLogo } from "react-icons/pi";
import { motion, AnimatePresence } from "framer-motion";
import { OnboardingContinueButton } from "./OnboardingContinueButton";
import { useOnboardingStore } from "../stores/onboardingStore";
import { useOnboardingTracker } from "../hooks/useOnboardingTracker";

function OptionButton({
  label,
  isSelected,
  onClick,
  isOther = false,
  role = "radio",
}: {
  label: string;
  isSelected: boolean;
  onClick: () => void;
  isOther?: boolean;
  role?: "radio" | "checkbox";
}) {
  const indicatorRoundedClass =
    role === "checkbox" ? "rounded-[5px]" : "rounded-full";

  return (
    <button
      type="button"
      role={role}
      aria-checked={isSelected}
      onClick={onClick}
      className={`
        p-4 sm:p-4.5 border rounded-[12px] text-left relative flex items-center justify-between
        transition-all duration-150 ease-out cursor-pointer group select-none
        ${
          isSelected
            ? `bg-[#182338] border-[#3d7bff] text-white shadow-[0_0_15px_rgba(61,123,255,0.18)] ${
                isOther ? "border-dashed" : ""
              }`
            : `bg-[#15191f] border-[#242933] text-[#c9cdd4] hover:border-[#363d4d] hover:bg-[#181e27] hover:text-white ${
                isOther ? "border-dashed" : ""
              }`
        }
      `}
    >
      <span className="text-[13.5px] sm:text-[14.5px] font-medium pr-8">
        {label}
      </span>

      <div className="flex-shrink-0">
        {isSelected ? (
          <div
            className={`size-5 flex items-center justify-center border border-[#3d7bff] bg-[#3d7bff] text-white ${indicatorRoundedClass} shadow-sm`}
          >
            <Check strokeWidth={2.5} className="size-3 text-white" />
          </div>
        ) : (
          <div
            className={`size-5 border border-[#363d4d] bg-[#0c0f15] group-hover:border-[#4b5563] ${indicatorRoundedClass} transition-colors`}
          />
        )}
      </div>
    </button>
  );
}

function CardOptionButton({
  label,
  icon,
  isSelected,
  onClick,
  isOther = false,
  role = "checkbox",
}: {
  label: string | React.ReactNode;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
  isOther?: boolean;
  role?: "radio" | "checkbox";
}) {
  const indicatorRoundedClass =
    role === "checkbox" ? "rounded-[5px]" : "rounded-full";

  return (
    <button
      type="button"
      role={role}
      aria-checked={isSelected}
      onClick={onClick}
      className={`
        flex items-center justify-between p-3 sm:p-3.5 rounded-[12px] cursor-pointer relative border
        transition-all duration-150 ease-out group select-none
        ${
          isSelected
            ? "bg-[#182338] border-[#3d7bff] text-white shadow-[0_0_15px_rgba(61,123,255,0.18)]"
            : "bg-[#15191f] border-[#242933] text-[#c9cdd4] hover:bg-[#181e27] hover:border-[#363d4d] hover:text-white"
        }
        ${isOther ? "border-dashed" : ""}
      `}
    >
      <div className="flex items-center gap-3 min-w-0 pr-4">
        <div
          className={`flex items-center justify-center size-9 sm:size-10 transition-colors shrink-0 rounded-[10px] border ${
            isSelected
              ? "bg-[#1e2d4f] border-[#3d7bff]/50 text-[#7ab0ff]"
              : "bg-[#11141a] border-[#1f2533] text-[#8e95a2] group-hover:text-white"
          }`}
        >
          {icon}
        </div>

        <div
          className={`text-[13px] sm:text-[14px] font-medium text-left truncate ${
            isSelected ? "text-white" : "text-[#c9cdd4] group-hover:text-white"
          }`}
        >
          {label}
        </div>
      </div>

      <div className="flex-shrink-0">
        {isSelected ? (
          <div
            className={`size-5 flex items-center justify-center border border-[#3d7bff] bg-[#3d7bff] text-white ${indicatorRoundedClass} shadow-sm`}
          >
            <Check strokeWidth={2.5} className="size-3 text-white" />
          </div>
        ) : (
          <div
            className={`size-5 border border-[#363d4d] bg-[#0c0f15] group-hover:border-[#4b5563] ${indicatorRoundedClass} transition-colors`}
          />
        )}
      </div>
    </button>
  );
}

/** Step 4 — trading experience level. */
export function TradingExperienceScreen() {
  const TRADING_EXPERINCES = [
    "Beginner",
    "Intermediate",
    "Advanced",
    "Professional",
  ];

  const tradingExperience = useOnboardingStore((s) => s.tradingExperience);
  const setTradingExperience = useOnboardingStore(
    (s) => s.setTradingExperience,
  );
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const markStepCompleted = useOnboardingStore((s) => s.markStepCompleted);

  const handleSelect = (item: string) => {
    setTradingExperience(item);
    markStepCompleted("tradingExperience");
    nextStep();
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2">
        Tell us about your trading background
      </h1>
      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        This helps us guide you with better strategy suggestions and explanations.
      </p>

      <h2 className="text-white text-[15px] sm:text-base font-semibold text-center mb-6">
        What best describes your trading experience?
      </h2>

      <motion.div className="max-w-[640px] mx-auto">
        <motion.div
          role="radiogroup"
          className="grid md:grid-cols-2 grid-cols-1 gap-3 w-full mb-8"
        >
          {TRADING_EXPERINCES.map((item) => {
            const isSelected = tradingExperience === item;
            return (
              <OptionButton
                key={item}
                label={item}
                isSelected={isSelected}
                onClick={() => handleSelect(item)}
                role="radio"
              />
            );
          })}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** Step 5 — Pine Script familiarity. */
export function PineScriptExperienceScreen() {
  const PINESCRIPT_EXPERINCES = [
    "Never used Pine Script",
    "Learning the basics",
    "Can edit simple scripts",
    "Comfortable building scripts",
    "Advanced Pine developer",
  ];

  const pineScriptExperience = useOnboardingStore(
    (s) => s.pineScriptExperience,
  );
  const setPineScriptExperience = useOnboardingStore(
    (s) => s.setPineScriptExperience,
  );
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const markStepCompleted = useOnboardingStore((s) => s.markStepCompleted);

  const handleSelect = (item: string) => {
    setPineScriptExperience(item);
    markStepCompleted("pineScriptExperience");
    nextStep();
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2 max-w-md mx-auto">
        How experienced are you with Pine Script?
      </h1>
      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        We will tailor code generation and inline explanations to your skill level.
      </p>

      <motion.div className="max-w-xl mx-auto">
        <motion.div
          role="radiogroup"
          className="grid grid-cols-1 gap-3 w-full mb-8"
        >
          {PINESCRIPT_EXPERINCES.map((item) => {
            const isSelected = pineScriptExperience === item;
            return (
              <OptionButton
                key={item}
                label={item}
                isSelected={isSelected}
                onClick={() => handleSelect(item)}
                role="radio"
              />
            );
          })}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** Step 6 — primary goals (multi-select + optional custom). */
export function GoalsScreen() {
  const GOALS = [
    "Generate new strategies",
    "Improve existing strategies",
    "Fix Pine Script errors",
    "Convert indicators to strategies",
    "Learn Pine Script",
    "Speed up strategy development",
  ];

  const goals = useOnboardingStore((s) => s.goals);
  const toggleGoal = useOnboardingStore((s) => s.toggleGoal);
  const customGoal = useOnboardingStore((s) => s.customGoal);
  const setCustomGoal = useOnboardingStore((s) => s.setCustomGoal);

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2">
        What are you mainly using PineGen AI for?
      </h1>
      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        Select all that apply to help us personalize your workspace.
      </p>

      <motion.div className="max-w-2xl mx-auto">
        <div
          role="group"
          className="grid md:grid-cols-2 grid-cols-1 gap-3 max-w-full mb-6"
        >
          {GOALS.map((item) => {
            const isSelected = goals.includes(item);
            return (
              <OptionButton
                key={item}
                label={item}
                isSelected={isSelected}
                onClick={() => toggleGoal(item)}
                role="checkbox"
              />
            );
          })}
        </div>

        <h3 className="text-[#8e95a2] text-xs font-medium text-center mb-2">
          Don't see what you're looking for?
        </h3>

        <div className="relative w-full mb-8">
          <input
            type="text"
            placeholder="Tell us your goal..."
            value={customGoal}
            onChange={(e) => setCustomGoal(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#11141a] text-white placeholder-[#6b7280] rounded-[10px] border border-[#242933] focus:outline-none focus:border-[#3d7bff] focus:ring-1 focus:ring-[#3d7bff]/50 text-sm font-normal transition-colors"
          />
        </div>

        <OnboardingContinueButton />
      </motion.div>
    </div>
  );
}

/** Step 1 — markets traded (multi-select). */
export function MarketsScreen() {
  const MARKETS = [
    {
      name: "Crypto",
      icon: <Bitcoin className="md:size-[22px] size-[18px]" strokeWidth={2} />,
    },
    {
      name: "Forex",
      icon: (
        <TrendingUp className="md:size-[22px] size-[18px]" strokeWidth={2} />
      ),
    },
    {
      name: "Indices",
      icon: (
        <ChartColumn className="md:size-[22px] size-[18px]" strokeWidth={2} />
      ),
    },
    {
      name: "Stocks",
      icon: (
        <ChartLine className="md:size-[22px] size-[18px]" strokeWidth={2} />
      ),
    },
    {
      name: "Commodities",
      icon: <Wheat className="md:size-[22px] size-[18px]" strokeWidth={2} />,
    },
    {
      name: "Futures",
      icon: <Calendar className="md:size-[22px] size-[18px]" strokeWidth={2} />,
    },
  ];

  const markets = useOnboardingStore((s) => s.markets);
  const toggleMarket = useOnboardingStore((s) => s.toggleMarket);
  const setMarkets = useOnboardingStore((s) => s.setMarkets);
  const customMarket = useOnboardingStore((s) => s.customMarket);
  const setCustomMarket = useOnboardingStore((s) => s.setCustomMarket);
  const isOtherSelected = markets.includes("Other");
  const standardMarketNames = MARKETS.filter((m) => m.name !== "Other").map(
    (m) => m.name,
  );
  const isAllSelected = standardMarketNames.every((name) =>
    markets.includes(name),
  );

  const handleAllMarketsClick = () => {
    if (isAllSelected) {
      setMarkets([]);
      setCustomMarket("");
    } else {
      setMarkets(standardMarketNames);
      setCustomMarket("");
    }
  };

  const handleOtherClick = () => {
    if (isOtherSelected) {
      setCustomMarket("");
    }
    toggleMarket("Other");
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2">
        Which markets do you usually trade?
      </h1>

      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        Select all markets you usually trade.
      </p>

      <motion.div className="max-w-xl mx-auto">
        <div
          role="group"
          className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full mb-4"
        >
          {MARKETS.map((item) => {
            const isSelected = markets.includes(item.name);
            return (
              <CardOptionButton
                key={item.name}
                label={item.name}
                icon={item.icon}
                isSelected={isSelected}
                onClick={() => toggleMarket(item.name)}
                isOther={item.name === "Other"}
                role="checkbox"
              />
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={handleAllMarketsClick}
            className={`flex items-center justify-center p-3.5 sm:p-4 min-h-[54px] w-full text-center rounded-[12px] cursor-pointer relative border border-dashed transition-all duration-150 text-[13.5px] font-medium ${
              isAllSelected
                ? "text-[#7ab0ff] bg-[#1a253a] border-[#3d7bff]"
                : "text-[#c9cdd4] bg-[#15191f] border-[#242933] hover:border-[#363d4d] hover:bg-[#181e27] hover:text-white"
            }`}
          >
            {isAllSelected ? "Clear All" : "All markets"}
          </button>

          <button
            type="button"
            role="checkbox"
            aria-checked={isOtherSelected}
            onClick={handleOtherClick}
            className={`flex items-center justify-center p-3.5 sm:p-4 min-h-[54px] w-full text-center rounded-[12px] cursor-pointer relative border border-dashed transition-all duration-150 text-[13.5px] font-medium ${
              isOtherSelected
                ? "text-[#7ab0ff] bg-[#182338] border-[#3d7bff]"
                : "text-[#c9cdd4] bg-[#15191f] border-[#242933] hover:border-[#363d4d] hover:bg-[#181e27] hover:text-white"
            }`}
          >
            Other
          </button>
        </div>

        {isOtherSelected && (
          <div className="relative w-full mb-8">
            <p className="text-[#8e95a2] text-xs font-medium mb-1.5">
              Please specify your market type
            </p>
            <input
              type="text"
              placeholder="e.g., Options, Bonds, ETFs..."
              value={customMarket}
              onChange={(e) => setCustomMarket(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#11141a] text-white placeholder-[#6b7280] rounded-[10px] border border-[#242933] focus:outline-none focus:border-[#3d7bff] focus:ring-1 focus:ring-[#3d7bff]/50 text-sm font-normal transition-colors"
            />
          </div>
        )}

        <OnboardingContinueButton />
      </motion.div>
    </div>
  );
}

/** Step 2 — trading style (optional skip). */
export function TradingStyleScreen() {
  const TRADING_STYLES = [
    "Scalping",
    "Day trading",
    "Swing trading",
    "Position trading",
    "Algorithmic trading",
    "Other",
  ];

  const tradingStyle = useOnboardingStore((s) => s.tradingStyle);
  const setTradingStyle = useOnboardingStore((s) => s.setTradingStyle);
  const customTradingStyle = useOnboardingStore((s) => s.customTradingStyle);
  const setCustomTradingStyle = useOnboardingStore(
    (s) => s.setCustomTradingStyle,
  );
  const nextStep = useOnboardingStore((s) => s.nextStep);
  const markStepCompleted = useOnboardingStore((s) => s.markStepCompleted);

  const isOtherSelected = tradingStyle === "Other";

  const handleSelectStyle = (item: string) => {
    if (item === "Other") {
      if (tradingStyle === "Other") {
        setTradingStyle("");
        setCustomTradingStyle("");
      } else {
        setTradingStyle("Other");
      }
    } else {
      setTradingStyle(item);
      setCustomTradingStyle("");
      markStepCompleted("tradingStyle");
      nextStep();
    }
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2">
        Trading style
      </h1>
      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        What trading style are you most interested in?
      </p>

      <motion.div className="max-w-xl mx-auto">
        <div
          role="radiogroup"
          className="grid md:grid-cols-2 grid-cols-1 gap-3 w-full mb-6"
        >
          {TRADING_STYLES.map((item) => {
            const isSelected = tradingStyle === item;
            return (
              <OptionButton
                key={item}
                label={item}
                isSelected={isSelected}
                onClick={() => handleSelectStyle(item)}
                isOther={item === "Other"}
                role="radio"
              />
            );
          })}
        </div>

        {isOtherSelected && (
          <div className="relative w-full mb-6">
            <input
              type="text"
              placeholder="Please specify your trading style..."
              value={customTradingStyle}
              onChange={(e) => setCustomTradingStyle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && customTradingStyle.trim().length > 0) {
                  e.preventDefault();
                  markStepCompleted("tradingStyle");
                  nextStep();
                }
              }}
              className="w-full px-4 py-2.5 bg-[#11141a] text-white placeholder-[#6b7280] rounded-[10px] border border-[#242933] focus:outline-none focus:border-[#3d7bff] focus:ring-1 focus:ring-[#3d7bff]/50 text-sm font-normal transition-colors"
            />
          </div>
        )}

        {isOtherSelected && (
          <div>
            <OnboardingContinueButton />
          </div>
        )}
      </motion.div>
    </div>
  );
}

/** Step 3 — referral / discovery sources. */
export function ReferralSourcesScreen() {
  const referralSources = useOnboardingStore((s) => s.referralSources);
  const toggleReferralSource = useOnboardingStore(
    (s) => s.toggleReferralSource,
  );

  const MAIN_SOURCES = [
    {
      name: "Google",
      icon: <Search className="md:size-5 size-4" strokeWidth={2.25} />,
    },
    { name: "Bing", icon: <BsBing className="md:size-5 size-4" /> },
    { name: "ChatGPT", icon: <SiOpenai className="md:size-5 size-4" /> },
    { name: "Gemini", icon: <SiGooglegemini className="md:size-5 size-4" /> },
    { name: "Claude", icon: <RiClaudeFill className="md:size-5 size-4" /> },
    { name: "Yahoo", icon: <FaYahoo className="md:size-5 size-4" /> },
    { name: "Medium", icon: <PiMediumLogo className="md:size-5 size-4" /> },
    { name: "YouTube", icon: <FiYoutube className="md:size-5 size-4" /> },
    {
      name: "Yandex",
      icon: (
        <img
          src="/images/onboarding/yandex.ico"
          alt="Yandex"
          width={18}
          height={18}
          className="md:size-4.5 size-3.5 object-contain brightness-0 invert opacity-85"
        />
      ),
    },
    { name: "Reddit", icon: <FaRedditAlien className="md:size-5 size-4" /> },
  ];

  const OTHER_SOURCES = [
    { name: "DuckDuckGo", icon: <SiDuckduckgo className="md:size-5 size-4" /> },
    { name: "LinkedIn", icon: <FiLinkedin className="md:size-5 size-4" /> },
    { name: "Telegram", icon: <RiTelegram2Line className="md:size-5 size-4" /> },
    { name: "Discord", icon: <RiDiscordFill className="md:size-5 size-4" /> },
    { name: "Facebook", icon: <FiFacebook className="md:size-5 size-4" /> },
    { name: "Instagram", icon: <FaInstagram className="md:size-5 size-4" /> },
    { name: "X / Twitter", icon: <FaXTwitter className="md:size-5 size-4" /> },
    {
      name: "Friend Recommendation",
      icon: <Users className="md:size-5 size-4" strokeWidth={2} />,
    },
    { name: "Google AI", icon: <RiAiGenerate className="md:size-5 size-4" /> },
  ];

  const hasOtherSelected = OTHER_SOURCES.some((item) =>
    referralSources.includes(item.name),
  );
  const [isOtherExpanded, setIsOtherExpanded] = useState(hasOtherSelected);

  return (
    <div className="w-full">
      <h1 className="text-2xl sm:text-[30px] font-bold text-white tracking-[-0.02em] leading-tight text-center mb-2">
        How did you hear about PineGen AI?
      </h1>
      <p className="text-[13.5px] sm:text-[14px] text-[#9ca3af] text-center mb-8 max-w-md mx-auto leading-relaxed">
        This helps us understand where traders are discovering PineGen AI.
      </p>

      <motion.div className="max-w-2xl mx-auto">
        <div role="group" className="grid grid-cols-2 gap-2.5 mb-3">
          {MAIN_SOURCES.map((item) => {
            const isSelected = referralSources.includes(item.name);
            return (
              <CardOptionButton
                key={item.name}
                label={item.name}
                icon={item.icon}
                isSelected={isSelected}
                onClick={() => toggleReferralSource(item.name)}
                role="checkbox"
              />
            );
          })}
        </div>

        {/* The Full-Width "Other" Expandable Button */}
        <button
          type="button"
          aria-expanded={isOtherExpanded}
          onClick={() => setIsOtherExpanded(!isOtherExpanded)}
          className={`w-full flex items-center justify-between p-3 sm:p-3.5 rounded-[12px] cursor-pointer relative border border-dashed transition-all duration-150 mb-3 select-none ${
            isOtherExpanded
              ? "shadow-[0_0_15px_rgba(61,123,255,0.18)] bg-[#182338] border-[#3d7bff] text-white"
              : "bg-[#15191f] border-[#242933] text-[#c9cdd4] hover:bg-[#181e27] hover:border-[#363d4d] hover:text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center size-9 sm:size-10 transition-colors shrink-0 rounded-[10px] border ${
                isOtherExpanded
                  ? "bg-[#1e2d4f] border-[#3d7bff]/50 text-[#7ab0ff]"
                  : "bg-[#11141a] border-[#1f2533] text-[#8e95a2]"
              }`}
            >
              <Sparkles className="md:size-5 size-4" strokeWidth={2} />
            </div>
            <div
              className={`text-[13px] sm:text-[14px] font-medium ${
                isOtherExpanded ? "text-white" : "text-[#c9cdd4]"
              }`}
            >
              Other sources
            </div>
          </div>

          <div className="flex-shrink-0 ml-4 flex items-center gap-3">
            {hasOtherSelected ? (
              <div className="size-5 flex items-center justify-center border border-[#3d7bff] bg-[#3d7bff] rounded-[5px]">
                <Check strokeWidth={2.5} className="size-3 text-white" />
              </div>
            ) : (
              <div className="size-5 border border-[#363d4d] bg-[#0c0f15] rounded-[5px]" />
            )}
            {isOtherExpanded ? (
              <ChevronUp className="size-4 text-[#8e95a2]" />
            ) : (
              <ChevronDown className="size-4 text-[#8e95a2]" />
            )}
          </div>
        </button>

        {/* Sub-menu ("SELECT FROM OTHER SOURCES") */}
        <AnimatePresence>
          {isOtherExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              aria-hidden={!isOtherExpanded}
              className="overflow-hidden mb-6"
            >
              <div className="bg-[#11141a] border border-[#1f2533] rounded-[14px] p-4 sm:p-5">
                <div className="text-[#7c828f] text-[11px] font-mono uppercase tracking-wider mb-3">
                  Select from other sources
                </div>
                <div role="group" className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {OTHER_SOURCES.map((item) => {
                    const isSelected = referralSources.includes(item.name);
                    return (
                      <button
                        key={item.name}
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        onClick={() => toggleReferralSource(item.name)}
                        className={`flex flex-col items-center justify-center gap-2 p-3 min-h-[84px] rounded-[10px] border transition-all duration-150 cursor-pointer select-none ${
                          isSelected
                            ? "bg-[#182338] border-[#3d7bff] text-white shadow-[0_0_12px_rgba(61,123,255,0.2)]"
                            : "bg-[#15191f] border-[#242933] text-[#c9cdd4] hover:bg-[#181e27] hover:border-[#363d4d] hover:text-white"
                        }`}
                      >
                        <div
                          className={`flex items-center justify-center size-7 sm:size-8 transition-colors shrink-0 rounded-[8px] border ${
                            isSelected
                              ? "bg-[#1e2d4f] border-[#3d7bff]/50 text-[#7ab0ff]"
                              : "bg-[#11141a] border-[#1f2533] text-[#8e95a2]"
                          }`}
                        >
                          {item.icon}
                        </div>
                        <span className="text-[11.5px] sm:text-xs font-medium text-center leading-tight truncate w-full px-1">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8">
          <OnboardingContinueButton />
        </div>
      </motion.div>
    </div>
  );
}

/** Helper component to render active onboarding screen based on store step */
export function OnboardingScreens({ step: stepProp }: { step?: number } = {}) {
  const storeStep = useOnboardingStore((s) => s.step);
  const step = stepProp ?? storeStep;

  useOnboardingTracker(step);

  return (
    <>
      {step === 0 && <ReferralSourcesScreen />}
      {step === 1 && <MarketsScreen />}
      {step === 2 && <TradingStyleScreen />}
      {step === 3 && <TradingExperienceScreen />}
      {step === 4 && <PineScriptExperienceScreen />}
      {step === 5 && <GoalsScreen />}
    </>
  );
}
