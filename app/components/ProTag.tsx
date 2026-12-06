"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

const PRO_TAG_BG = "#C8CAF4";
const PRO_TAG_TEXT = "#262626";
interface ProTagProps {
  /** Delay in ms before the tag appears (default: 2000) */
  delayMs?: number;
  /** Extra class names for layout (e.g. absolute positioning) */
  className?: string;
}

export function ProTag({ delayMs = 2000, className = "" }: ProTagProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), delayMs);
    return () => clearTimeout(t);
  }, [delayMs]);

  return (
    <motion.span
      className={`inline-flex items-center px-5 py-0.5 font-semibold rounded-full ${className}`}
      style={{
        backgroundColor: PRO_TAG_BG,
        color: PRO_TAG_TEXT,
        fontSize: "12px",
      }}
      initial={{ opacity: 0, y: 4 }}
      animate={{
        opacity: revealed ? 1 : 0,
        y: revealed ? 0 : 4,
      }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      Pro
    </motion.span>
  );
}
