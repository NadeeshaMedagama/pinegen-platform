"use client";
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (model: string) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectedModel,
  onModelChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const models = [
    { id: "standard", label: "Standard" },
    { id: "clarification_poll", label: "Clarification Poll (QA)" },
  ];

  const currentLabel =
    models.find((m) => m.id === selectedModel)?.label || "Standard";

  return (
    <div className="fixed top-[150px] right-4 z-[50]" ref={dropdownRef}>
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 rounded-2xl border border-[#3A3A3A] bg-[#111827]/95 px-4 py-2 shadow-xl backdrop-blur-sm transition-colors hover:bg-[#1F2937]"
        >
          <span className="text-sm font-semibold text-white">
            {currentLabel}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-[#3A3A3A] bg-[#111827]/95 shadow-xl backdrop-blur-sm overflow-hidden"
            >
              <div className="py-1">
                {models.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(model.id);
                      setIsOpen(false);
                    }}
                    className={`block w-full px-4 py-3 text-left text-sm transition-colors ${
                      selectedModel === model.id
                        ? "bg-[#1F2937] text-white font-semibold"
                        : "text-gray-300 hover:bg-[#1F2937] hover:text-white"
                    }`}
                  >
                    {model.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
