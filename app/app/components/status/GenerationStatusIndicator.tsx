"use client";
import React from "react";
import { motion } from "framer-motion";
import { FiCheck, FiX, FiRefreshCw, FiSend, FiBarChart2, FiSearch, FiList, FiCheckSquare, FiTool } from "react-icons/fi";

interface GenerationStatus {
  stage: string;
  phase: string | null;
  message: string;
  isCompiling: boolean;
  isRegenerating: boolean;
}

interface GenerationStatusIndicatorProps {
  status: GenerationStatus;
  isVisible: boolean;
}

export const GenerationStatusIndicator = ({
  status,
  isVisible,
}: GenerationStatusIndicatorProps) => {
  // Don't show if not visible
  if (!isVisible) return null;

  // Helper function to get default message
  function getDefaultMessage(status: GenerationStatus): string {
    if (status.stage === "preparing") return "Preparing Your Request";
    if (status.stage === "extracting_keywords") return "Extracting Keywords";
    if (status.stage === "extracting_requirements") return "Extracting Requirements";
    if (status.stage === "generating_checklist") return "Generating Checklist";
    if (status.stage === "validating_requirements") return "Validating Requirements";
    if (status.stage === "repairing_requirements") return "Repairing Code Requirements";
    if (status.stage === "fixing_build_errors") return "Fixing Build Errors";
    if (status.stage === "searching_for_trading_logics")
      return "Searching for Trading Logics";
    if (status.stage === "generating") return "Generating...";
    if (status.stage === "sending_script") return "Processing Your Script";
    if (status.stage === "analyzing_output") return "Analyzing Results";
    if (status.stage === "retrying") return "Refining Your Script";
    if (status.stage === "compiling") return "Compiling...";
    if (status.stage === "regenerating") return "Regenerating...";
    if (status.isCompiling) return "Compiling...";
    if (status.isRegenerating) return "Regenerating...";
    if (status.phase === "refining") return "Refining Your Script...";
    // Return empty string only if truly idle
    if (
      status.stage === "idle" &&
      !status.isCompiling &&
      !status.isRegenerating
    )
      return "";
    // For any other active stage, show a default
    return "Processing...";
  }

  // Use a default message if none exists but stage is active
  const displayMessage = status.message || getDefaultMessage(status);

  // Always show if stage is not idle, even if message is empty (will use default)
  // Only hide if truly idle with no active flags
  if (
    status.stage === "idle" &&
    !status.isCompiling &&
    !status.isRegenerating &&
    !displayMessage
  ) {
    return null;
  }

  // If we still don't have a message after defaults, don't show (shouldn't happen)
  if (!displayMessage) return null;

  const getStatusIcon = () => {
    // Handle compile events with specific phases
    if (status.stage === "compiling") {
      switch (status.phase) {
        case "success":
          return <FiCheck className="text-green-500" />;
        case "fail":
          return <FiX className="text-red-500" />;
        case "start":
        default:
          return <FiRefreshCw className="animate-spin" />;
      }
    }

    // Handle regenerate events with specific phases
    if (status.stage === "regenerating") {
      switch (status.phase) {
        case "success":
          return <FiCheck className="text-green-500" />;
        case "fail":
          return <FiX className="text-red-500" />;
        case "recompiling":
          return <FiRefreshCw className="animate-spin" />;
        case "start":
        default:
          return <FiRefreshCw className="animate-spin" />;
      }
    }

    // Handle other stages
    switch (status.stage) {
      case "preparing":
        return <FiRefreshCw className="animate-spin" />;
      case "extracting_keywords":
        return <FiSearch className="animate-pulse" />;
      case "extracting_requirements":
        return <FiList className="animate-pulse" />;
      case "generating_checklist":
        return <FiCheckSquare className="animate-pulse" />;
      case "validating_requirements":
        return <FiCheckSquare className="animate-pulse" />;
      case "repairing_requirements":
        return <FiTool className="animate-pulse" />;
      case "fixing_build_errors":
        return <FiTool className="animate-pulse" />;
      case "searching_for_trading_logics":
        return <FiRefreshCw className="animate-spin" />;
      case "generating":
        return <FiRefreshCw className="animate-spin" />;
      case "compiling":
        return <FiRefreshCw className="animate-spin" />;
      case "sending_script":
        return <FiSend className="animate-pulse" />;
      case "analyzing_output":
        return <FiBarChart2 className="animate-pulse" />;
      case "retrying":
        return <FiRefreshCw className="animate-spin" />;
      default:
        return <FiRefreshCw className="animate-spin" />;
    }
  };

  const getStatusColor = () => {
    // Handle compile events with specific phases
    if (status.stage === "compiling") {
      switch (status.phase) {
        case "success":
          return "text-green-600";
        case "fail":
          return "text-red-600";
        case "start":
        default:
          return "text-blue-600";
      }
    }

    // Handle regenerate events with specific phases
    if (status.stage === "regenerating") {
      switch (status.phase) {
        case "success":
          return "text-green-600";
        case "fail":
          return "text-red-600";
        case "recompiling":
          return "text-orange-600";
        case "start":
        default:
          return "text-orange-600";
      }
    }

    // Handle other stages
    switch (status.stage) {
      case "preparing":
        return "text-blue-600";
      case "extracting_keywords":
        return "text-blue-500";
      case "extracting_requirements":
        return "text-indigo-500";
      case "generating_checklist":
        return "text-indigo-500";
      case "validating_requirements":
        return "text-indigo-500";
      case "repairing_requirements":
        return "text-yellow-600";
      case "fixing_build_errors":
        return "text-yellow-600";
      case "searching_for_trading_logics":
        return "text-blue-600";
      case "generating":
        return "text-blue-600";
      case "sending_script":
        return "text-purple-600";
      case "analyzing_output":
        return "text-indigo-600";
      case "retrying":
        return "text-yellow-600";
      default:
        return "text-blue-600";
    }
  };

  const getBorderColor = () => {
    // Handle compile events with specific phases
    if (status.stage === "compiling") {
      switch (status.phase) {
        case "success":
          return "border-green-500";
        case "fail":
          return "border-red-500";
        default:
          return "border-blue-500";
      }
    }

    // Handle regenerate events with specific phases
    if (status.stage === "regenerating") {
      switch (status.phase) {
        case "success":
          return "border-green-500";
        case "fail":
          return "border-red-500";
        default:
          return "border-orange-500";
      }
    }

    switch (status.stage) {
      case "extracting_keywords":
        return "border-blue-500";
      case "extracting_requirements":
      case "generating_checklist":
      case "validating_requirements":
        return "border-indigo-500";
      case "repairing_requirements":
      case "fixing_build_errors":
        return "border-yellow-500";
      case "sending_script":
        return "border-purple-500";
      case "analyzing_output":
        return "border-indigo-500";
      case "retrying":
        return "border-yellow-500";
      default:
        return "border-blue-500";
    }
  };

  return (
    <motion.div
      className={`flex items-center gap-2 px-4 py-2.5 border border-white bg-white/10 backdrop-blur-sm rounded-2xl mb-2`}
      key={status.stage + status.phase + status.message}
      initial={{ opacity: 0, y: -10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{
        duration: 0.4,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      layout
    >
      <motion.div
        className={`text-sm ${getStatusColor()}`}
        key={status.stage + status.phase}
        initial={{ scale: 0.8, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          duration: 0.5,
          ease: [0.34, 1.56, 0.64, 1],
        }}
      >
        {getStatusIcon()}
      </motion.div>
      <motion.span
        className={`text-sm font-medium ${getStatusColor()}`}
        key={displayMessage || status.stage}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 10 }}
        transition={{
          duration: 0.35,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
      >
        {displayMessage}
      </motion.span>
      {status.isCompiling && (
        <motion.div
          className="ml-auto"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            duration: 0.3,
            ease: [0.34, 1.56, 0.64, 1],
          }}
        >
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </motion.div>
      )}
    </motion.div>
  );
};
