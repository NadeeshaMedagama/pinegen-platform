import React from "react";
import {
  PipelineAnimPreparing,
  PipelineAnimKeywordSearch,
  PipelineAnimRequirementExtraction,
  PipelineAnimChecklistGeneration,
  PipelineAnimCodeGeneration,
  PipelineAnimCodeCompile,
  PipelineAnimValidator,
  PipelineAnimBugFixing,
} from "./PipelineAnimComponents";

export interface PipelineStatusConfig {
  id: string;
  label: string;
  shortLabel: string;
  captions: string[];
  AnimationComponent: React.FC;
  /** Approximate wall-clock ms this stage takes - drives the stage-local progress bar. */
  estimatedDurationMs: number;
}

export const PIPELINE_STATUS_REGISTRY: Record<string, PipelineStatusConfig> = {
  preparing_request: {
    id: "preparing_request",
    label: "Preparing Your Request",
    shortLabel: "Preparing",
    captions: [
      "Reading your prompt",
      "Understanding what you're asking for",
      "Setting up the pipeline",
    ],
    AnimationComponent: PipelineAnimPreparing,
    estimatedDurationMs: 3000,
  },
  keyword_search: {
    id: "keyword_search",
    label: "Searching for Trading Logic",
    shortLabel: "Search",
    captions: [
      "Looking up relevant indicators",
      "Matching keywords to known strategies",
      "Cross-referencing trading logic patterns",
    ],
    AnimationComponent: PipelineAnimKeywordSearch,
    estimatedDurationMs: 820,
  },
  requirement_extraction: {
    id: "requirement_extraction",
    label: "Extracting Requirements",
    shortLabel: "Extraction",
    captions: [
      "Parsing your requirements",
      "Identifying inputs and parameters",
      "Structuring what the script needs to do",
    ],
    AnimationComponent: PipelineAnimRequirementExtraction,
    estimatedDurationMs: 27890,
  },
  checklist_generation: {
    id: "checklist_generation",
    label: "Generating Checklist",
    shortLabel: "Checklist",
    captions: [
      "Defining what 'correct' looks like for this script",
      "Building validation criteria",
      "Preparing checks for compile, logic, and style",
    ],
    AnimationComponent: PipelineAnimChecklistGeneration,
    estimatedDurationMs: 6000,
  },
  code_generation: {
    id: "code_generation",
    label: "Generating Code",
    shortLabel: "Generating",
    captions: [
      "Writing Pine Script v6",
      "Wiring up inputs and plot calls",
      "Assembling strategy logic",
    ],
    AnimationComponent: () => null,
    estimatedDurationMs: 75110,
  },
  code_compile: {
    id: "code_compile",
    label: "Compiling Script",
    shortLabel: "Compiling",
    captions: [
      "Running the compiler",
      "Checking syntax against Pine Script v6",
      "Resolving type and scope errors",
    ],
    AnimationComponent: PipelineAnimCodeCompile,
    estimatedDurationMs: 57340,
  },
  validator: {
    id: "validator",
    label: "Validating Output",
    shortLabel: "Validating",
    captions: [
      "Auditing logic against your requirements",
      "Checking checklist coverage",
      "Flagging anything that needs a second pass",
    ],
    AnimationComponent: () => null,
    estimatedDurationMs: 61580,
  },
  bug_fixing: {
    id: "bug_fixing",
    label: "Fixing Issues",
    shortLabel: "Fixing",
    captions: [
      "Isolating the flagged lines",
      "Applying targeted repairs",
      "Re-checking the patched sections",
    ],
    AnimationComponent: () => null,
    estimatedDurationMs: 67670,
  },
  // Fallback for idle/unknown
  idle: {
    id: "idle",
    label: "Idle",
    shortLabel: "Idle",
    captions: ["Waiting for input"],
    AnimationComponent: () =>
      React.createElement(
        "div",
        {
          className:
            "h-16 w-full flex items-center justify-center text-gray-500 text-sm",
        },
        "Idle",
      ),
    estimatedDurationMs: 1000,
  },
};

/**
 * Maps the backend's GenerationStatus.stage to our abstract status registry keys.
 */
export const mapStageToRegistryId = (
  stage: string,
  isCompiling: boolean,
  isRegenerating: boolean,
): string => {
  if (
    isCompiling &&
    stage !== "validating_requirements" &&
    stage !== "repairing_requirements"
  ) {
    return "code_compile";
  }
  if (isRegenerating) {
    return "bug_fixing";
  }

  switch (stage) {
    case "preparing":
      return "preparing_request";
    case "extracting_keywords":
    case "searching_for_trading_logics":
      return "keyword_search";
    case "extracting_requirements":
      return "requirement_extraction";
    case "generating_checklist":
      return "checklist_generation";
    case "generating":
      return "code_generation";
    case "compiling":
    case "sending_script":
      return "code_compile";
    case "validating_requirements":
    case "analyzing_output":
      return "validator";
    case "repairing_requirements":
    case "fixing_build_errors":
    case "retrying":
    case "regenerating":
      return "bug_fixing";
    default:
      return "idle"; // fallback
  }
};
