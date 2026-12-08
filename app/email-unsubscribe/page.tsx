"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";

type UnsubscribeState =
  | "loading"
  | "confirmation"
  | "success"
  | "error"
  | "already-unsubscribed";

interface UserData {
  email: string;
  isUnsubscribed: boolean;
}

function EmailUnsubscribeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<UnsubscribeState>("loading");
  const [userData, setUserData] = useState<UserData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualEmail, setManualEmail] = useState("");
  const autoRef = useRef(false);

  useEffect(() => {
    const token = searchParams.get("token");
    const email = searchParams.get("email");

    // Fetch user data
    const fetchUserData = async () => {
      try {
        const params = new URLSearchParams();
        if (token) params.append("token", token);
        if (email) params.append("email", email);

        const response = await fetch(
          `/api/email-unsubscribe?${params.toString()}`,
        );

        if (response.ok) {
          const data = await response.json();
          if (data.requiresEmail) {
            setState("confirmation");
            setUserData(null);
            setManualEmail("");
          } else if (data.error) {
            setState("error");
            setErrorMessage(data.error);
          } else if (data.isUnsubscribed) {
            setState("already-unsubscribed");
            setUserData({ email: data.email, isUnsubscribed: true });
          } else {
            setState("confirmation");
            setUserData({ email: data.email, isUnsubscribed: false });
          }
        } else {
          const errorData = await response.json().catch(() => ({}));
          setState("error");
          setErrorMessage(
            errorData.error ||
              "Invalid unsubscribe link. This link may have expired or is invalid.",
          );
        }
      } catch (error) {
        console.error("Error fetching unsubscribe data:", error);
        setState("error");
        setErrorMessage(
          "An error occurred. Please try again later or contact support.",
        );
      }
    };

    fetchUserData();
  }, [searchParams]);

  // Auto-unsubscribe when link includes `auto=1` and has email/token.
  useEffect(() => {
    const auto = searchParams.get("auto");
    const hasIdentifier =
      !!searchParams.get("token") || !!searchParams.get("email");
    if (auto !== "1" || !hasIdentifier) return;
    if (autoRef.current) return;
    if (state !== "confirmation") return;
    if (userData?.isUnsubscribed) return;
    // If it's the generic flow (requires manual email), don't auto-submit.
    if (!userData?.email && manualEmail.trim().length === 0) return;

    autoRef.current = true;
    void handleUnsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, userData, manualEmail, searchParams]);

  const handleUnsubscribe = async () => {
    setIsSubmitting(true);
    try {
      const token = searchParams.get("token");
      const email = searchParams.get("email") || userData?.email || manualEmail;

      const formData = new FormData();
      if (token) formData.append("token", token);
      if (email) formData.append("email", email);

      const response = await fetch("/api/email-unsubscribe", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setState("success");
        setUserData({
          email: data.email || userData?.email || manualEmail || "",
          isUnsubscribed: true,
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        setState("error");
        setErrorMessage(
          errorData.error ||
            "Failed to unsubscribe. Please try again or contact support.",
        );
      }
    } catch (error) {
      console.error("Error unsubscribing:", error);
      setState("error");
      setErrorMessage("An error occurred. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#191919] flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[560px] w-full"
      >
        <div className="bg-[#2A2A2A] border border-[#3a3a3a]/50 rounded-2xl p-8 sm:p-10">
          {/* Loading State */}
          {state === "loading" && (
            <div className="text-center">
              <div className="w-14 h-14 border-4 border-[#767EF6] border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
              <p className="text-gray-300">Loading...</p>
            </div>
          )}

          {/* Error State */}
          {state === "error" && (
            <div className="text-center">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-10 h-10 text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold mb-4 text-white">
                Unsubscribe
              </h1>
              <p className="text-red-400 mb-8">{errorMessage}</p>
              <Link
                href="https://pinegen.ai"
                className="text-[#767EF6] hover:text-white transition-colors inline-block"
              >
                Return to PineGen AI
              </Link>
            </div>
          )}

          {/* Confirmation State */}
          {state === "confirmation" && (
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-bold mb-4 text-white">
                Unsubscribe from Promotional Emails
              </h1>
              <p className="text-gray-300 mb-4">
                Are you sure you want to unsubscribe from PineGen AI promotional
                emails?
              </p>
              {userData?.email ? (
                <p className="text-[#767EF6] text-lg font-semibold mb-6">
                  {userData.email}
                </p>
              ) : (
                <div className="max-w-sm mx-auto mb-6 text-left">
                  <label className="block text-sm text-gray-300 mb-2">
                    Email address
                  </label>
                  <input
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="Enter your email address"
                    type="email"
                    className="w-full rounded-xl bg-[#1F1F1F] border border-[#3a3a3a]/60 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-[#767EF6]"
                  />
                </div>
              )}
              <p className="text-gray-300 mb-8">
                You will no longer receive promotional emails, but you'll still
                receive important account-related emails.
              </p>
              <div className="flex justify-center">
                <button
                  onClick={handleUnsubscribe}
                  disabled={
                    isSubmitting ||
                    (!userData?.email && manualEmail.trim().length === 0)
                  }
                  className="w-full sm:w-1/2 flex items-center justify-center rounded-xl bg-[#3541ED] text-white font-semibold px-4 py-3 hover:bg-[#2d37d4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    "Yes, Unsubscribe Me"
                  )}
                </button>
              </div>
              <Link
                href="https://pinegen.ai"
                className="text-gray-400 hover:text-white transition-colors inline-block mt-8 text-sm"
              >
                Return to PineGen AI
              </Link>
            </div>
          )}

          {/* Success State */}
          {(state === "success" || state === "already-unsubscribed") &&
            userData && (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="w-20 h-20 bg-[#3541ED] rounded-full flex items-center justify-center mx-auto mb-6"
                >
                  <svg
                    className="w-10 h-10 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </motion.div>
                <h1 className="text-2xl sm:text-3xl font-bold mb-3 text-white">
                  {state === "already-unsubscribed"
                    ? "Already Unsubscribed"
                    : "Successfully Unsubscribed"}
                </h1>
                <p className="text-gray-300 mb-4">
                  You have been unsubscribed from PineGen AI promotional emails.
                </p>
                <p className="text-[#767EF6] text-lg font-semibold mb-4">
                  {userData.email}
                </p>
                <p className="text-gray-300 mb-8">
                  You will no longer receive promotional emails from us.
                </p>
                <Link
                  href="https://pinegen.ai"
                  className="text-gray-400 hover:text-white transition-colors inline-block text-sm"
                >
                  Return to PineGen AI
                </Link>
              </motion.div>
            )}
        </div>
      </motion.div>
    </div>
  );
}

export default function EmailUnsubscribePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#191919] flex items-center justify-center px-4 py-10">
          <div className="max-w-[560px] w-full">
            <div className="bg-[#2A2A2A] border border-[#3a3a3a]/50 rounded-2xl p-8 sm:p-10">
              <div className="text-center">
                <div className="w-14 h-14 border-4 border-[#767EF6] border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                <p className="text-gray-300">Loading...</p>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <EmailUnsubscribeContent />
    </Suspense>
  );
}
