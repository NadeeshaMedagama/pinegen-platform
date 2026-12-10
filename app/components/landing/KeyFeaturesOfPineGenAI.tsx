"use client";

import React, { useState } from "react";

import { LazyMotion, m, domAnimation } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  Code2,
  LineChart,
  Check,
  RefreshCw,
  MessageSquare,
  Layers,
  Sliders,
  Lightbulb,
  Zap,
  Sparkles,
  SquareArrowOutUpRight,
  ZoomIn,
  Smile,
  Target,
} from "lucide-react";
import Image from "next/image";
import { useAuthCheck } from "@/app/lib/authUtils";
import ROUTES from "@/lib/routes";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { useLandingCms } from "@/app/contexts/LandingCmsContext";
import { isGccLandingPath } from "@/app/lib/gccLandingPath";

const ImageZoomModal = dynamic(() => import("./ImageZoomModal"), { ssr: false });

const KeyFeaturesOfPineGenAI: React.FC = () => {
  const t = useTranslations("KeyFeaturesOfPineGenAI");
  const { isAuthenticated } = useAuthCheck();

  const pathname = usePathname();
  const { getLocalizedRoute } = useLocalizedRoute();
  const cms = useLandingCms();
  const isGccLandingPage = isGccLandingPath(pathname);

  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string } | null>(null);

  type FeatureItem = {
    key: string;
    fallback: string;
  };

  type FeatureCTA = {
    translationKey: string;
    fallbackText: string;
    route: string;
  };

  type KeyFeature = {
    title: string;
    fallbackTitle: string;
    label?: string;
    description: string;
    fallbackDescription: string;
    img: string;
    items: FeatureItem[];
    cta?: FeatureCTA;
  };

  // Source-of-truth image order for this section (always hardcoded).
  const hardcodedFeatureImages = [
    "/images/key-features/InstantCodeGeneration.webp",
    "/images/key-features/2.webp",
    "/images/key-features/3.webp",
    "/images/key-features/ChatContinuation.webp",
    "/images/key-features/5.webp",
    "/images/key-features/6.webp",
    "/images/key-features/7.webp",
    "/images/key-features/8.webp",
    "/images/key-features/9.webp",
    "/images/key-features/10.webp",
  ] as const;

  const keyFeatureListDefault = [
    {
      title: "InstantCodeGeneration.title",
      fallbackTitle: "Instant Code Generation",
      label: "Pine Script v6 Ready",
      description: "InstantCodeGeneration.description",
      fallbackDescription:
        "Turn a plain-English trading idea into Pine Script v6... no coding required. Describe your rules, generate validated code, preview it live, and refine through chat.",
      img: "/images/key-features/InstantCodeGeneration.webp",
      items: [
        {
          key: "InstantCodeGeneration.items.item1",
          fallback: "Describe entries, exits, and risk rules in plain English",
        },
        {
          key: "InstantCodeGeneration.items.item2",
          fallback: "Get Pine Script v6 code validated against the TradingView compiler",
        },
        {
          key: "InstantCodeGeneration.items.item3",
          fallback: "Refine your script through chat, no restarting from scratch",
        },
        {
          key: "InstantCodeGeneration.items.item4",
          fallback: "Preview code on a live TradingView chart before moving to your editor",
        },
      ],
    },
    {
      title: "LiveValidation.title",
      fallbackTitle: "Real-Time Code Compilation and Validation",
      label: "TradingView Compiler",
      description: "LiveValidation.description",
      fallbackDescription:
        "PineGen AI checks your Pine Script v6 code against the TradingView compiler as it's generated, not after. This validation-first approach catches syntax issues early, whether you're generating a new strategy.",
      img: "/images/key-features/2.webp",
      items: [
        {
          key: "LiveValidation.items.item1",
          fallback: "Happens during generation, not as cleanup",
        },
        {
          key: "LiveValidation.items.item2",
          fallback: "Works for new code, refinement, and debugging alike",
        },
        {
          key: "LiveValidation.items.item3",
          fallback: "Validated against the TradingView v6 compiler before it's shown to you",
        },
        {
          key: "LiveValidation.items.item4",
          fallback: "Fewer manual fixes between prompt and TradingView-ready script",
        },
      ],
    },
    {
      title: "IterativeRefinement.title",
      fallbackTitle: "Iterative Refinement",
      label: "Conversational Editing",
      description: "IterativeRefinement.description",
      fallbackDescription:
        "PineGen automatically refines code through multiple internal stages of requirement analysis, validation, and error fixing - delivering high-quality, reliable Pine Script v6 output every time.",
      img: "/images/key-features/IterativeRefinement.webp",
      items: [
        {
          key: "IterativeRefinement.items.item1",
          fallback: "Refine user-provided or PineGen-generated code",
        },
        {
          key: "IterativeRefinement.items.item2",
          fallback: "Improve requirements and logic to better match the intended strategy",
        },
        {
          key: "IterativeRefinement.items.item3",
          fallback: "Detect and fix errors across multiple internal refinement stages",
        },
        {
          key: "IterativeRefinement.items.item4",
          fallback: "Ensure clean code structure and full Pine Script v6 compatibility",
        },
      ],
    },
    {
      title: "ChatContinuation.title",
      fallbackTitle: "Chat Continuation Memory",
      label: "Session Context",
      description: "ChatContinuation.description",
      fallbackDescription:
        "PineGen AI remembers the context of your current chat, earlier instructions, generated code, and recent changes - so you can refine, debug, or ask follow-up questions without repeating your full request.",
      img: "/images/key-features/ChatContinuation.webp",

      items: [
        {
          key: "ChatContinuation.items.item1",
          fallback: "Tracks earlier prompts, code, and changes in the same chat",
        },
        {
          key: "ChatContinuation.items.item2",
          fallback: "Ask follow-ups without restating the full strategy",
        },
        {
          key: "ChatContinuation.items.item3",
          fallback: "Supports step-by-step refinement, not just one-off generations",
        },
        {
          key: "ChatContinuation.items.item4",
          fallback: "Useful for simple follow-ups and multi-step debugging alike",
        },
      ],
    },
    {
      title: "ChatThreadManagement.title",
      fallbackTitle: "Thread Management",
      label: "Organized Workspace",
      description: "ChatThreadManagement.description",
      fallbackDescription:
        "PineGen AI organizes your work into separate chat threads, so each strategy, debug session, or experiment gets its own workspace with its own context, instead of mixing everything into one long conversation.",
      img: "/images/key-features/5.webp",
      items: [
        {
          key: "ChatThreadManagement.items.item1",
          fallback: "Each thread keeps its own prompts, code, and context",
        },
        {
          key: "ChatThreadManagement.items.item2",
          fallback: "Rename threads for easier retrieval later",
        },
        {
          key: "ChatThreadManagement.items.item3",
          fallback: "Delete unneeded threads to stay organized",
        },
        {
          key: "ChatThreadManagement.items.item4",
          fallback: "Pairs with Chat Continuation Memory for a focused workspace",
        },
      ],
    },
    {
      title: "LivePreviewChart.title",
      fallbackTitle: "Live Preview Chart",
      label: "Live TradingView Integration",
      description: "LivePreviewChart.description",
      fallbackDescription:
        "PineGen AI shows your generated Pine Script strategy directly on a live TradingView chart, before you copy anything out, faster way to decide if a script is ready or needs refinement.",
      img: "/images/key-features/6.webp",
      items: [
        {
          key: "LivePreviewChart.items.item1",
          fallback: "Output rendered on a real TradingView chart in-app",
        },
        {
          key: "LivePreviewChart.items.item2",
          fallback: "Review behavior visually, not just raw code",
        },
        {
          key: "LivePreviewChart.items.item3",
          fallback: "Spot mismatches before moving to the next step",
        },
        {
          key: "LivePreviewChart.items.item4",
          fallback: "Catch issues early, before copying code out",
        },
      ],
    },
    {
      title: "BacktestingSummary.title",
      fallbackTitle: "Backtesting Summary",
      label: "Performance Analytics",
      description: "BacktestingSummary.description",
      fallbackDescription:
        "PineGen AI shows how your strategy performed with a clear backtesting summary, right inside the platform. Instead of digging through raw output, you can judge strategy quality quickly and know what to refine next.",
      img: "/images/key-features/BacktestingSummary.webp",
      items: [
        {
          key: "BacktestingSummary.items.item1",
          fallback: "Total P&L: overall profit or loss",
        },
        {
          key: "BacktestingSummary.items.item2",
          fallback: "Max Drawdown (Value & %): largest account drop",
        },
        {
          key: "BacktestingSummary.items.item3",
          fallback: "Total Trades & Win Rate: trade frequency and win percentage",
        },
        {
          key: "BacktestingSummary.items.item4",
          fallback: "Profit Factor: gross profit vs. gross loss",
        },
      ],
    },
    {
      title: "CodeExplanation.title",
      fallbackTitle: "Code Explanation",
      label: "Pine Script Learning",
      description: "CodeExplanation.description",
      fallbackDescription:
        "Ask it to explain a full strategy, a specific section, or just the entry and exit logic, and it breaks down what the code is actually doing.",
      img: "/images/key-features/CodeExplanation.webp",
      items: [
        {
          key: "CodeExplanation.items.item1",
          fallback: "Explain the full strategy, a code block, or a specific function",
        },
        {
          key: "CodeExplanation.items.item2",
          fallback: "Plain-language breakdowns of entries, exits, filters, conditions",
        },
        {
          key: "CodeExplanation.items.item3",
          fallback: "Works on generated or existing code you paste in",
        },
        {
          key: "CodeExplanation.items.item4",
          fallback: "Choose a beginner-friendly or more technical explanation",
        },
      ],
    },
    {
      title: "PromptBuilder.title",
      fallbackTitle: "Prompt Builder",
      label: "Guided Prompting",
      description: "PromptBuilder.description",
      fallbackDescription:
        "Fill in entry conditions, exit conditions, indicators, filters, and risk rules in an organized format, then submit for generation: a cleaner starting point that leads to more accurate Pine Script output.",
      img: "/images/key-features/9.webp",

      items: [
        {
          key: "PromptBuilder.items.item1",
          fallback: "Fill in entries, exits, indicators, filters, risk rules",
        },
        {
          key: "PromptBuilder.items.item2",
          fallback: "Skip the guesswork of phrasing a prompt",
        },
        {
          key: "PromptBuilder.items.item3",
          fallback: "Get a more structured starting point for generation",
        },
        {
          key: "PromptBuilder.items.item4",
          fallback: "Especially useful for beginners and no-code users",
        },
      ],
    },
    {
      title: "UserFriendly.title",
      fallbackTitle: "User-friendly and ease to use",
      label: "No Coding Required",
      description: "UserFriendly.description",
      fallbackDescription:
        "From prompt to generation, refinement, explanation, live preview, and backtesting, the interface keeps every step accessible whether you're new to Pine Script or just want a faster workflow.",
      img: "/images/key-features/10.webp",
      items: [
        {
          key: "UserFriendly.items.item1",
          fallback: "No coding required: describe your idea in plain English",
        },
        {
          key: "UserFriendly.items.item2",
          fallback: "Move between generation, refinement, and backtesting easily",
        },
        {
          key: "UserFriendly.items.item3",
          fallback: "Works for beginners and experienced traders alike",
        },
        {
          key: "UserFriendly.items.item4",
          fallback: "Built for improving existing scripts, not just starting fresh",
        },
      ],
    },
  ];

  const keyFeatureList: KeyFeature[] = (() => {
    const list = cms?.features?.length
      ? cms.features.map((f, i) => ({
        title: `__cms_title_${i}`,
        fallbackTitle: f.title,
        description: `__cms_desc_${i}`,
        fallbackDescription: f.description,
        label: f.label ?? keyFeatureListDefault[i]?.label,
        fallbackLabel: keyFeatureListDefault[i]?.label,
        img:
          hardcodedFeatureImages[i] ??
          "/images/key-features/InstantCodeGeneration.webp",
        items: (f.bullets ?? []).map((b, j) => ({
          key: `__cms_bullet_${i}_${j}`,
          fallback: b,
        })),
      })) as KeyFeature[]
      : keyFeatureListDefault;

    if (!isGccLandingPage) return list;

    return list.map((item) => ({
      ...item,
      cta:
        item.cta?.route === ROUTES.APP || item.cta?.route === ROUTES.SIGNUP
          ? item.cta
          : undefined,
    }));
  })();

  // Helper function to get translation with fallback
  const getTranslation = (key: string, fallback: string) => {
    if (!key || key.startsWith("__cms_")) return fallback;
    try {
      const translated = t(key);
      if (
        !translated ||
        translated === key ||
        translated === `KeyFeaturesOfPineGenAI.${key}` ||
        translated.startsWith("KeyFeaturesOfPineGenAI.") ||
        translated.startsWith("EssentialFeatures.")
      ) {
        return fallback;
      }
      return translated;
    } catch {
      return fallback;
    }
  };

  const [activeTab, setActiveTab] = useState(0);

  const featureTabs = [
    { label: "Code Generator", icon: Code2, targetIndex: 0 },
    { label: "Chart Preview", icon: LineChart, targetIndex: 5 },
    { label: "Backtesting", icon: Check, targetIndex: 6 },
    { label: "Iterative Refinement", icon: RefreshCw, targetIndex: 2 },
    { label: "Chat Memory", icon: MessageSquare, targetIndex: 3 },
    { label: "Thread Management", icon: Layers, targetIndex: 4 },
    { label: "Prompt Builder", icon: Sliders, targetIndex: 8 },
    { label: "Code Explanation", icon: Lightbulb, targetIndex: 7 },
    { label: "Live Validation", icon: Zap, targetIndex: 1 },
    { label: "Ease of Use", icon: Smile, targetIndex: 9 },
  ];

  const keyFeaturesTitle =
    cms?.keyFeaturesTitle ??
    getTranslation("title", "PineGen AI Features for TradingView");
  const keyFeaturesTitleHighlight =
    cms?.keyFeaturesTitleHighlight ??
    getTranslation("titleHighlight", "Pine Script");
  const keyFeaturesDescription =
    cms?.keyFeaturesDescription ??
    getTranslation(
      "description",
      "Generate, debug, and backtest TradingView-ready Pine Script strategies with clearer testing support.",
    );

  return (
    <LazyMotion features={domAnimation}>
      <section className="relative w-full flex flex-col items-center justify-center overflow-x-clip bg-[#191919] py-20 md:py-28">
        {/* Main Content Container */}
        <div className="relative z-10 flex h-full w-full max-w-6xl flex-col justify-center px-4 sm:px-6 md:px-8 lg:px-12">
          {/* Title Section */}
          <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-12">
            <m.h2
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-4 sm:mb-5 text-center text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.15]"
            >
              <span className="text-white">
                {keyFeaturesTitle}
              </span>{" "}
              <span className="text-[#767EF6]">
                {keyFeaturesTitleHighlight}
              </span>
            </m.h2>


            <m.p
              initial={{ opacity: 0, y: -15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-neutral-300 text-base sm:text-lg md:text-xl max-w-2xl  mx-auto  whitespace-pre-line leading-relaxed font-normal"
            >
              {keyFeaturesDescription}
            </m.p>
          </div>


          <m.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-5xl mx-auto mb-12 sm:mb-16"
          >
            {keyFeatureList.map((item, index) => {
              const tabConfig = featureTabs[index];
              const tabLabel = tabConfig?.label ?? getTranslation(item.title, item.fallbackTitle);
              const TabIcon = tabConfig?.icon ?? Sparkles;
              const isActive = activeTab === index;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setActiveTab(index);
                    const targetIndex = tabConfig?.targetIndex ?? index;
                    const el = document.getElementById(`feature-card-${targetIndex}`);

                    if (el) {
                      el.scrollIntoView({
                        behavior: "smooth",
                        block: "start",

                      });
                    }
                  }}
                  className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 flex items-center gap-2 cursor-pointer ${isActive
                    ? "bg-[#3843EE] text-white shadow-[0_0_20px_rgba(56,67,238,0.45)] border border-[#4853F5]"
                    : "bg-[#16171B] text-[#9E9EA6] border border-white/10 hover:border-white/20 hover:text-white hover:bg-[#1C1D22]"
                    }`}
                >
                  <TabIcon className={`size-3.5 ${isActive ? "text-white" : "text-[#767EF6]"}`} />
                  <span>{tabLabel}</span>
                </button>
              );
            })}
          </m.div>

          <div className="flex flex-col gap-12 sm:gap-16 pb-20">
            {keyFeatureList.map((item, index) => {
              const featureImage =
                hardcodedFeatureImages[index] ??
                "/images/key-features/InstantCodeGeneration.webp";
              return (
                <m.div
                  id={`feature-card-${index}`}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.6 }}
                  className="sticky top-24 sm:top-28 scroll-mt-32 overflow-hidden rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 lg:p-10 bg-[#121316] border border-white/[0.1] shadow-[0_-12px_40px_rgba(0,0,0,0.85)] transition-all duration-300 hover:border-white/20"
                  key={index}
                >
                  <div className="relative grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12 lg:gap-16 items-center">
                    <div className={`${index % 2 === 0 ? "md:order-1" : "md:order-2"} order-1 flex flex-col justify-center`}>
                      {item?.label && (
                        <div className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full text-xs font-semibold bg-[#3843EE]/15 text-[#767EF6] border border-[#3843EE]/30 mb-4">
                          <span className="text-[#767EF6] text-[10px]">✦</span>
                          <span>{item.label}</span>
                        </div>
                      )}

                      <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
                        {getTranslation(item.title, item.fallbackTitle)}
                      </h3>

                      <p className="mt-4 text-[#9E9EA6] text-sm sm:text-base leading-relaxed">
                        {getTranslation(item.description, item.fallbackDescription)}
                      </p>

                      {item?.cta && (
                        <div className="mt-6 flex items-center justify-start">
                          <Link
                            href={item.cta.route}
                            className="group inline-flex items-center gap-2 rounded-xl border border-[#767EF6]/40 bg-[#767EF6]/10 hover:bg-[#767EF6]/20 px-5 py-2.5 text-sm font-semibold text-[#767EF6] hover:text-white shadow-[0_0_15px_rgba(118,126,246,0.15)] hover:shadow-[0_0_25px_rgba(118,126,246,0.3)] transition-all duration-300"
                          >
                            {getTranslation(item.cta.translationKey, item.cta.fallbackText)}
                            <SquareArrowOutUpRight className="size-4 text-[#767EF6] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </Link>
                        </div>
                      )}
                    </div>

                    <div className={`${index % 2 === 0 ? "md:order-2" : "md:order-1"} order-2 w-full overflow-hidden  rounded-2xl  `} >

                      <Image
                        src={featureImage}
                        alt={`${getTranslation(item.title, item.fallbackTitle)} — PineGen AI screenshot`}
                        width={600}
                        height={450}
                        unoptimized
                        loading="eager"
                        className="h-auto w-full transition-transform duration-500 group-hover/btn:scale-[1.03]"
                        style={{ objectFit: "contain" }}
                      />


                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {item.items.slice(0, 4).map((subItem, subIndex) => {
                      return (
                        <div
                          key={subIndex}
                          className="flex items-start gap-2.5 text-xs  text-[#9E9EA6]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3843EE] mt-1.5 shrink-0" />
                          <span className=" leading-snug  text-[#B5B5BA]">
                            {getTranslation(subItem.key, subItem.fallback)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </m.div>
              );
            })}
          </div>
        </div>


      </section >
    </LazyMotion >
  );
};

export default KeyFeaturesOfPineGenAI;
