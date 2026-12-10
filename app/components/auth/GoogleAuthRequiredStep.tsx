"use client";

import React from "react";
import { motion } from "framer-motion";

interface GoogleAuthRequiredStepProps {
  googleSignIn?: React.ReactNode;
}

const GoogleAuthRequiredStep: React.FC<GoogleAuthRequiredStepProps> = ({
  googleSignIn,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="w-full py-1"
    >
      <h2 className="text-[20px] sm:text-[22px] leading-tight font-bold text-left text-[#f3f4f6] mb-5">
        Use Google to Continue
      </h2>

      <div className="mb-5 w-full min-w-0 overflow-visible">{googleSignIn ?? null}</div>

      <p className="text-left text-[#9ca3af] text-xs sm:text-[14px] leading-relaxed">
        This account was created with Google. Use the Google button above to
        sign in.
      </p>
    </motion.div>
  );
};

export default GoogleAuthRequiredStep;
