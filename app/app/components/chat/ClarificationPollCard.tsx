"use client";
import React from "react";
import { motion } from "framer-motion";
import { Info, ChevronRight } from "lucide-react";

interface ClarificationPollCardProps {
  question: string;
  options: string[];
  disabled?: boolean;
  selectedOption?: string | null;
  onSelect?: (option: string) => void;
}

export const ClarificationPollCard: React.FC<ClarificationPollCardProps> = ({
  question,
  options,
  disabled = false,
  selectedOption = null,
  onSelect,
}) => {
  const [localDisabled, setLocalDisabled] = React.useState(false);
  const [localSelectedOption, setLocalSelectedOption] = React.useState<string | null>(
    selectedOption,
  );

  React.useEffect(() => {
    if (selectedOption) {
      setLocalSelectedOption(selectedOption);
    }
  }, [selectedOption]);

  const handleSelect = (option: string) => {
    if (disabled || localDisabled) return;
    setLocalDisabled(true);
    setLocalSelectedOption(option);
    if (onSelect) {
      onSelect(option);
    }
  };

  const isDisabled = disabled || localDisabled;

  return (
    <motion.div
      className="flex justify-start mb-6"
      layout
      initial={{ opacity: 0, x: -30, y: 20, scale: 0.92 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      transition={{
        duration: 0.5,
        ease: [0.34, 1.56, 0.64, 1],
        opacity: { duration: 0.4 },
      }}
    >
      <motion.div
        className="w-full max-w-3xl py-2"
        layout
        initial={{ scale: 0.92 }}
        animate={{ scale: 1 }}
        transition={{
          duration: 0.45,
          ease: [0.34, 1.56, 0.64, 1],
          delay: 0.1,
        }}
      >
        <div className="flex flex-col mb-5">
          <div className="mb-3 flex items-center w-fit gap-2 px-3.5 py-1.5 rounded-[20px] bg-[rgba(53,65,237,0.10)] border-[0.707px] border-[rgba(53,65,237,0.20)]">
            <Info size={14} className="text-[#6B7DF0]" />
            <span className="text-xs font-medium text-[#6B7DF0]">
              Choose an action
            </span>
          </div>
          <span className="text-base font-medium text-white leading-relaxed">
            {question || "What would you like to do with this code ?"}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {options.map((option, index) => {
            const isSelected = localSelectedOption === option;
            const isNotSelectedButDisabled = isDisabled && !isSelected;

            return (
              <button
                key={index}
                onClick={() => handleSelect(option)}
                disabled={isDisabled}
                className={`w-full max-w-[580px] flex items-center justify-between text-left rounded-[12px] px-5 py-3.5 text-sm font-medium transition-all duration-200 ${
                  isSelected
                    ? "text-white"
                    : isNotSelectedButDisabled
                      ? "bg-[#1F1F1F] border border-white/5 text-gray-500 cursor-not-allowed opacity-60"
                      : "bg-[#1F1F1F] border border-white/5 text-gray-200 hover:bg-[#333333] hover:border-white/10 hover:text-white hover:-translate-y-0.5 hover:shadow-md"
                }`}
                style={
                  isSelected
                    ? {
                        border: "0.707px solid rgba(53, 65, 237, 0.55)",
                        background: "rgba(53, 65, 237, 0.12)",
                      }
                    : {}
                }
              >
                <span>{option}</span>
                <ChevronRight
                  size={16}
                  className={
                    isSelected
                      ? "text-[#6B7DF0]"
                      : isNotSelectedButDisabled
                        ? "text-gray-600"
                        : "text-gray-500"
                  }
                />
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
};
