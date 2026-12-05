"use client";
import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiUser, FiBell, FiCreditCard, FiEdit2, FiX, FiPlus } from "react-icons/fi";
import { User, Bell, CreditCard, SquarePen, BookText } from "lucide-react";
import getConfig from "@/app/utils/config";

import { BuyExtraCreditsModal } from "../modals/BuyExtraCreditsModal";
import { getPremiumCreditStatus } from "../../utils/creditHelpers";
import { ModelStatusIndicator } from "../status/ModelStatusIndicator";

export interface SettingsModalProps {
  onClose: () => void;
  handleLogout: () => void;
  userEmail: string;
  initialTab?: string | null;
  setShowPricingModal: (show: boolean) => void;
  onProfileNameUpdate?: (name: string) => void;
  packageType?: string;
  pricing?: {
    proMonthly: number;
    businessMonthly: number;
  };
  baseAICodeGenLimit?: number;
  extraAICodeGenerations?: number;
  numberOfAICodeGenerations?: number;
}

/** Credits / limits in UI: no meaningless trailing zeros (e.g. 50 not 50.00, 1.5 not 1.50). */
function formatCreditAmountDisplay(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const s = value.toFixed(10).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

// Per-request usage: truncate to 4 decimal places (no rounding), always show 4 decimals
const formatCredits = (value: number | string | undefined | null): string => {
  if (value === null || value === undefined || value === "") {
    return "0.0000";
  }

  let numValue: number;
  if (typeof value === "number") {
    numValue = value;
  } else if (typeof value === "string") {
    numValue = parseFloat(value);
    if (isNaN(numValue)) {
      return "0.0000";
    }
  } else {
    return "0.0000";
  }

  if (!isFinite(numValue)) {
    return "0.0000";
  }

  const truncated = Math.floor(numValue * 10000) / 10000;
  return truncated.toFixed(4);
};

export function SettingsModal({
  onClose,
  handleLogout,
  userEmail,
  initialTab,
  setShowPricingModal,
  onProfileNameUpdate,
  packageType = "hobby",
  pricing = { proMonthly: 29, businessMonthly: 99 },
  baseAICodeGenLimit = 0,
  extraAICodeGenerations = 0,
  numberOfAICodeGenerations = 0,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState(initialTab || "profile");
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [showDeleteFeedbackModal, setShowDeleteFeedbackModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteComment, setDeleteComment] = useState("");
  const [isSavingDeleteFeedback, setIsSavingDeleteFeedback] = useState(false);
  const [showBuyCreditsModal, setShowBuyCreditsModal] = useState(false);

  const deleteReasons = [
    "I no longer need PineGen AI",
    "The pricing is too high",
    "I had technical problems",
    "The generated strategies were not good enough",
    "I found another alternative",
    "I’m concerned about privacy or security",
    "Other",
  ];

  const getPlanDisplayName = (rawPlan: string | undefined | null) => {
    const plan = String(rawPlan ?? "hobby").toLowerCase();
    if (plan === "hobby" || plan === "free") return "Basic";
    return plan.charAt(0).toUpperCase() + plan.slice(1);
  };

  // Delete account handler
  const handleDeleteAccount = async () => {
    
    setShowDeleteFeedbackModal(true);
  };

  const getFeedbackSessionId = () => {
    if (typeof window === "undefined") return null;
    const key = "feedback_session_id";
    try {
      const existing = window.localStorage.getItem(key);
      if (existing) return existing;
      const created = crypto.randomUUID();
      window.localStorage.setItem(key, created);
      return created;
    } catch {
      return typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `session-${Date.now()}`;
    }
  };

  const saveDeleteFeedback = async (
    actionType: "SUBMIT" | "SKIP" | "CLOSE",
    decision: "continue" | "delete" | "skip" | "keep" | "dismiss",
  ) => {
    setIsSavingDeleteFeedback(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_email: userEmail || null,
          feedback_type: "ACCOUNT_DELETION",
          action_type: actionType,
          reason: deleteReason || null,
          decision,
          message: deleteComment.trim() || null,
          session_id: getFeedbackSessionId(),
        }),
      });
    } finally {
      setIsSavingDeleteFeedback(false);
    }
  };

  // Confirm delete account
  const confirmDeleteAccount = async () => {
    setIsDeletingAccount(true);

    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      const data = await res.json();

      if (res.ok) {
        document.cookie =
          "auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
        window.location.href = "/";
      } else {
        setIsDeletingAccount(false);
        setShowDeleteAccountModal(false);
        alert(data.error || "Failed to delete account");
      }
    } catch (error) {
      console.error("Error deleting account:", error);
      setIsDeletingAccount(false);
      setShowDeleteAccountModal(false);
      alert("Failed to delete account. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 min-h-[100dvh] z-[100100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden"
      onClick={onClose}
      data-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{
          type: "spring",
          damping: 25,
          stiffness: 300,
          duration: 0.3,
        }}
        className="bg-[#0f1219] rounded-[20px] text-white relative flex flex-row w-full max-w-[920px] max-h-[90dvh] md:h-[620px] border border-[#222836] shadow-2xl shadow-black/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Sidebar */}
        <nav className="flex flex-col w-[70px] md:w-[210px] bg-[#0c0e14] border-r border-[#202634] py-5 px-2 md:px-3 gap-1.5 items-center md:items-stretch justify-between flex-shrink-0">
          <div className="w-full space-y-1.5">
            <div className="hidden md:block px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-1">
              Settings
            </div>

            <button
              onClick={() => setActiveTab("profile")}
              className={`flex items-center justify-center md:justify-start gap-0 md:gap-3 px-3 py-2.5 rounded-[9px] transition-all w-full text-xs font-medium ${
                activeTab === "profile"
                  ? "bg-[#182133] text-[#7ab0ff] border border-[#2d3a54] shadow-sm"
                  : "text-[#8e95a2] hover:text-white hover:bg-[#141822] border border-transparent"
              }`}
              title="Profile"
            >
              <User size={16} />
              <span className="hidden md:inline">Profile</span>
            </button>

            <button
              onClick={() => setActiveTab("subscription")}
              className={`flex items-center justify-center md:justify-start gap-0 md:gap-3 px-3 py-2.5 rounded-[9px] transition-all w-full text-xs font-medium ${
                activeTab === "subscription"
                  ? "bg-[#182133] text-[#7ab0ff] border border-[#2d3a54] shadow-sm"
                  : "text-[#8e95a2] hover:text-white hover:bg-[#141822] border border-transparent"
              }`}
              title="Subscription"
            >
              <CreditCard size={16} />
              <span className="hidden md:inline">Subscription</span>
            </button>

            <button
              onClick={() => setActiveTab("credit-usage")}
              className={`flex items-center justify-center md:justify-start gap-0 md:gap-3 px-3 py-2.5 rounded-[9px] transition-all w-full text-xs font-medium ${
                activeTab === "credit-usage"
                  ? "bg-[#182133] text-[#7ab0ff] border border-[#2d3a54] shadow-sm"
                  : "text-[#8e95a2] hover:text-white hover:bg-[#141822] border border-transparent"
              }`}
              title="Credit Usage"
            >
              <BookText size={16} />
              <span className="hidden md:inline">Credit Usage</span>
            </button>
          </div>

          {/* Logout at bottom */}
          <div className="w-full pt-3 border-t border-[#1a1f2c]">
            <button
              onClick={handleLogout}
              className="flex items-center justify-center md:justify-start gap-0 md:gap-2.5 px-3 py-2 rounded-[9px] text-xs font-medium text-red-400/90 hover:text-red-300 hover:bg-red-500/10 transition-colors w-full"
              title="Log Out"
            >
              <FiX size={15} className="rotate-45" />
              <span className="hidden md:inline">Log out</span>
            </button>
          </div>
        </nav>

        {/* Content Area */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0f1219]">
          <div className="px-6 py-4 md:px-8 md:py-4.5 border-b border-[#202634] bg-[#0c0f15]/50 flex items-center justify-between flex-shrink-0">
            <div>
              <h2 className="text-base md:text-lg font-bold text-white tracking-tight">
                {activeTab === "profile" && "Account & Profile"}
                {activeTab === "subscription" && "Subscription & Limits"}
                {activeTab === "credit-usage" && "Credit Usage History"}
              </h2>
              <p className="text-xs text-[#8e95a2] mt-0.5">
                {activeTab === "profile" && "Manage your account credentials and personal preferences"}
                {activeTab === "subscription" && "View your plan tier, thread quota, and billing status"}
                {activeTab === "credit-usage" && "Track AI code generation credits and per-request activity"}
              </p>
            </div>
            <button
              className="w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              onClick={onClose}
              aria-label="Close settings"
            >
              <FiX size={16} />
            </button>
          </div>

          <div
            className="overflow-y-auto overflow-x-hidden px-5 py-5 md:px-8 md:py-6 flex-1 min-h-0 overscroll-contain"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            {activeTab === "profile" && (
              <ProfileTab
                userEmail={userEmail}
                setShowPricingModal={setShowPricingModal}
                onProfileNameUpdate={onProfileNameUpdate}
                handleDeleteAccount={handleDeleteAccount}
              />
            )}
            {activeTab === "subscription" && (
              <SubscriptionTab
                userEmail={userEmail}
                setShowPricingModal={setShowPricingModal}
                packageType={packageType}
                baseAICodeGenLimit={baseAICodeGenLimit}
                extraAICodeGenerations={extraAICodeGenerations}
                numberOfAICodeGenerations={numberOfAICodeGenerations}
              />
            )}
            {activeTab === "credit-usage" && (
              <CreditUsageTab
                userEmail={userEmail}
                packageType={packageType}
                pricing={pricing}
                baseAICodeGenLimit={baseAICodeGenLimit}
                extraAICodeGenerations={extraAICodeGenerations}
                numberOfAICodeGenerations={numberOfAICodeGenerations}
                setShowBuyCreditsModal={setShowBuyCreditsModal}
                setShowPricingModal={setShowPricingModal}
              />
            )}
          </div>
        </div>
      </motion.div>

      {/* Delete Account Feedback Modal (shown before delete confirmation) */}
      {showDeleteFeedbackModal && (
        <div
          className="fixed inset-0 z-[100102] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          data-modal="true"
          onClick={async (e) => {
            e.stopPropagation();
            await saveDeleteFeedback("CLOSE", "dismiss");
            setShowDeleteFeedbackModal(false);
          }}
        >
          <div
            className="w-full max-w-[540px] rounded-[18px] border border-[#222836] bg-[#0f1219] p-6 text-white max-h-[88vh] overflow-y-auto shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white mb-1.5">
              Before you delete your account
            </h3>
            <p className="text-[#8e95a2] text-xs leading-relaxed mb-5">
              We&apos;re sorry to see you go. If you&apos;d like, tell us what
              made you decide to leave. Your feedback helps us improve PineGen AI.
            </p>

            <div className="space-y-2.5">
              {deleteReasons.map((reason) => {
                const isSelected = deleteReason === reason;
                return (
                  <label
                    key={reason}
                    className="flex items-center gap-3 cursor-pointer select-none px-3 py-2 rounded-[8px] hover:bg-[#141822] transition-colors"
                  >
                    <input
                      type="radio"
                      name="delete-reason"
                      value={reason}
                      checked={isSelected}
                      onChange={() => setDeleteReason(reason)}
                      className="sr-only"
                    />
                    <span
                      className={`relative h-4 w-4 rounded-full border transition-colors flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? "border-[#2563eb] bg-[#2563eb]/20"
                          : "border-[#2d3648] bg-[#0c0f15]"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                      )}
                    </span>
                    <span className="text-xs text-[#d1d5db] leading-snug">
                      {reason}
                    </span>
                  </label>
                );
              })}
            </div>

            <AnimatePresence initial={false}>
              {deleteReason === "Other" ? (
                <motion.div
                  key="delete-feedback-other-textarea"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 16 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs text-[#8e95a2] mb-1.5">
                    Tell us more
                  </label>
                  <textarea
                    value={deleteComment}
                    onChange={(e) => setDeleteComment(e.target.value)}
                    placeholder="Comments (optional)"
                    className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[8px] p-3 text-xs text-white placeholder-[#5e6677] outline-none resize-none min-h-[90px]"
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="mt-6 pt-4 border-t border-[#1f2533] flex items-center justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors disabled:opacity-50"
                disabled={isSavingDeleteFeedback}
                onClick={async () => {
                  await saveDeleteFeedback("SKIP", "skip");
                  setShowDeleteFeedbackModal(false);
                  setShowDeleteAccountModal(true);
                }}
              >
                Skip
              </button>
              <button
                type="button"
                className="px-5 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                disabled={isSavingDeleteFeedback || !deleteReason}
                onClick={async () => {
                  await saveDeleteFeedback("SUBMIT", "continue");
                  setShowDeleteFeedbackModal(false);
                  setShowDeleteAccountModal(true);
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteAccountModal && (
        <div
          className="fixed inset-0 z-[100101] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          data-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setShowDeleteAccountModal(false);
          }}
        >
          <div
            className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl mx-2 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-white text-base font-bold mb-2">
              Delete Account?
            </h2>
            <p className="text-[#8e95a2] text-xs leading-relaxed mb-6">
              Are you sure you want to delete your account? All generated strategies, threads, and credit history will be permanently deleted. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#1f2533]">
              <button
                className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteAccountModal(false);
                }}
                disabled={isDeletingAccount}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded-[8px] bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors disabled:opacity-50"
                onClick={(e) => {
                  e.stopPropagation();
                  confirmDeleteAccount();
                }}
                disabled={isDeletingAccount}
              >
                {isDeletingAccount ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Buy Extra Credits Modal */}
      <BuyExtraCreditsModal
        showModal={showBuyCreditsModal}
        setShowModal={setShowBuyCreditsModal}
        packageType={packageType}
        pricing={pricing}
        onBuyNow={async (credits, amount) => {
          const response = await fetch("/api/auth/checkout-session", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "extra-generations",
              email: userEmail,
              amount,
              generations: credits,
              package: packageType,
              origin: window.location.origin,
              autoRenewal: false,
            }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data?.url) {
            const msg =
              typeof data?.error === "string"
                ? data.error
                : "Failed to start Stripe checkout.";
            throw new Error(msg);
          }
          window.location.assign(data.url as string);
        }}
      />
    </motion.div>
  );
}

// Profile Tab Component
function ProfileTab({
  userEmail,
  setShowPricingModal,
  onProfileNameUpdate,
  handleDeleteAccount,
}) {
  const [profile, setProfile] = useState({
    profileName: "",
    email: "",
    package: "Basic",
  });
  const [loading, setLoading] = useState(true);
  const [receiveEmails, setReceiveEmails] = useState(false);
  const [receiveEmailsSaving, setReceiveEmailsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    async function fetchProfile() {
      setLoading(true);
      try {
        const res = await fetch("/api/auth/user", { method: "GET" });
        if (res.ok) {
          const data = await res.json();
          setProfile({
            profileName: data.user.profileName || "",
            email: data.user.email || userEmail,
            package: data.user.package || "Basic",
          });
        }

        // Keep the "Receive emails on updates" checkbox in sync with unsubscribe state.
        const prefRes = await fetch("/api/email-preferences", {
          method: "GET",
        });
        if (prefRes.ok) {
          const pref = await prefRes.json();
          if (typeof pref?.receiveEmailsOnUpdates === "boolean") {
            setReceiveEmails(pref.receiveEmailsOnUpdates);
          }
        }
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [userEmail]);

  const handleToggleReceiveEmails = async (nextValue: boolean) => {
    const prev = receiveEmails;
    setReceiveEmails(nextValue);
    setReceiveEmailsSaving(true);
    try {
      const res = await fetch("/api/email-preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiveEmailsOnUpdates: nextValue }),
      });
      if (!res.ok) {
        setReceiveEmails(prev);
      }
    } catch {
      setReceiveEmails(prev);
    } finally {
      setReceiveEmailsSaving(false);
    }
  };

  const handleSaveProfileName = async () => {
    try {
      const res = await fetch("/api/auth/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileName: editValue }),
      });
      if (res.ok) {
        setProfile((prev) => ({ ...prev, profileName: editValue }));
        if (onProfileNameUpdate) {
          onProfileNameUpdate(editValue);
        }
        setIsEditing(false);
      }
    } catch (e) {
      console.error("Failed to update profile name", e);
    }
  };

  if (loading) return <div className="text-gray-400">Loading...</div>;

  const displayPlan = (() => {
    const plan = String(profile.package ?? "hobby").toLowerCase();
    if (plan === "hobby" || plan === "free") return "Basic";
    return plan.charAt(0).toUpperCase() + plan.slice(1);
  })();

  return (
    <div className="flex flex-col min-h-full space-y-4 max-w-2xl mx-auto text-left">
      {/* Active Account Badge */}
      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#141822] border border-[#222836] text-xs text-[#8e95a2] w-fit">
        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
        <span>Active Account</span>
      </div>

      {/* Name and Email Card */}
      <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836] space-y-4">
        {/* Name Field */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1f2533]">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-1">
              Display Name
            </div>
            {isEditing ? (
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={handleSaveProfileName}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveProfileName();
                    if (e.key === "Escape") setIsEditing(false);
                  }}
                  autoFocus
                  className="bg-[#0c0f15] text-white px-3 py-1.5 rounded-[8px] border border-[#242b3b] focus:outline-none focus:border-[#3b82f6] text-xs"
                />
                <button
                  onClick={handleSaveProfileName}
                  className="px-3 py-1.5 rounded-[8px] bg-[#2563eb] text-white text-xs font-medium"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-[8px] bg-[#161a22] text-[#8e95a2] text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="text-white text-sm font-medium">
                {profile.profileName || "Not set"}
              </div>
            )}
          </div>
          {!isEditing && (
            <button
              onClick={() => {
                setIsEditing(true);
                setEditValue(profile.profileName);
              }}
              className="text-[#60a5fa] hover:text-[#93c5fd] transition-colors p-1.5 rounded-[7px] hover:bg-[#182030]"
              title="Edit name"
            >
              <SquarePen size={15} />
            </button>
          )}
        </div>

        {/* Email Field */}
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-1">
            Email Address
          </div>
          <div className="text-white text-sm break-all font-medium">
            {profile.email}
          </div>
        </div>
      </div>

      {/* Subscription Tier Card */}
      <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836] flex items-center justify-between">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-1">
            Subscription
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white text-base font-bold tracking-tight">
              {displayPlan}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#182133] border border-[#2d3a54] text-[#7ab0ff]">
              Active
            </span>
          </div>
        </div>
        <button
          onClick={() => setShowPricingModal(true)}
          className="px-4 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-all shadow-sm active:scale-[0.99]"
        >
          Upgrade Plan
        </button>
      </div>

      {/* Notifications Card */}
      <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836]">
        <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#7c828f] mb-2.5">
          Notifications
        </div>
        <label className="flex items-start sm:items-center gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={receiveEmails}
            disabled={receiveEmailsSaving}
            onChange={(e) => handleToggleReceiveEmails(e.target.checked)}
            className="sr-only"
          />
          <span
            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-colors flex-shrink-0 mt-0.5 sm:mt-0 ${
              receiveEmails
                ? "bg-[#2563eb] border-[#2563eb] text-white"
                : "bg-[#0c0f15] border-[#2d3648] hover:border-[#3d4960]"
            }`}
          >
            {receiveEmails && (
              <svg className="w-2.5 h-2.5" viewBox="0 0 12 10" fill="none">
                <path
                  d="M1.5 5.2L4.3 8L10.5 1.8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
          <div className="text-left">
            <div className="text-xs text-white font-medium">
              Receive emails on strategy tips and platform updates
            </div>
            <div className="text-[11px] text-[#7c828f]">
              Occasional release summaries and TradingView features. You can opt out anytime.
            </div>
          </div>
        </label>
      </div>

      {/* Danger Zone Card */}
      <div className="bg-[#141822] rounded-[14px] p-5 border border-red-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-red-400/90 mb-1">
            Danger Zone
          </div>
          <div className="text-xs text-[#8e95a2]">
            Permanently delete your account and all associated strategies and credit history.
          </div>
        </div>
        <button
          onClick={handleDeleteAccount}
          className="px-4 py-2 rounded-[8px] bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold transition-colors flex-shrink-0"
        >
          Delete Account
        </button>
      </div>
    </div>
  );
}

// Subscription Tab Component
function SubscriptionTab({
  userEmail,
  setShowPricingModal,
  packageType,
  baseAICodeGenLimit,
  extraAICodeGenerations,
  numberOfAICodeGenerations,
}: {
  userEmail: string;
  setShowPricingModal: (show: boolean) => void;
  packageType: string;
  baseAICodeGenLimit: number;
  extraAICodeGenerations: number;
  numberOfAICodeGenerations: number;
}) {
  const ENTERPRISE_THREAD_LIMIT_LABEL = "Unlimited";
  const ENTERPRISE_CREDIT_LIMIT = 2500;

  const [usage, setUsage] = useState<{
    threadsUsed: number;
    threadsLimit: number | string;
    numericThreadLimit: number;
    /** Used count against monthly plan quota (not extra-credit pool) */
    creditsUsed: number;
    /** Monthly plan credit cap (Pro 50, Business 500, etc.) */
    creditsBaseLimit: number;
    /** Purchased extra credits still available (server decrements on use) */
    extraCreditsRemaining: number;
    /** Extra credits consumed after purchase (for remaining/total display). */
    extraCreditsSpent: number;
    /** Lifetime purchased extra credits (audit-friendly display) */
    totalExtraCreditsPurchased: number;
    loading: boolean;
    package: string;
    subscriptionId: string | null;
    hasAutoRenewal: boolean;
    cancelAtPeriodEnd: boolean;
    subscriptionCanceled: boolean;
    nextBillDate: string | null;
  }>({
    threadsUsed: 0,
    threadsLimit: 5,
    numericThreadLimit: 5,
    creditsUsed: 0,
    creditsBaseLimit: 50,
    extraCreditsRemaining: 0,
    extraCreditsSpent: 0,
    totalExtraCreditsPurchased: 0,
    loading: true,
    package: "Pro",
    subscriptionId: null,
    hasAutoRenewal: true,
    cancelAtPeriodEnd: false,
    subscriptionCanceled: false,
    nextBillDate: null as string | null,
  });
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showCancelFeedbackModal, setShowCancelFeedbackModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelComment, setCancelComment] = useState("");
  const [isSavingCancelFeedback, setIsSavingCancelFeedback] = useState(false);

  const cancelReasons = [
    "I’m not using it enough",
    "The subscription is too expensive",
    "I only needed it for a short time",
    "I had technical issues",
    "The generated strategies did not meet my expectations",
    "I’m switching to another tool",
    "I don’t understand how to use it fully",
    "Other",
  ];

  const getFeedbackSessionId = () => {
    if (typeof window === "undefined") return null;
    const key = "feedback_session_id";
    try {
      const existing = window.localStorage.getItem(key);
      if (existing) return existing;
      const created = crypto.randomUUID();
      window.localStorage.setItem(key, created);
      return created;
    } catch {
      return typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `session-${Date.now()}`;
    }
  };

  const saveCancelFeedback = async (
    actionType: "SUBMIT" | "SKIP" | "CLOSE",
    decision: "continue" | "skip" | "dismiss",
  ) => {
    setIsSavingCancelFeedback(true);
    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_email: userEmail || null,
          feedback_type: "SUBSCRIPTION_CANCELLATION",
          action_type: actionType,
          reason: cancelReason || null,
          decision,
          message: cancelComment.trim() || null,
          session_id: getFeedbackSessionId(),
        }),
      });
    } finally {
      setIsSavingCancelFeedback(false);
    }
  };

  useEffect(() => {
    async function fetchUsage() {
      if (!userEmail) return;
      try {
        // Use local API (same DB as cancel/upgrade) so subscription flags update immediately.
        const res = await fetch(
          `/api/user-packages?email=${encodeURIComponent(userEmail)}`,
          { cache: "no-store", credentials: "include" },
        );
        if (res.ok) {
          const json = await res.json();
          const pkg = json?.data ?? json ?? null;
          const plan = ((pkg?.package ?? "hobby") as string).toLowerCase();

          const isEnterprise = plan === "enterprise";
          const threadsLimitDisplay = isEnterprise
            ? ENTERPRISE_THREAD_LIMIT_LABEL
            : plan === "hobby"
              ? 1
              : plan === "pro"
                ? 5
                : plan === "business"
                  ? 20
                  : 5;
          const numericThreadLimit = isEnterprise
            ? Number.MAX_SAFE_INTEGER
            : Number(threadsLimitDisplay);
          const creditsLimitDisplay = isEnterprise
            ? ENTERPRISE_CREDIT_LIMIT
            : plan === "hobby"
              ? 5
              : plan === "pro"
                ? 50
                : plan === "business"
                  ? 500
                  : 50;

          const extraRemRaw = Number(pkg?.extraAICodeGenerations ?? 0) || 0;
          const extraSpentRaw =
            Number(pkg?.extraAICodeGenerationsSpent ?? 0) || 0;
          const totalPurchased =
            Number(pkg?.totalExtraCreditsPurchased ?? 0) || 0;
          const extraSpent =
            totalPurchased > 0
              ? Math.max(extraSpentRaw, totalPurchased - extraRemRaw)
              : extraSpentRaw;
          const extraRem = Math.max(0, extraRemRaw);
          const totalCreditsDisplay =
            creditsLimitDisplay +
            (totalPurchased > 0 ? totalPurchased : extraRem);

          setUsage({
            threadsUsed: pkg?.numberOfThreads || 0,
            threadsLimit: threadsLimitDisplay,
            numericThreadLimit,
            creditsUsed: pkg?.numberOfAICodeGenerations || 0,
            creditsBaseLimit: totalCreditsDisplay,
            extraCreditsRemaining: extraRem,
            extraCreditsSpent: extraSpent,
            totalExtraCreditsPurchased: totalPurchased,
            loading: false,
            package:
              plan === "hobby" || plan === "free"
                ? "Basic"
                : plan.charAt(0).toUpperCase() + plan.slice(1),
            subscriptionId: pkg?.subscriptionId || null,
            hasAutoRenewal: !!pkg?.subscriptionId,
            cancelAtPeriodEnd: pkg?.cancelAtPeriodEnd === true,
            subscriptionCanceled: pkg?.subscriptionCanceled === true,
            nextBillDate:
              typeof pkg?.nextBillDate === "string" ? pkg.nextBillDate : null,
          });
        } else {
          setUsage((prev) => ({ ...prev, loading: false }));
        }
      } catch {
        setUsage((prev) => ({ ...prev, loading: false }));
      }
    }
    fetchUsage();
  }, [
    userEmail,
    packageType,
    baseAICodeGenLimit,
    extraAICodeGenerations,
    numberOfAICodeGenerations,
  ]);

  const handleCancelSubscription = async () => {
    
    setCancelLoading(true);
    try {
      const res = await fetch("/api/subscription/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    } catch (error) {
      console.error("Failed to cancel subscription", error);
    }
    setCancelLoading(false);
    setShowCancelModal(false);
  };

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/create-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail,
          returnUrl: `${window.location.origin}${window.location.pathname}`,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error("Portal loading error:", data.error);
        setPortalError(
          data.error || "Failed to load manage subscription portal",
        );
      }
    } catch (error) {
      console.error("Failed to fetch portal:", error);
      setPortalError("Failed to load manage subscription portal");
    } finally {
      setPortalLoading(false);
    }
  };

  if (usage.loading) return <div className="text-gray-400">Loading...</div>;

  const isEnterprisePlan = usage.package === "Enterprise";

  const isCancellationScheduled = usage.cancelAtPeriodEnd === true;
  const isAlreadyCanceled = usage.subscriptionCanceled === true;
  const cancelDisabled =
    cancelLoading || isCancellationScheduled || isAlreadyCanceled;

  return (
    <div className="space-y-5 min-h-full max-w-2xl mx-auto text-left">
      {/* Plan Information & Usage Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Plan Information Box */}
        <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8e95a2] pb-3 mb-4 border-b border-[#1f2533]">
            Plan Information
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[#8e95a2] text-xs">Current Plan</span>
              <span className="text-white font-semibold text-xs px-2.5 py-0.5 rounded-full bg-[#182133] border border-[#2d3a54] text-[#7ab0ff]">
                {usage.package}
              </span>
            </div>
            <button
              onClick={() => {
                setShowPricingModal(true);
              }}
              className="w-full px-4 py-2 rounded-[8px] bg-[#1e2738] border border-[#2d3a54] text-[#7ab0ff] hover:bg-[#253248] text-xs font-medium transition-colors"
            >
              Change Plan
            </button>
          </div>
        </div>

        {/* Usage Statistics Box */}
        <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8e95a2] pb-3 mb-4 border-b border-[#1f2533]">
            Usage Statistics
          </h3>
          <div className="space-y-4">
            {/* Threads */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[#8e95a2] text-xs">Active Threads</span>
                <span className="text-white text-xs font-mono font-medium">
                  {isEnterprisePlan
                    ? ENTERPRISE_THREAD_LIMIT_LABEL
                    : `${usage.threadsUsed}/${usage.threadsLimit}`}
                </span>
              </div>
              {!isEnterprisePlan && (
                <div className="w-full bg-[#0c0f15] border border-[#222836] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#2563eb] h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (usage.threadsUsed / usage.numericThreadLimit) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Credits */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[#8e95a2] text-xs">
                    Monthly Plan Credits
                  </span>
                  <span className="text-white text-xs font-mono font-medium">
                    {usage.creditsUsed.toFixed(2)}/
                    {formatCreditAmountDisplay(usage.creditsBaseLimit)}
                  </span>
                </div>
                <div className="w-full bg-[#0c0f15] border border-[#222836] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#2563eb] h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${
                        usage.creditsBaseLimit > 0
                          ? Math.min(
                              100,
                              (usage.creditsUsed / usage.creditsBaseLimit) * 100,
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
              {usage.totalExtraCreditsPurchased > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#8e95a2] text-xs">Extra Purchased Credits</span>
                    <span className="text-white text-xs font-mono font-medium">
                      {usage.extraCreditsSpent.toFixed(2)}/
                      {formatCreditAmountDisplay(
                        usage.totalExtraCreditsPurchased,
                      )}
                    </span>
                  </div>
                  <div className="w-full bg-[#0c0f15] border border-[#222836] rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[#38bdf8] h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (usage.extraCreditsSpent /
                            (usage.totalExtraCreditsPurchased || 1)) *
                            100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {usage.package === "Basic" ? (
        <div className="bg-[#141822] rounded-[14px] p-5 border border-[#2d3a54]">
          <h3 className="text-white font-semibold mb-1.5 text-sm">
            Unlock subscription management
          </h3>
          <p className="text-[#8e95a2] text-xs mb-4 leading-relaxed">
            Auto-renewal, billing invoices, and cancellation controls are available on Pro,
            Business, and Enterprise plans. Upgrade to manage your subscription from
            this screen and get higher monthly limits.
          </p>
          <button
            type="button"
            onClick={() => {
              setShowPricingModal(true);
            }}
            className="w-full sm:w-auto px-5 py-2.5 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors shadow-sm"
          >
            View paid plans
          </button>
        </div>
      ) : (
        <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836]">
          <h3 className="text-white font-semibold mb-2 text-sm">
            Subscription Management
          </h3>
          <p className="text-[#8e95a2] text-xs mb-4 leading-relaxed">
            {isCancellationScheduled
              ? "Cancellation is scheduled. Your access will remain active until the end of the billing period."
              : "You have enabled auto-renewal for your plan."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            {(usage.package === "Pro" ||
              usage.package === "Business" ||
              usage.package === "Enterprise") && (
              <>
                <button
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                  className="w-full sm:w-auto px-5 py-2 rounded-[8px] bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {portalLoading ? "Loading..." : "Manage Subscription"}
                </button>
                <button
                  onClick={() => {
                    setShowCancelFeedbackModal(true);
                  }}
                  disabled={cancelDisabled}
                  className="w-full sm:w-auto px-5 py-2 rounded-[8px] bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {cancelLoading
                    ? "Processing..."
                    : isCancellationScheduled
                      ? "Cancellation Scheduled"
                      : isAlreadyCanceled
                        ? "Subscription Canceled"
                        : "Cancel Subscription"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Cancel Subscription Modal */}
      {showCancelFeedbackModal && (
        <div
          className="fixed inset-0 z-[100102] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          data-modal="true"
          onClick={async (e) => {
            e.stopPropagation();
            await saveCancelFeedback("CLOSE", "dismiss");
            setShowCancelFeedbackModal(false);
          }}
        >
          <div
            className="w-full max-w-[540px] rounded-[18px] border border-[#222836] bg-[#0f1219] p-6 text-white max-h-[88vh] overflow-y-auto shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white mb-1.5">
              Before you cancel your subscription
            </h3>
            <p className="text-[#8e95a2] text-xs leading-relaxed mb-5">
              We&apos;d love to understand why you&apos;re canceling. Your feedback helps
              us improve PineGen AI and build a better strategy assistant.
            </p>

            <div className="space-y-2.5">
              {cancelReasons.map((reason) => {
                const isSelected = cancelReason === reason;
                return (
                  <label
                    key={reason}
                    className="flex items-center gap-3 cursor-pointer select-none px-3 py-2 rounded-[8px] hover:bg-[#141822] transition-colors"
                  >
                    <input
                      type="radio"
                      name="cancel-reason"
                      value={reason}
                      checked={isSelected}
                      onChange={() => setCancelReason(reason)}
                      className="sr-only"
                    />
                    <span
                      className={`relative h-4 w-4 rounded-full border transition-colors flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? "border-[#2563eb] bg-[#2563eb]/20"
                          : "border-[#2d3648] bg-[#0c0f15]"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
                      )}
                    </span>
                    <span className="text-xs text-[#d1d5db] leading-snug">
                      {reason}
                    </span>
                  </label>
                );
              })}
            </div>

            <AnimatePresence initial={false}>
              {cancelReason === "Other" ? (
                <motion.div
                  key="cancel-feedback-other-textarea"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 16 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs text-[#8e95a2] mb-1.5">
                    Tell us more
                  </label>
                  <textarea
                    value={cancelComment}
                    onChange={(e) => setCancelComment(e.target.value)}
                    placeholder="Comments (optional)"
                    className="w-full bg-[#0c0f15] border border-[#242b3b] focus:border-[#3b82f6] rounded-[8px] p-3 text-xs text-white placeholder-[#5e6677] outline-none resize-none min-h-[90px]"
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="mt-6 pt-4 border-t border-[#1f2533] flex items-center justify-end gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors disabled:opacity-50"
                disabled={isSavingCancelFeedback}
                onClick={async () => {
                  await saveCancelFeedback("SKIP", "skip");
                  setShowCancelFeedbackModal(false);
                  setShowCancelModal(true);
                }}
              >
                Skip
              </button>
              <button
                type="button"
                className="px-5 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                disabled={isSavingCancelFeedback || !cancelReason}
                onClick={async () => {
                  await saveCancelFeedback("SUBMIT", "continue");
                  setShowCancelFeedbackModal(false);
                  setShowCancelModal(true);
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {showCancelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          data-modal="true"
          onClick={() => setShowCancelModal(false)}
        >
          <div
            className="bg-[#0f1219] rounded-[18px] p-6 max-w-md w-full border border-[#222836] shadow-2xl relative mx-2 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowCancelModal(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <FiX size={15} />
            </button>

            <h2 className="text-white text-base font-bold mb-2">
              Cancel Subscription?
            </h2>
            <p className="text-[#8e95a2] text-xs leading-relaxed mb-6">
              Are you sure you want to cancel your subscription? You will retain access to all plan features until the end of your current billing period.
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#1f2533]">
              <button
                className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-[#d1d5db] text-xs font-medium transition-colors"
                onClick={() => setShowCancelModal(false)}
              >
                Keep Subscription
              </button>
              <button
                className="px-4 py-2 rounded-[8px] bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors disabled:opacity-50"
                onClick={handleCancelSubscription}
                disabled={cancelLoading}
              >
                {cancelLoading ? "Processing..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {portalError && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          data-modal="true"
          onClick={() => setPortalError(null)}
        >
          <div
            className="bg-[#0f1219] rounded-[18px] p-6 max-w-sm w-full border border-[#222836] shadow-2xl relative mx-2 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPortalError(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-[7px] bg-[#161a24] hover:bg-[#202634] border border-[#252c3c] text-[#9ca3af] hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <FiX size={15} />
            </button>

            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-3">
              <FiX size={20} />
            </div>
            <h2 className="text-white text-base font-bold mb-1.5">
              Portal Action Failed
            </h2>
            <p className="text-[#8e95a2] text-xs leading-relaxed mb-5">
              {portalError}
            </p>

            <div className="flex justify-end pt-3 border-t border-[#1f2533]">
              <button
                className="px-4 py-2 rounded-[8px] bg-[#161a22] hover:bg-[#1e232e] border border-[#262c38] text-white text-xs font-medium transition-colors"
                onClick={() => setPortalError(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Credit Usage Tab Component
function CreditUsageTab({
  userEmail,
  packageType,
  pricing,
  baseAICodeGenLimit,
  extraAICodeGenerations,
  numberOfAICodeGenerations,
  setShowBuyCreditsModal,
  setShowPricingModal,
}: {
  userEmail: string;
  packageType: string;
  pricing: { proMonthly: number; businessMonthly: number };
  baseAICodeGenLimit: number;
  extraAICodeGenerations: number;
  numberOfAICodeGenerations: number;
  setShowBuyCreditsModal: (show: boolean) => void;
  setShowPricingModal: (show: boolean) => void;
}) {
  // Check if user is on Basic/Free plan
  const isHobbyOrFree =
    packageType?.toLowerCase() === "hobby" ||
    packageType?.toLowerCase() === "free";
  const apiUrl = getConfig().BACKEND_URL;
  const [loading, setLoading] = useState(true);
  const [recentRequests, setRecentRequests] = useState<
    Array<{
      title: string;
      credits: number;
      createdAt: string;
    }>
  >([]);

  const premiumStatus = getPremiumCreditStatus(
    packageType,
    baseAICodeGenLimit,
    extraAICodeGenerations,
    numberOfAICodeGenerations
  );

  const totalCredits = premiumStatus.totalCredits;
  const usedCredits = premiumStatus.usedCredits;
  const creditPercentage =
    totalCredits > 0 ? (usedCredits / totalCredits) * 100 : 0;
  const remainingCredits = Math.max(0, totalCredits - usedCredits);

  useEffect(() => {
    async function fetchRecentRequests() {
      setLoading(true);
      try {
        const res = await fetch(
          `${apiUrl}/user-packages/usage?email=${encodeURIComponent(userEmail)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const data = await res.json();
          const usages = data.usages || [];

          // Map usage data to display format - preserve raw credit values
          const requests = usages.map((usage: any) => {
            let creditsValue =
              usage.credits ??
              usage.credit ??
              usage.creditCost ??
              usage.cost ??
              0;

            let rawCredits: number;
            if (typeof creditsValue === "number") {
              rawCredits = creditsValue;
            } else if (typeof creditsValue === "string") {
              rawCredits = parseFloat(creditsValue);
              if (isNaN(rawCredits)) {
                rawCredits = 0;
              }
            } else {
              rawCredits = 0;
            }

            return {
              title: usage.title || "",
              credits: rawCredits,
              createdAt: usage.createdAt || "",
            };
          });

          setRecentRequests(requests);
        }
      } catch (error) {
        // Error handling - silently fail
      } finally {
        setLoading(false);
      }
    }
    fetchRecentRequests();
  }, [userEmail, apiUrl]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    return dateString.charAt(0).toUpperCase() + dateString.slice(1);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#8e95a2] gap-2">
        <div className="w-6 h-6 border-2 border-[#2563eb] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs">Loading usage history...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Overview Card */}
      <div className="bg-[#141822] rounded-[14px] p-5 border border-[#222836] shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="text-white text-sm font-semibold">
                {premiumStatus.isPaidPlan ? "Premium Credit Balance" : "Credit Balance"}
              </h3>
              {premiumStatus.isPaidPlan && (
                <ModelStatusIndicator status={premiumStatus} creditsStatusLoaded={true} />
              )}
            </div>
            <p className="text-[#8e95a2] text-xs mt-0.5">
              Track your generation quota and monthly consumption
            </p>
          </div>

          {/* Quick CTA */}
          <div>
            {isHobbyOrFree ? (
              <button
                type="button"
                onClick={() => setShowPricingModal(true)}
                className="px-4 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <span>Upgrade Plan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowBuyCreditsModal(true)}
                className="px-4 py-2 rounded-[8px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <FiPlus size={14} />
                <span>Buy Credits</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          <div className="bg-[#0c0f15] border border-[#222836] rounded-[10px] p-3">
            <span className="text-[#8e95a2] text-[11px] block mb-1">Total Limit</span>
            <span className="text-white text-sm font-semibold font-mono">
              {formatCreditAmountDisplay(totalCredits)}
            </span>
          </div>
          <div className="bg-[#0c0f15] border border-[#222836] rounded-[10px] p-3">
            <span className="text-[#8e95a2] text-[11px] block mb-1">Used Credits</span>
            <span className="text-white text-sm font-semibold font-mono">
              {usedCredits.toFixed(2)}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-[#0c0f15] border border-[#222836] rounded-[10px] p-3">
            <span className="text-[#8e95a2] text-[11px] block mb-1">Remaining</span>
            <span className="text-[#7ab0ff] text-sm font-semibold font-mono">
              {remainingCredits.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#8e95a2]">Usage progress</span>
            <span className="text-white font-mono font-medium">
              {creditPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="w-full bg-[#0c0f15] border border-[#222836] rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#2563eb] h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, creditPercentage)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Activity Card */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-white text-sm font-semibold">Recent Usage Activity</h3>
          <span className="text-[#8e95a2] text-xs">
            {recentRequests.length} {recentRequests.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {recentRequests.length === 0 ? (
          <div className="bg-[#141822] rounded-[14px] p-8 text-center border border-[#222836]">
            <p className="text-[#8e95a2] text-xs">No recent usage activity found.</p>
          </div>
        ) : (
          <div className="bg-[#141822] rounded-[14px] border border-[#222836] overflow-hidden divide-y divide-[#1f2533]">
            {recentRequests.map((request, index) => (
              <div
                key={index}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-[#181d2a]/50 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-white text-xs sm:text-sm font-medium leading-snug break-words truncate">
                    {request.title || "Strategy Prompt Generation"}
                  </div>
                  <div className="text-[#8e95a2] text-[11px] sm:text-xs mt-0.5">
                    {formatDate(request.createdAt) || "Recently"}
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] bg-[#182133] border border-[#2d3a54] text-[#7ab0ff] font-mono text-xs font-medium">
                    {formatCredits(request.credits)} credits
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
