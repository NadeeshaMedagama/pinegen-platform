"use client";

import React from "react";
import { motion, type MotionProps } from "framer-motion";
import { useFeedbackInputAnchor } from "./FeedbackInputAnchorContext";
import { getFeedbackAnchorBottom } from "./feedbackInputAnchor";

const STATIC_ANCHOR_CLASSES =
  "absolute left-0 right-0 lg:bottom-[160px] md:bottom-[160px] bottom-[150px] z-[90] w-full max-w-4xl mx-auto px-3 sm:px-4 pointer-events-none";

const DYNAMIC_ANCHOR_CLASSES =
  "absolute left-0 right-0 z-[90] w-full max-w-4xl mx-auto px-3 sm:px-4 pointer-events-none transition-[bottom] duration-200 ease-out";

interface FeedbackAnchoredLayerProps extends MotionProps {
  children: React.ReactNode;
  anchorToInputArea?: boolean;
  className?: string;
}

export function FeedbackAnchoredLayer({
  children,
  anchorToInputArea = false,
  className = "",
  initial = { opacity: 0, y: 12 },
  animate = { opacity: 1, y: 0 },
  exit = { opacity: 0, y: 12 },
  transition = { duration: 0.2 },
  ...rest
}: FeedbackAnchoredLayerProps) {
  const { inputAreaHeight } = useFeedbackInputAnchor();
  const bottom = anchorToInputArea
    ? getFeedbackAnchorBottom(inputAreaHeight)
    : undefined;

  return (
    <motion.div
      initial={initial}
      animate={animate}
      exit={exit}
      transition={transition}
      style={bottom !== undefined ? { bottom } : undefined}
      className={`${anchorToInputArea ? DYNAMIC_ANCHOR_CLASSES : STATIC_ANCHOR_CLASSES} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
