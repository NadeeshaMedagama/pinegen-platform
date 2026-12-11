import React from "react";
import type { FeaturesSectionItem } from "@/lib/cms/types";
import { RealTimeValidationSection } from "./sections/RealTimeValidationSection";
import { IterativeRefinementSection } from "./sections/IterativeRefinementSection";
import { ChatContinuationSection } from "./sections/ChatContinuationSection";
import { ThreadManagementSection } from "./sections/ThreadManagementSection";
import { LivePreviewSection } from "./sections/LivePreviewSection";
import { BacktestingSummarySection } from "./sections/BacktestingSummarySection";
import { CodeExplanationSection } from "./sections/CodeExplanationSection";
import { PromptBuilderSection } from "./sections/PromptBuilderSection";
import { UserFriendlySection } from "./sections/UserFriendlySection";
import { InstantCodeGenerationSection } from "./sections/InstantCodeGenerationSection";
import { DefaultFeatureSection } from "./sections/DefaultFeatureSection";

interface FeatureSectionProps {
  section: FeaturesSectionItem;
}

export function FeatureSection({ section }: FeatureSectionProps) {
  const isRealTimeSection = section.id === "real-time-code-compilation-and-validation";
  const isIterativeSection = section.id === "iterative-refinement";
  const isChatContinuationSection = section.id === "chat-continuation-memory" || section.title?.includes("Chat Continuation");
  const isThreadManagementSection = section.id === "thread-management" || section.title?.includes("Thread Management");
  const isLivePreviewSection = section.id === "live-preview-chart" || section.title?.includes("Live Preview");
  const isBacktestingSection = section.id === "backtesting-summary" || section.title?.includes("Backtesting");
  const isCodeExplanationSection = section.id === "code-explanation" || section.title?.includes("Code Explanation");
  const isPromptBuilderSection = section.id === "prompt-builder" || section.title?.includes("Prompt Builder");
  const isUserFriendlySection = section.id === "user-friendly-and-ease-to-use" || section.title?.includes("User-friendly");
  const isInstantCodeGenerationSection = section.id === "instant-code-generation";

  if (isRealTimeSection) return <RealTimeValidationSection section={section} />;
  if (isIterativeSection) return <IterativeRefinementSection section={section} />;
  if (isChatContinuationSection) return <ChatContinuationSection section={section} />;
  if (isThreadManagementSection) return <ThreadManagementSection section={section} />;
  if (isLivePreviewSection) return <LivePreviewSection section={section} />;
  if (isBacktestingSection) return <BacktestingSummarySection section={section} />;
  if (isCodeExplanationSection) return <CodeExplanationSection section={section} />;
  if (isPromptBuilderSection) return <PromptBuilderSection section={section} />;
  if (isUserFriendlySection) return <UserFriendlySection section={section} />;
  if (isInstantCodeGenerationSection) return <InstantCodeGenerationSection section={section} />;
  
  return <DefaultFeatureSection section={section} />;
}
