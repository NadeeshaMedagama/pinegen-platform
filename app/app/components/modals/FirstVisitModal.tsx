"use client";
import React from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

interface FirstVisitModalProps {
  onClose: () => void;
  onYes: () => void;
  onNo: () => void;
}

export const FirstVisitModal = ({
  onClose,
  onYes,
  onNo,
}: FirstVisitModalProps) => {
  return (
    <motion.div
      className="fixed inset-0 z-[100100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      data-modal="true"
      onClick={onClose}
    >
      <motion.div
        className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl relative text-center"
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
          aria-label="Close"
        >
          <X size={15} />
        </button>

        <div className="flex justify-center mb-4">
          <div className="w-[180px] h-[180px] rounded-2xl bg-[#0c0f15] border border-[#222836] p-3 flex items-center justify-center shadow-inner">
            <img
              src="/images/promptPopup.png"
              alt="Prompt Builder"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <h2 className="text-white text-base sm:text-lg font-bold mb-2">
          Do you need a Prompt Builder?
        </h2>
        <p className="text-[#8e95a2] text-xs sm:text-sm leading-relaxed mb-6 px-1">
          Our Prompt Builder can help you create structured trading strategies
          with predefined indicators, operators, and risk management parameters.
        </p>

        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            onClick={onNo}
            className="flex-1 px-4 py-2.5 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            No, thanks
          </motion.button>
          <motion.button
            type="button"
            onClick={onYes}
            className="flex-1 px-4 py-2.5 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold shadow-sm transition-colors"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            Yes, show me
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
};
