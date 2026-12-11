"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { FiMail, FiArrowLeft } from "react-icons/fi";
import { ArrowRight } from "lucide-react";
import {
  SiGmail,
  SiApple,
  SiProtonmail,
  SiAol,
  SiTencentqq,
} from "react-icons/si";
import {
  FaMicrosoft,
  FaYahoo,
} from "react-icons/fa";
import emailProvidersConfig from "@/app/data/emailProviders.json";

interface CheckInboxForgotPasswordStepProps {
  email: string;
  onResendEmail: () => void;
  onContinue: () => void;
  onBack?: () => void;
  resendingEmail: boolean;
  resendSuccess: boolean;
}

interface EmailProvider {
  name: string;
  url: string;
  icon?: string;
}

// Icon mapping for email providers
const EMAIL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  SiGmail: SiGmail,
  FaMicrosoft: FaMicrosoft,
  FaYahoo: FaYahoo,
  SiApple: SiApple,
  SiProtonmail: SiProtonmail,
  SiAol: SiAol,
  SiTencentqq: SiTencentqq,
};

// Extract providers and custom domains from JSON config
const EMAIL_PROVIDERS: Record<string, EmailProvider> = emailProvidersConfig.providers;
const CUSTOM_DOMAINS: string[] = emailProvidersConfig.customDomains;

const CheckInboxForgotPasswordStep: React.FC<CheckInboxForgotPasswordStepProps> = ({
  email,
  onResendEmail,
  onContinue,
  onBack,
  resendingEmail,
  resendSuccess,
}) => {
  // Extract email domain and determine provider info
  const emailProvider = useMemo(() => {
    const emailDomain = email.split("@")[1]?.toLowerCase();
    
    if (!emailDomain) {
      return {
        buttonText: "Open Your Inbox",
        url: null,
        icon: null,
      };
    }

    // Check if it's a known provider
    const provider = EMAIL_PROVIDERS[emailDomain];
    if (provider) {
      return {
        buttonText: `Open ${provider.name} Inbox`,
        url: provider.url,
        icon: provider.icon || null,
      };
    }

    // Check if it's a custom/company domain
    if (CUSTOM_DOMAINS.includes(emailDomain)) {
      return {
        buttonText: "Open Your Inbox",
        url: `https://${emailDomain}`,
        fallbackUrl: `https://mail.${emailDomain}`,
        icon: null,
      };
    }

    // Unknown domain - fallback behavior
    return {
      buttonText: "Open Your Inbox",
      url: `https://${emailDomain}`,
      fallbackUrl: `https://mail.${emailDomain}`,
      icon: null,
    };
  }, [email]);

  // Get the icon component based on provider
  const getInboxIcon = () => {
    if (emailProvider.icon && EMAIL_ICONS[emailProvider.icon]) {
      const IconComponent = EMAIL_ICONS[emailProvider.icon];
      return <IconComponent className="w-5 h-5 text-white" />;
    }
    // Fallback to default mail icon
    return <FiMail className="w-5 h-5 text-white" />;
  };

  const handleOpenInbox = () => {
    const emailDomain = email.split("@")[1]?.toLowerCase();
    
    if (!emailDomain) {
      return;
    }

    // For known providers, open the mapped URL directly
    const provider = EMAIL_PROVIDERS[emailDomain];
    if (provider) {
      window.open(provider.url, "_blank");
      // Move to next step after opening inbox
      onContinue();
      return;
    }

    // For custom/company domains or unknown domains
    // Use the provider info that was already calculated in useMemo
    const primaryUrl = emailProvider.url || `https://${emailDomain}`;
    const fallbackUrl = emailProvider.fallbackUrl || `https://mail.${emailDomain}`;
    const isCustomDomain = CUSTOM_DOMAINS.includes(emailDomain);
    
    // Try to open primary URL first
    const openedWindow = window.open(primaryUrl, "_blank");
    
    // For custom domains, implement fallback strategy
    if (isCustomDomain && fallbackUrl) {
      // Check if popup was blocked
      if (!openedWindow) {
        // Popup blocked, try fallback URL
        window.open(fallbackUrl, "_blank");
      } else {
        // Primary URL opened successfully
        // For custom domains, we'll also try the fallback URL after a delay
        // This handles cases where the primary URL (https://domain) might not be the inbox
        // and the actual inbox is at mail.domain
        setTimeout(() => {
          window.open(fallbackUrl, "_blank");
        }, 2000);
      }
    }
    
    // Move to next step after opening inbox
    onContinue();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      {/* Back Button */}
      {onBack && (
        <button
          onClick={onBack}
          className="mb-4 flex items-center gap-2 text-white/80 hover:text-white transition-colors"
        >
          <FiArrowLeft className="w-5 h-5" />
          <span className="text-sm">Back</span>
        </button>
      )}

      {/* Title */}
      <h1 className="text-[20px] sm:text-[22px] font-bold text-left text-[#f3f4f6] mb-2">
        Check Your Inbox
      </h1>
      <p className="text-[#9ca3af] text-xs sm:text-[14px] mb-6 text-left leading-relaxed">
        We&apos;ve sent a password reset code to <strong className="text-white">{email}</strong>
      </p>

      {/* Open Inbox Button */}
      <motion.button
        type="button"
        onClick={handleOpenInbox}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="w-full h-[48px] sm:h-[50px] flex items-center justify-center gap-2.5 px-4 rounded-[10px] bg-[#111318] border border-[#22252d] hover:border-[#3d7bff] transition-all duration-200 mb-3.5"
      >
        {getInboxIcon()}
        <span className="text-white font-medium text-[15px] sm:text-[16px]">
          {emailProvider.buttonText}
        </span>
        <ArrowRight className="w-4 h-4 text-white" />
      </motion.button>

      {/* Continue Button (Alternative if user doesn't want to open inbox) */}
      <motion.button
        type="button"
        onClick={onContinue}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="w-full h-[48px] sm:h-[50px] px-5 rounded-[10px] bg-[#3d7bff] hover:bg-[#326ee8] text-white font-semibold text-[15px] sm:text-[16px] transition-colors flex items-center justify-center gap-2 mb-5"
      >
        <span>Continue to OTP</span>
        <ArrowRight className="w-4 h-4" />
      </motion.button>

      {/* Additional Options */}
      <div className="space-y-2.5 text-xs sm:text-[13.5px]">
        <div className="text-[#6e7480] text-center">
          <span>No email in your inbox or spam folder? </span>
          {resendSuccess ? (
            <span className="text-green-400">✓ Email sent successfully!</span>
          ) : (
            <button
              type="button"
              onClick={onResendEmail}
              disabled={resendingEmail}
              className="text-[#4d88ff] hover:underline disabled:opacity-50 transition-colors"
            >
              {resendingEmail ? "Sending..." : "Resend email"}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default CheckInboxForgotPasswordStep;

