"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CircleAlert } from "lucide-react";

interface EmailEntryStepProps {
  email: string;
  setEmail: (email: string) => void;
  onSubmit: () => void;
  /** Embedded GIS button from parent */
  googleSignIn?: React.ReactNode;
  isCheckingEmail: boolean;
  isGoogleLoading: boolean;
  error: string;
}

const EmailEntryStep: React.FC<EmailEntryStepProps> = ({
  email,
  setEmail,
  onSubmit,
  googleSignIn,
  isCheckingEmail,
  isGoogleLoading,
  error,
}) => {
  const [emailError, setEmailError] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const formBusy = isCheckingEmail || isGoogleLoading;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const validateEmail = (emailValue: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailValue.trim()) {
      setEmailError("Email is required");
      return false;
    }
    if (!emailRegex.test(emailValue.trim())) {
      setEmailError("Email is not valid");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    if (emailError) {
      validateEmail(value);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateEmail(email)) {
      onSubmit();
    }
  };

  const handleLoginLinkClick = () => {
    if (email.trim() && validateEmail(email)) {
      onSubmit();
      return;
    }
    emailInputRef.current?.focus();
  };

  return (
    <motion.div
      initial={isMounted ? { opacity: 0, y: 12 } : undefined}
      animate={isMounted ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
      exit={isMounted ? { opacity: 0, y: -12 } : undefined}
      transition={isMounted ? { duration: 0.25 } : { duration: 0 }}
      className="w-full"
    >
      {/* Title */}
      <h2 className="text-[20px] sm:text-[22px] font-bold text-left text-[#f3f4f6] mb-5 tracking-[-0.015em]">
        Create your free account
      </h2>

      <div className="w-full min-w-0 overflow-visible">
        {googleSignIn ?? null}
      </div>

      {/* Divider */}
      <div className="relative my-4 sm:my-5 flex items-center">
        <div className="flex-grow border-t border-[#22252d]" />
        <span className="mx-3.5 flex-shrink text-[13px] sm:text-[14px] text-[#5e6470]">
          or
        </span>
        <div className="flex-grow border-t border-[#22252d]" />
      </div>

      {isCheckingEmail ? (
        <div
          className="space-y-4"
          role="status"
          aria-live="polite"
          aria-label="Checking account"
        >
          <div className="h-[48px] sm:h-[50px] rounded-[10px] bg-[#111318] border border-[#22252d] animate-pulse" />
          <div className="h-[48px] sm:h-[50px] rounded-[10px] bg-[#3d7bff]/40 animate-pulse" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <input
            ref={emailInputRef}
            type="text"
            value={email}
            onChange={handleEmailChange}
            onBlur={() => {
              if (email.trim()) validateEmail(email);
            }}
            placeholder="Email address"
            autoComplete="email"
            className={`bg-[#111318] border rounded-[10px] w-full h-[48px] sm:h-[50px] text-white text-[16px] px-4 transition-colors outline-none placeholder:text-[#5e6470] ${emailError || error
              ? "border-red-500"
              : "border-[#22252d] focus:border-[#3d7bff]"
              }`}
            disabled={formBusy}
          />
          {(error || emailError) && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-[10px] p-3"
            >
              <CircleAlert className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <span className="text-red-500 text-xs sm:text-sm leading-relaxed">
                {error || emailError}
              </span>
            </motion.div>
          )}

          <button
            type="submit"
            disabled={formBusy}
            className="w-full h-[48px] sm:h-[50px] px-5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-[15px] sm:text-[16px] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
          >
            Sign up and build my idea
          </button>
        </form>
      )}


    </motion.div>
  );
};

export default EmailEntryStep;
