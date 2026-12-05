"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff, FiArrowLeft } from "react-icons/fi";
import { ArrowRight, CircleAlert } from "lucide-react";

interface SignupStepProps {
  email: string;
  password: string;
  setPassword: (password: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  onEditEmail: () => void;
  isLoading: boolean;
  error: string;
}

interface PasswordRequirement {
  label: string;
  met: boolean;
  required: boolean;
}

const SignupStep: React.FC<SignupStepProps> = ({
  email,
  password,
  setPassword,
  onSubmit,
  onBack,
  onEditEmail,
  isLoading,
  error,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [requirements, setRequirements] = useState<PasswordRequirement[]>([]);

  useEffect(() => {
    const checkRequirements = () => {
      const reqs: PasswordRequirement[] = [
        {
          label: "Minimum: 8 characters",
          met: password.length >= 8,
          required: true,
        },
        {
          label: "Maximum: 128 characters",
          met: password.length <= 128,
          required: true,
        },
      ];

      const hasLower = /[a-z]/.test(password);
      const hasUpper = /[A-Z]/.test(password);
      const hasNumber = /[0-9]/.test(password);
      const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);

      const typeCount = [hasLower, hasUpper, hasNumber, hasSpecial].filter(
        Boolean
      ).length;

      reqs.push({
        label: "At least 3 of the following:",
        met: typeCount >= 3,
        required: false,
      });
      reqs.push({
        label: "Lower case letters (a-z)",
        met: hasLower,
        required: false,
      });
      reqs.push({
        label: "Upper case letters (A-Z)",
        met: hasUpper,
        required: false,
      });
      reqs.push({
        label: "Numbers (0-9)",
        met: hasNumber,
        required: false,
      });
      reqs.push({
        label: "Special characters (e.g. !@#$%^&*)",
        met: hasSpecial,
        required: false,
      });

      setRequirements(reqs);
    };

    checkRequirements();
  }, [password]);


  const isPasswordValid = () => {
    const minMet = password.length >= 8;
    const maxMet = password.length <= 128;
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const typeCount = [hasLower, hasUpper, hasNumber, hasSpecial].filter(
      Boolean
    ).length;
    const typesMet = typeCount >= 3;

    return minMet && maxMet && typesMet;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPasswordValid()) {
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
        Create a Password
      </h1>
      <p className="text-[#9ca3af] text-xs sm:text-[14px] mb-5 text-left">
        You will use this password to log in to PineGen AI
      </p>


      <form 
        onSubmit={handleSubmit} 
        noValidate 
        className="space-y-4"
        method="post"
      >
        {/* Email Input - Required for browser password manager detection */}
        <div className="mb-3 relative">
          <div className="relative bg-[#111318] border border-[#22252d] rounded-[10px] px-4 h-[48px] sm:h-[50px] flex items-center">
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              readOnly
              autoComplete="username"
              onFocus={() => setIsEmailFocused(true)}
              onBlur={() => setIsEmailFocused(false)}
              className="w-full bg-transparent text-white/80 text-[16px] pr-14 outline-none"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={onEditEmail}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#4d88ff] hover:underline text-xs sm:text-sm font-medium transition-colors"
            >
              Edit
            </button>
          </div>
        </div>

        {/* Password Input */}
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            id="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setIsPasswordFocused(true)}
            onBlur={() => setIsPasswordFocused(false)}
            placeholder="Password"
            autoComplete="new-password"
            className={`bg-[#111318] border rounded-[10px] w-full h-[48px] sm:h-[50px] text-white text-[16px] px-4 pr-11 transition-colors outline-none placeholder:text-[#5e6470] ${
              password && !isPasswordValid()
                ? "border-red-500"
                : "border-[#22252d] focus:border-[#3d7bff]"
            }`}
            disabled={isLoading}
            required
          />
          {/* Show/Hide Password Toggle */}
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white transition-colors p-1 z-10"
            title={showPassword ? "Hide password" : "Show password"}
            tabIndex={-1}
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

        {/* Password Requirements */}
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="bg-[#111318] border border-[#22252d] rounded-[10px] p-4 space-y-2"
        >
          <p className="text-white text-xs sm:text-sm font-medium mb-2">
            Your password must contain:
          </p>
          <ul className="space-y-1">
            {/* Minimum requirement */}
            <li
              className={`text-xs sm:text-sm flex items-center gap-2 ${
                requirements[0]?.met ? "text-white/80" : "text-red-500"
              }`}
            >
              {requirements[0]?.met ? (
                <span className="text-white/60">•</span>
              ) : (
                <span className="text-red-500">×</span>
              )}
              {requirements[0]?.label}
            </li>
            {/* Maximum requirement */}
            <li className="text-white/80 text-xs sm:text-sm flex items-center gap-2">
              <span className="text-white/60">•</span>
              {requirements[1]?.label}
            </li>
            {/* At least 3 of the following */}
            <li className="text-white/80 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="text-white/60">•</span>
                <span>{requirements[2]?.label}</span>
              </div>
              <ul className="ml-4 mt-1 space-y-1">
                {requirements.slice(3).map((subReq, subIndex) => (
                  <li
                    key={subIndex}
                    className={`text-xs sm:text-sm flex items-center gap-2 ${
                      subReq.met ? "text-green-400" : "text-white/80"
                    }`}
                  >
                    {subReq.met ? (
                      <span className="text-green-400">✓</span>
                    ) : (
                      <span className="text-white/60">•</span>
                    )}
                    {subReq.label}
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </motion.div>

        <button
          type="submit"
          disabled={isLoading || !isPasswordValid()}
          className="w-full h-[48px] sm:h-[50px] px-5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-[15px] sm:text-[16px] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Creating account...</span>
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

export default SignupStep;

