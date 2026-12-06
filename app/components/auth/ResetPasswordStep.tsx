"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff, FiArrowLeft } from "react-icons/fi";
import { ArrowRight, CircleAlert } from "lucide-react";
import OtpInput from "./OtpInput";

interface ResetPasswordStepProps {
  email: string;
  password: string;
  setPassword: (password: string) => void;
  otp: string;
  setOtp: (otp: string) => void;
  hasOtpSessionToken: boolean;
  onSubmit: () => void;
  onBack: () => void;
  isLoading: boolean;
  error: string;
}

const ResetPasswordStep: React.FC<ResetPasswordStepProps> = ({
  email,
  password,
  setPassword,
  otp,
  setOtp,
  hasOtpSessionToken,
  onSubmit,
  onBack,
  isLoading,
  error,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() && otp.trim() && hasOtpSessionToken) {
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
        Forgot your password
      </h1>
      <p className="text-[#9ca3af] text-xs sm:text-[14px] mb-5 text-left">
        Enter your OTP and set a new password.
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Email Display */}
        <div className="relative bg-[#111318] border border-[#22252d] rounded-[10px] px-4 h-[48px] sm:h-[50px] flex items-center">
          <span className="text-white/80 text-[16px] truncate">
            {email}
          </span>
        </div>

        {/* OTP Input (6 Squares) */}
        <div className="space-y-1.5">
          <label className="block text-xs sm:text-sm text-[#9ca3af] font-medium">
            OTP Code
          </label>
          <OtpInput
            value={otp}
            onChange={setOtp}
            disabled={isLoading}
            hasError={Boolean(error && !otp)}
          />
        </div>

        {/* Password Input */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setIsPasswordFocused(true)}
            onBlur={() => setIsPasswordFocused(false)}
            placeholder="New Password"
            autoComplete="new-password"
            className={`bg-[#111318] border rounded-[10px] w-full h-[48px] sm:h-[50px] text-white text-[16px] px-4 pr-11 transition-colors outline-none placeholder:text-[#5e6470] ${
              error && !password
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

        {/* Error Message */}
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
        {!hasOtpSessionToken && (
          <span className="text-red-500 text-xs sm:text-sm">
            Missing or invalid OTP session. Please request a new OTP.
          </span>
        )}

        {/* Disclaimer */}
        <p className="text-[#6e7480] text-xs text-center">
          If you do not want to change your password or didn&apos;t request a reset, you can ignore and delete this email
        </p>

        {/* Reset Password Button */}
        <motion.button
          type="submit"
          disabled={isLoading || !password.trim() || !otp.trim() || !hasOtpSessionToken}
          whileHover={!isLoading && password.trim() && otp.trim() && hasOtpSessionToken ? { scale: 1.01 } : {}}
          whileTap={!isLoading && password.trim() && otp.trim() && hasOtpSessionToken ? { scale: 0.99 } : {}}
          className="w-full h-[48px] sm:h-[50px] px-5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-[15px] sm:text-[16px] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Resetting...</span>
            </>
          ) : (
            <>
              <span>Reset Password</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </motion.button>
      </form>
    </motion.div>
  );
};

export default ResetPasswordStep;

