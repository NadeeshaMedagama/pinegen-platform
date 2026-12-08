"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { ROUTES } from "@/lib/routes";

// Inner component for activation logic
function ActivateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const paymentStatus = searchParams.get("payment");
  const [showBanner, setShowBanner] = useState(
    paymentStatus === "success" || paymentStatus === "failed",
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [googleAuthRequired, setGoogleAuthRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    const checkCustomerStatus = async () => {
      if (!email) {
        // No email provided, redirect to login
        router.push(ROUTES.LOGIN);
        return;
      }

      try {
        // Check customer status
        const res = await fetch("/api/auth/check-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        });

        const data = await res.json();

        if (res.ok && data.status === "Active") {
          // Customer is already active, redirect to login
          router.push(ROUTES.LOGIN);
        }
      } catch (error) {
        console.error("Failed to check customer status:", error);
      }
    };

    checkCustomerStatus();
  }, [email, router]);

  useEffect(() => {
    if (showBanner) {
      const timer = setTimeout(() => setShowBanner(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showBanner]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Check if passwords match
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    // Check password length
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      setLoading(false);
      return;
    }

    try {
      // Set password for existing account
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.googleAuthRequired) {
          setGoogleAuthRequired(true);
        }
        throw new Error(data.error || "Failed to activate account");
      }

      // Show success and redirect
      setSuccess(true);
      setTimeout(() => {
        router.push(ROUTES.LOGIN);
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    // This check is primarily for type safety and logic flow,
    // the redirect happens in useEffect.
    // Optionally render a loading state here too.
    return (
      <div className="min-h-[calc(100vh-20px)] bg-[#191919] flex items-center justify-center text-white">
        Checking email...
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-20px)] bg-[#191919] flex items-center justify-center py-12 px-4">
      {showBanner && paymentStatus === "success" && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-green-600 text-white px-6 py-3 rounded-xl font-semibold text-base">
          ✅ Payment successful! Your package is now activated. Please set your
          password to continue.
        </div>
      )}
      {showBanner && paymentStatus === "failed" && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-3 rounded-xl font-semibold text-base">
          ❌ Payment failed. Please try again or contact support.
        </div>
      )}
      <div className="w-full max-w-[600px] bg-[#131212] rounded-[20px] p-8 relative">
        {/* Logo Section */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <div className="relative">
            <Image
              src="/logo-header.webp"
              alt="PineGen AI"
              width={80}
              height={80}
              className="rounded-full"
            />
          </div>
          <div className="text-left">
            <h2 className="text-[32px] font-medium leading-tight">
              <span className="bg-gradient-to-r from-[#1AADCF] to-[#4D7FFF] text-transparent bg-clip-text">
                Pine Scripts
              </span>{" "}
              <span className="bg-gradient-to-r from-[#7E6EFF] to-[#7E0093] text-transparent bg-clip-text">
                AI
              </span>
            </h2>
            <p className="text-white text-xl">Generator</p>
          </div>
        </div>

        {!success && (
          <h1 className="text-white text-[32px] font-medium text-center mb-8">
            Activate Your Account
          </h1>
        )}

        {success ? (
          <div className="text-center space-y-4">
            <div className="bg-green-500/10 border border-green-500 text-green-500 rounded-[10px] p-4">
              <p className="text-lg font-medium mb-2">Account Activated!</p>
              <p className="text-sm">
                Your account has been successfully activated. You will be
                redirected to the login page.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-500/10 border border-red-500 text-red-500 rounded-[10px] p-4 text-sm">
                {error}
              </div>
            )}

            <div className="bg-blue-500/10 border border-blue-500 text-blue-400 rounded-[10px] p-4 text-sm mb-6">
              Thank you for your purchase! You need to set a password to
              complete your account activation.
            </div>
            {googleAuthRequired && (
              <div className="bg-[#1a1a1a] border border-[#333333] rounded-[10px] p-4 text-sm text-white space-y-3">
                <p className="font-medium text-[#767EF6]">
                  This account was created with Google.
                </p>
                <p className="text-white/80">
                  Continue with Google on the login page to access your account.
                </p>
                <Link
                  href={ROUTES.LOGIN}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-[8px] bg-[#3541ED] text-white font-medium"
                >
                  Go to Login
                </Link>
              </div>
            )}

            {/* Email (read-only) */}
            <div>
              <label
                htmlFor="email"
                className="block text-[15px] text-white mb-2"
              >
                Email
              </label>
              <input
                type="email"
                id="email"
                value={email || ""}
                className="w-full h-[50px] bg-[#1A1A1A] border border-[#333333] rounded-[10px] px-4 text-white text-[15px] opacity-70"
                readOnly
              />
            </div>

            {!googleAuthRequired && (
              <>
                {/* Password Input */}
                <div>
                  <label
                    htmlFor="password"
                    className="block text-[15px] text-white mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-[50px] bg-[#1A1A1A] border border-[#333333] rounded-[10px] px-4 text-white text-[15px] focus:outline-none focus:border-[#1AADCF] transition-colors pr-10 bg-transparent"
                      placeholder="••••••••"
                      style={{
                        backgroundColor: "#1A1A1A !important",
                        color: "white !important",
                        WebkitTextFillColor: "white !important",
                      }}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                    >
                      {showPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                  <p className="text-[12px] text-[#666666] mt-1">
                    Minimum 6 characters required
                  </p>
                </div>

                {/* Confirm Password Input */}
                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-[15px] text-white mb-2"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      id="confirm-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-[50px] bg-[#1A1A1A] border border-[#333333] rounded-[10px] px-4 text-white text-[15px] focus:outline-none focus:border-[#1AADCF] transition-colors pr-10"
                      placeholder="••••••••"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                {/* Activate Button */}
                <motion.button
                  type="submit"
                  disabled={loading}
                  className="w-full h-[50px] bg-gradient-to-r from-[#7E0093] to-[#1AADCF] text-white rounded-[10px] font-medium text-[15px] disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: loading ? 1 : 1.02 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                >
                  {loading ? "ACTIVATING..." : "ACTIVATE ACCOUNT"}
                </motion.button>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

// Main ActivatePage component wraps ActivateContent in Suspense
const ActivatePage = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-20px)] bg-[#191919] flex items-center justify-center text-white"></div>
      }
    >
      <ActivateContent />
    </Suspense>
  );
};

export default ActivatePage;
