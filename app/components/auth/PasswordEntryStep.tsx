"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff, FiArrowLeft } from "react-icons/fi";
import { ArrowRight, CircleAlert } from "lucide-react";

interface PasswordEntryStepProps {
  email: string;
  password: string;
  setPassword: (password: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  onForgotPassword?: () => void;
  isLoading: boolean;
  isSendingEmail?: boolean;
  error: string;
  needsVerification?: boolean;
  onResendVerification?: () => void;
  resendingVerification?: boolean;
  resendSuccess?: boolean;
}

const PasswordEntryStep: React.FC<PasswordEntryStepProps> = ({
  email,
  password,
  setPassword,
  onSubmit,
  onBack,
  onForgotPassword,
  isLoading,
  isSendingEmail,
  error,
  needsVerification,
  onResendVerification,
  resendingVerification,
  resendSuccess,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim()) {
      onSubmit();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      {/* Back Button */}
      <button
        onClick={onBack}
        className="mb-4 flex items-center gap-2 text-white/80 hover:text-white transition-colors"
      >
        <FiArrowLeft className="w-5 h-5" />
        <span className="text-sm">Back</span>
      </button>

      {/* Title */}
      <h1 className="text-[20px] sm:text-[22px] font-bold text-left text-[#f3f4f6] mb-1">
        Welcome back
      </h1>
      <p className="text-[#9ca3af] text-xs sm:text-[14px] mb-5 text-left">
        Enter your password to access your account
      </p>


      {/* Verification Message */}
      {needsVerification && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 bg-blue-500/20 border border-blue-400/30 rounded-[10px] p-3.5"
        >
          <div className="text-blue-300 text-xs sm:text-sm">
            <p className="font-medium mb-1.5">Email Verification Required</p>
            <p className="text-blue-200/80 text-xs">
              Please verify your email address to continue. Check your inbox for
              the verification link.
            </p>
            {onResendVerification && (
              <div className="mt-2.5">
                {resendSuccess ? (
                  <span className="text-green-400 text-xs">
                    ✓ Verification email sent successfully!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onResendVerification}
                    disabled={resendingVerification}
                    className="text-[#4d88ff] hover:underline text-xs disabled:opacity-50"
                  >
                    {resendingVerification
                      ? "Sending..."
                      : "Resend verification email"}
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Email Display */}
      <div className="mb-4 relative bg-[#111318] border border-[#22252d] rounded-[10px] px-4 h-[48px] sm:h-[50px] flex items-center">
        <span className="text-white/80 text-[16px] truncate">
          {email}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setIsPasswordFocused(true)}
            onBlur={() => setIsPasswordFocused(false)}
            placeholder="Password"
            autoComplete="current-password"
            className={`bg-[#111318] border rounded-[10px] w-full h-[48px] sm:h-[50px] text-white text-[16px] px-4 pr-11 transition-colors outline-none placeholder:text-[#5e6470] ${
              error
                ? "border-red-500"
                : "border-[#22252d] focus:border-[#3d7bff]"
            }`}
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors p-1 z-10"
          >
            {showPassword ? (
              <FiEyeOff className="w-5 h-5" />
            ) : (
              <FiEye className="w-5 h-5" />
            )}
          </button>
        </div>
        {/* Error Message - Display below input field */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2"
          >
            <CircleAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
            <span className="text-red-500 text-xs sm:text-sm">{error}</span>
          </motion.div>
        )}

        {/* Forgot Password Link */}
        {onForgotPassword && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onForgotPassword}
              disabled={isSendingEmail || isLoading}
              className="text-[#4d88ff] hover:underline text-xs sm:text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSendingEmail ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-[#4d88ff]/30 border-t-[#4d88ff] rounded-full animate-spin"></div>
                  <span>Sending email...</span>
                </>
              ) : (
                "Forgot Password?"
              )}
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !password.trim()}
          className="w-full h-[48px] sm:h-[50px] px-5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-[15px] sm:text-[16px] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Logging in...</span>
            </>
          ) : (
            <>
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
};

export default PasswordEntryStep;

