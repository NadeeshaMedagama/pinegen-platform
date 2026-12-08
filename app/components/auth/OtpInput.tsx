"use client";

import React, { useRef, useCallback } from "react";

interface OtpInputProps {
  value: string;
  onChange: (otp: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  length?: number;
  id?: string;
  name?: string;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  value = "",
  onChange,
  disabled = false,
  hasError = false,
  length = 6,
  id = "otp",
  name = "otp",
}) => {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Array of digits derived from string value
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const handleDigitChange = useCallback(
    (index: number, digitValue: string) => {
      // Filter out non-numeric characters
      const cleaned = digitValue.replace(/\D/g, "");

      if (cleaned.length > 1) {
        // Multi-character input (e.g. pasted or typed fast)
        const fullCleaned = cleaned.slice(0, length);
        onChange(fullCleaned);
        const focusIdx = Math.min(fullCleaned.length - 1, length - 1);
        inputRefs.current[Math.max(0, focusIdx)]?.focus();
        return;
      }

      // Single digit character
      const char = cleaned.slice(-1);
      const newDigits = [...digits];
      newDigits[index] = char;
      const newOtp = newDigits.join("").slice(0, length);
      onChange(newOtp);

      // Auto-advance focus to next box if character was entered
      if (char && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [digits, length, onChange]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Backspace") {
        if (!digits[index] && index > 0) {
          e.preventDefault();
          const newDigits = [...digits];
          newDigits[index - 1] = "";
          onChange(newDigits.join(""));
          inputRefs.current[index - 1]?.focus();
        }
      } else if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        inputRefs.current[index - 1]?.focus();
      } else if (e.key === "ArrowRight" && index < length - 1) {
        e.preventDefault();
        inputRefs.current[index + 1]?.focus();
      }
    },
    [digits, length, onChange]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pastedText = e.clipboardData
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, length);

      if (pastedText) {
        onChange(pastedText);
        // Move focus to the final populated box (e.g. index 5 for 6-digit code)
        const targetIndex = Math.min(pastedText.length - 1, length - 1);
        const focusIndex = Math.max(0, targetIndex);
        inputRefs.current[focusIndex]?.focus();
      }
    },
    [length, onChange]
  );

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      e.target.select();
    },
    []
  );

  return (
    <div className="w-full">
      {/* Hidden input fallback for password managers and form automated tools */}
      <input type="hidden" id={id} name={name} value={value} />

      <div
        className="grid grid-cols-6 gap-2 sm:gap-3 justify-center items-center w-full max-w-sm mx-auto"
        role="group"
        aria-label="OTP verification code"
      >
        {Array.from({ length }, (_, index) => {
          const isFilled = Boolean(digits[index]);
          return (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={length}
              value={digits[index]}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={handleFocus}
              disabled={disabled}
              aria-label={`Digit ${index + 1} of ${length}`}
              className={`w-full aspect-square max-w-[52px] h-[50px] sm:h-[54px] text-center text-base sm:text-lg font-medium text-white bg-[#1a1a1d] border rounded-xl sm:rounded-2xl transition-all duration-200 outline-none ${
                hasError
                  ? "border-red-500 text-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/30"
                  : isFilled
                  ? "border-[#767EF6] text-white bg-[#22222a]"
                  : "border-[#565869] hover:border-[#767EF6]/50 focus:border-[#767EF6] focus:ring-2 focus:ring-[#767EF6]/30 focus:bg-[#22222a]"
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            />
          );
        })}
      </div>
    </div>
  );
};

export default OtpInput;
