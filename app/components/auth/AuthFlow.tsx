"use client";

import React, { Component, useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { X } from "lucide-react";
import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";
import { ROUTES } from "@/lib/routes";
import {
  getCurrentUTMParams,
  convertUTMParamsToDBFormat,
  getUTMFromStorage,
} from "@/lib/utmUtils";
import EmailEntryStep from "./EmailEntryStep";
import PasswordEntryStep from "./PasswordEntryStep";
import SignupStep from "./SignupStep";
import GoogleIdentitySignIn from "./GoogleIdentitySignIn";
import GoogleAuthRequiredStep from "./GoogleAuthRequiredStep";
import CheckInboxStep from "./CheckInboxStep";
import CheckInboxForgotPasswordStep from "./CheckInboxForgotPasswordStep";
import ResetPasswordStep from "./ResetPasswordStep";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";

import { trackGoogleSignupAnalytics } from "@/lib/analytics";

// Google Identity Services types are declared globally in other files

/**
 * Catches DOM reconciliation errors (e.g. Framer Motion removeChild race)
 * that can occur during AnimatePresence exit animations. On error the
 * boundary re-renders the children from scratch, which is safe here because
 * all auth state lives in AuthFlow's own useState hooks.
 */
class AnimationErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    // Only swallow DOM teardown errors from animation reconciliation.
    // Re-throw anything unrelated so it surfaces to the root ErrorBoundary.
    if (
      !error.message.includes("removeChild") &&
      !error.message.includes("insertBefore") &&
      !error.message.includes("Cannot read properties of null")
    ) {
      throw error;
    }
  }

  componentDidUpdate(_: unknown, prevState: { hasError: boolean }) {
    // Auto-recover: clear the error flag on the next render cycle so the
    // auth steps are restored without requiring user interaction.
    if (prevState.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

type AuthStep =
  | "email"
  | "password"
  | "signup"
  | "google-auth-required"
  | "check-inbox"
  | "check-inbox-forgot-password"
  | "reset-password";

interface AuthFlowProps {
  onClose?: () => void;
  onAuthSuccess?: () => void;
}

const isNetworkError = (err: unknown): boolean => {
  return (
    err instanceof TypeError &&
    (err.message === "Failed to fetch" ||
      err.message.includes("NetworkError") ||
      err.message.includes("Load failed"))
  );
};

const AuthFlow: React.FC<AuthFlowProps> = ({ onClose, onAuthSuccess }) => {
  const searchParams = useSearchParams();
  const { getLocalizedRoute } = useLocalizedRoute();
  const [step, setStep] = useState<AuthStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState("");
  const [referralError, setReferralError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [emailState, setEmailState] = useState<{
    exists: boolean;
    isActive: boolean;
    isDeleted: boolean;
  } | null>(null);
  const [savedIdea, setSavedIdea] = useState<string>("");
  const googleAttemptIdRef = useRef<string | null>(null);

  const registerGoogleAttempt = useCallback((attemptId: string) => {
    googleAttemptIdRef.current = attemptId;
  }, []);

  // Show error from URL (e.g. after invalid/expired verification link redirect)
  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam) {
      setError(decodeURIComponent(errorParam));
    }
  }, [searchParams]);

  useEffect(() => {
    const refErr = searchParams.get("referralError");
    if (refErr) {
      setReferralError(refErr);
      return;
    }

    const ref = searchParams.get("ref")?.trim();
    if (ref) {
      // Clear referral error if there's a valid code being applied
      setReferralError("");
    } else {
      setReferralError("");
    }
  }, [searchParams]);

  useEffect(() => {
    setIsMounted(true);
    try {
      const storedPrompt = localStorage.getItem("pendingAppPrompt")?.trim();
      const urlPrompt = searchParams.get("prompt")?.trim();
      if (storedPrompt) {
        setSavedIdea(storedPrompt);
      } else if (urlPrompt) {
        setSavedIdea(urlPrompt);
      } else {
        setSavedIdea("");
      }
    } catch {
      setSavedIdea("");
    }
  }, [searchParams]);

  const resolvePostGoogleTarget = useCallback(() => {
    const returnUrl = searchParams.get("returnUrl");
    if (!returnUrl) return "/app";
    return isAllowedPostLoginReturnUrl(returnUrl) ? returnUrl : "/app";
  }, [searchParams]);

  const verifyGoogleSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/user", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return false;
      const data = await res.json();
      return Boolean(data?.user);
    } catch {
      return false;
    }
  }, []);

  const cancelGoogleSignInFlow = useCallback((message?: string) => {
    setGoogleLoading(false);
    if (typeof message === "string") {
      setError(message);
    }
  }, []);

  const completeGoogleAuth = useCallback(
    async (authResult?: string) => {
      const hasSession = await verifyGoogleSession();
      if (!hasSession) {
        setGoogleLoading(false);
        setError("Google sign-in was cancelled or did not complete.");
        return;
      }

      if (authResult === "signup") {
        trackGoogleSignupAnalytics();
      }


      setGoogleLoading(false);
      setError("");

      if (onAuthSuccess) {
        onAuthSuccess();
        return;
      }

      window.location.href = resolvePostGoogleTarget();
    },
    [onAuthSuccess, resolvePostGoogleTarget, verifyGoogleSession],
  );

  useEffect(() => {
    if (!isMounted || typeof window === "undefined") return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        { type?: string; authResult?: string; attemptId?: string } | undefined;
      if (!data?.type) return;
      if (
        data.attemptId &&
        googleAttemptIdRef.current &&
        data.attemptId !== googleAttemptIdRef.current
      ) {
        return;
      }
      if (data.type === "GOOGLE_AUTH_CANCELLED") {
        cancelGoogleSignInFlow("Google sign-in was cancelled.");
        return;
      }
      if (data.type !== "GOOGLE_AUTH_COMPLETED") return;
      void completeGoogleAuth(data.authResult);
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        (event.key !== "google_auth_completed" &&
          event.key !== "google_auth_cancelled") ||
        !event.newValue
      ) {
        return;
      }
      try {
        const payload = JSON.parse(event.newValue) as {
          authResult?: string;
          attemptId?: string;
        };
        if (
          payload.attemptId &&
          googleAttemptIdRef.current &&
          payload.attemptId !== googleAttemptIdRef.current
        ) {
          return;
        }
        if (event.key === "google_auth_cancelled") {
          cancelGoogleSignInFlow("Google sign-in was cancelled.");
          return;
        }
        void completeGoogleAuth(payload.authResult);
      } catch {
        if (event.key === "google_auth_cancelled") {
          cancelGoogleSignInFlow("Google sign-in was cancelled.");
        } else {
          void completeGoogleAuth();
        }
      }
    };

    window.addEventListener("message", handleMessage);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("storage", handleStorage);
    };
  }, [cancelGoogleSignInFlow, completeGoogleAuth, isMounted]);

  useEffect(() => () => cancelGoogleSignInFlow(), [cancelGoogleSignInFlow]);

  // Check email and determine next step
  const handleEmailSubmit = async () => {
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    setCheckingEmail(true);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.exists) {
          // Email exists - check if active
          if (data.isDeleted) {
            setError(
              "The account associated with this email has been deleted. Please use another account.",
            );
            setEmailState({
              exists: true,
              isActive: false,
              isDeleted: true,
            });
          } else {
            // Active account - go to password step
            setEmailState({
              exists: true,
              isActive: true,
              isDeleted: false,
            });
            setNeedsVerification(data.needsVerification || false);
            const requiresGoogle = Boolean(data.googleAuthRequired);
            if (requiresGoogle) {
              setError("");
              setStep("google-auth-required");
            } else {
              setStep("password");
            }
          }
        } else {
          // New email - go to signup step
          setEmailState({
            exists: false,
            isActive: false,
            isDeleted: false,
          });
          setStep("signup");
        }
      } else {
        // Handle error responses
        if (data.isDeleted || (data.error && data.error.includes("deleted"))) {
          setError(
            "The account associated with this email has been deleted. Please use another account.",
          );
          setEmailState({
            exists: true,
            isActive: false,
            isDeleted: true,
          });
        } else {
          // Display user-friendly error message from API
          const errorMessage =
            data.error ||
            "Unable to verify this email address. Please try again or use a trusted email provider.";
          setError(errorMessage);
        }
      }
    } catch (err: unknown) {
      // Network error message
      if (isNetworkError(err)) {
        setError("Connection failed. Please try again later.");
      }
      // Default error message
      else {
        setError(
          "Unable to verify your email address at this time. Please try again in a few moments.",
        );
      }
    } finally {
      setCheckingEmail(false);
    }
  };

  // Handle password submission (login)
  const handlePasswordSubmit = async () => {
    if (!password.trim()) {
      setError("Please enter your password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
        }),
      });

      const data = await res.json();

      if (data.error) {
        if (data.googleAuthRequired) {
          setPassword("");
          setStep("google-auth-required");
        }
        if (
          data.error.includes("verify your email") ||
          data.error.includes("verification link")
        ) {
          setNeedsVerification(true);
          setError(data.error);
        } else {
          setError(data.error);
        }
        return;
      }

      if (data.success) {

        if (onAuthSuccess) {
          onAuthSuccess();
        } else {
          const returnUrl = searchParams.get("returnUrl");
          const signupOnly = searchParams.get("signupOnly") === "true";
          const safeReturnUrl =
            returnUrl && isAllowedPostLoginReturnUrl(returnUrl) && !signupOnly
              ? returnUrl
              : "";
          // If the server says the user still needs onboarding, send them there
          // first but preserve a safe returnUrl so they continue afterwards.
          let target: string;
          if (data.redirect && data.redirect.startsWith("/onboarding")) {
            let serverReturnUrl = "";
            try {
              const url = new URL(data.redirect, window.location.origin);
              serverReturnUrl = url.searchParams.get("returnUrl") || "";
            } catch (e) { }
            const finalReturnUrl = safeReturnUrl || serverReturnUrl;

            target = finalReturnUrl
              ? `/onboarding?returnUrl=${encodeURIComponent(finalReturnUrl)}`
              : "/onboarding";
          } else {
            target = safeReturnUrl || data.redirect || "/app";
          }
          setTimeout(() => {
            window.location.href = target;
          }, 500);
        }
      }
    } catch (err: unknown) {
      // Network error message
      if (isNetworkError(err)) {
        setError("Connection failed. Please try again later.");
      }
      // Default error message
      else {
        setError(err instanceof Error ? err.message : "An error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle signup submission
  const handleSignupSubmit = async () => {
    if (!password.trim()) {
      setError("Please enter a password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const latestStoredUtm = getUTMFromStorage();
      const latestUrlUtm = getCurrentUTMParams();
      const mergedUtm: any = { ...latestStoredUtm };
      (
        [
          "utm_source",
          "utm_medium",
          "utm_campaign",
          "utm_term",
          "utm_content",
        ] as const
      ).forEach((k) => {
        const val = (latestUrlUtm as any)[k];
        if (typeof val === "string" && val.length > 0) {
          mergedUtm[k] = val;
        }
      });
      const dbUTMParams = convertUTMParamsToDBFormat(mergedUtm);

      const hasAnyUTM = Object.values(mergedUtm).some(
        (val) => typeof val === "string" && val.length > 0,
      );
      if (!hasAnyUTM) {
        dbUTMParams.utmSource = "organic";
      }

      const utmPayload: Record<string, string> = {};
      Object.entries(dbUTMParams).forEach(([k, v]) => {
        if (typeof v === "string" && v.length > 0) utmPayload[k] = v;
      });

      const snakeUTM: Record<string, string> = {};
      (
        [
          "utm_source",
          "utm_medium",
          "utm_campaign",
          "utm_term",
          "utm_content",
        ] as const
      ).forEach((k) => {
        const val = mergedUtm[k];
        if (typeof val === "string" && val.length > 0) snakeUTM[k] = val;
      });

      if (!hasAnyUTM) {
        snakeUTM.utm_source = "organic";
      }

      const anonId = localStorage.getItem("anonChatId");
      const normalizedEmail = email.trim().toLowerCase();
      const returnUrl = searchParams.get("returnUrl");
      const safeReturnUrl =
        returnUrl && isAllowedPostLoginReturnUrl(returnUrl)
          ? returnUrl
          : undefined;

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          ...(anonId && { anonId }),
          ...(safeReturnUrl && { returnUrl: safeReturnUrl }),
          ...utmPayload,
          ...snakeUTM,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          if (data.googleAuthRequired) {
            setStep("google-auth-required");
          }
          if (data.errorCode === 'CANONICAL_EXISTS') {
            setError(
              `An account already exists for this identity. Please log in using your primary account: ${data.canonicalEmail}`
            );
          } else {
            setError(
              data.error ||
              "An account already exists with this email. Please login instead.",
            );
          }
          return;
        }
        let errorMessage = data.error || "Registration failed";
        if (
          data.details &&
          Array.isArray(data.details) &&
          data.details.length > 0
        ) {
          if (errorMessage === "Validation failed" || !errorMessage) {
            errorMessage = data.details.map((d: any) => d.message).join(" ");
          }
        }
        setError(errorMessage);
        return;
      }

      setStep("check-inbox");
    } catch (err: unknown) {
      // Network error message
      if (isNetworkError(err)) {
        setError("Connection failed. Please try again later.");
      }
      // Default error message
      else {
        setError(err instanceof Error ? err.message : "An error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  // Resend verification email
  const handleResendVerification = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setResendingEmail(true);
    setResendSuccess(false);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();

      if (res.ok) {
        setResendSuccess(true);
        setTimeout(() => {
          setResendSuccess(false);
        }, 5000);
      } else {
        setError(data.error || "Failed to resend verification email");
      }
    } catch (err: any) {
      setError("Failed to resend verification email. Please try again.");
    } finally {
      setResendingEmail(false);
    }
  };

  // Resend signup verification email
  const handleResendSignupEmail = async () => {
    await handleResendVerification();
  };

  // Handle logout (go back to email step)
  const handleLogout = () => {
    setStep("email");
    setEmail("");
    setPassword("");
    setError("");
    setNeedsVerification(false);
    setEmailState(null);
  };

  // Handle back to email
  const handleBackToEmail = () => {
    setStep("email");
    setPassword("");
    setError("");
    setNeedsVerification(false);
  };

  // Handle edit email (from signup step)
  const handleEditEmail = () => {
    setStep("email");
    setPassword("");
    setError("");
  };

  // Handle forgot password - immediately send email and navigate to check inbox
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setSendingEmail(true);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.googleAuthRequired) {
          setPassword("");
          setStep("google-auth-required");
        }
        setError(data.error || "Failed to send reset email");
        return;
      }

      if (data.resetToken) {
        setResetToken(data.resetToken);
      }

      // Move directly to check inbox step
      setStep("check-inbox-forgot-password");
      setOtp("");
      setPassword("");
    } catch (err: unknown) {
      // Network error message
      if (isNetworkError(err)) {
        setError("Connection failed. Please try again later.");
      }
      // Default error message
      else {
        setError(err instanceof Error ? err.message : "An error occurred");
      }
    } finally {
      setSendingEmail(false);
    }
  };

  // Handle send reset password email
  const handleSendResetEmail = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.googleAuthRequired) {
          setPassword("");
          setStep("google-auth-required");
        }
        setError(data.error || "Failed to send reset email");
        return;
      }

      if (data.resetToken) {
        setResetToken(data.resetToken);
      }

      // Move to check inbox step first
      setStep("check-inbox-forgot-password");
      setOtp("");
      setPassword("");
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  // Handle reset password submission
  const handleResetPassword = async () => {
    if (!password.trim() || !otp.trim() || !resetToken.trim()) {
      setError("Password, OTP, and OTP session are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();

      // First verify OTP against stateless JWT session
      const verifyRes = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          otp: otp.trim(),
          token: resetToken.trim(),
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setError(verifyData.error || "Invalid OTP");
        return;
      }

      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          newPassword: password,
          otp: otp.trim(),
          token: resetToken.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.googleAuthRequired) {
          setPassword("");
          setOtp("");
          setResetToken("");
          setStep("google-auth-required");
        }
        setError(data.error || "Failed to reset password");
        return;
      }

      // Password reset successful - redirect to login
      if (onAuthSuccess) {
        onAuthSuccess();
      } else {
        window.location.href = "/login";
      }
    } catch (err: unknown) {
      // Network error message
      if (isNetworkError(err)) {
        setError("Connection failed. Please try again later.");
      }
      // Default error message
      else {
        setError(err instanceof Error ? err.message : "An error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle back from check inbox forgot password
  const handleBackFromCheckInboxForgotPassword = () => {
    setStep("password");
    setError("");
  };

  // Handle continue from check inbox forgot password to reset password step
  const handleContinueToResetPassword = () => {
    setStep("reset-password");
    setError("");
  };

  // Handle back from reset password
  const handleBackFromReset = () => {
    setStep("check-inbox-forgot-password");
    setOtp("");
    setPassword("");
    setError("");
  };

  const handleBackdropClick = () => {
    if (onClose) {
      cancelGoogleSignInFlow();
      onClose();
      return;
    }

    if (step === "google-auth-required") {
      cancelGoogleSignInFlow();
      setStep("email");
      setPassword("");
      setError("");
    }
  };

  // Handle resend forgot password email
  const handleResendForgotPasswordEmail = async () => {
    if (!email.trim()) {
      setError("Email is required");
      return;
    }

    setResendingEmail(true);
    setResendSuccess(false);
    setError("");

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.resetToken) {
          setResetToken(data.resetToken);
        }
        setResendSuccess(true);
        setTimeout(() => {
          setResendSuccess(false);
        }, 5000);
      } else {
        setError(data.error || "Failed to resend email");
      }
    } catch (err: any) {
      setError("Failed to resend email. Please try again.");
    } finally {
      setResendingEmail(false);
    }
  };

  const authCardContent = (
    <div
      className={`bg-[#17191e] border border-[#22252d] rounded-[20px] p-7 sm:p-8 ${onClose ? "max-h-[90vh] overflow-y-auto" : ""
        }`}
    >
      {referralError ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 text-center"
        >
          {referralError}
        </div>
      ) : null}
      <AnimationErrorBoundary>
        <AnimatePresence mode="wait">
          {step === "email" && (
            <EmailEntryStep
              key="email"
              email={email}
              setEmail={setEmail}
              onSubmit={handleEmailSubmit}
              googleSignIn={
                <GoogleIdentitySignIn
                  disabled={checkingEmail || googleLoading}
                  postAuthReturnPath={resolvePostGoogleTarget()}
                  onBusyChange={setGoogleLoading}
                  onFlowError={setError}
                  onAttemptRegistered={registerGoogleAttempt}
                  embedSessionInIframe={Boolean(onAuthSuccess)}
                />
              }
              isCheckingEmail={checkingEmail}
              isGoogleLoading={googleLoading}
              error={error}
            />
          )}

          {step === "google-auth-required" && (
            <GoogleAuthRequiredStep
              key="google-auth-required"
              googleSignIn={
                <GoogleIdentitySignIn
                  disabled={googleLoading}
                  postAuthReturnPath={resolvePostGoogleTarget()}
                  onBusyChange={setGoogleLoading}
                  onFlowError={setError}
                  onAttemptRegistered={registerGoogleAttempt}
                  embedSessionInIframe={Boolean(onAuthSuccess)}
                />
              }
            />
          )}

          {step === "password" && (
            <PasswordEntryStep
              key="password"
              email={email}
              password={password}
              setPassword={setPassword}
              onSubmit={handlePasswordSubmit}
              onBack={handleBackToEmail}
              onForgotPassword={handleForgotPassword}
              isLoading={loading || googleLoading}
              isSendingEmail={sendingEmail}
              error={error}
              needsVerification={needsVerification}
              onResendVerification={handleResendVerification}
              resendingVerification={resendingEmail}
              resendSuccess={resendSuccess}
            />
          )}

          {step === "signup" && (
            <SignupStep
              key="signup"
              email={email}
              password={password}
              setPassword={setPassword}
              onSubmit={handleSignupSubmit}
              onBack={handleBackToEmail}
              onEditEmail={handleEditEmail}
              isLoading={loading}
              error={error}
            />
          )}

          {step === "check-inbox" && (
            <CheckInboxStep
              key="check-inbox"
              email={email}
              onResendEmail={handleResendSignupEmail}
              onLogout={handleLogout}
              resendingEmail={resendingEmail}
              resendSuccess={resendSuccess}
            />
          )}

          {step === "check-inbox-forgot-password" && (
            <CheckInboxForgotPasswordStep
              key="check-inbox-forgot-password"
              email={email}
              onResendEmail={handleResendForgotPasswordEmail}
              onContinue={handleContinueToResetPassword}
              onBack={handleBackFromCheckInboxForgotPassword}
              resendingEmail={loading}
              resendSuccess={resendSuccess}
            />
          )}

          {step === "reset-password" && (
            <ResetPasswordStep
              key="reset-password"
              email={email}
              password={password}
              setPassword={setPassword}
              otp={otp}
              setOtp={setOtp}
              hasOtpSessionToken={!!resetToken}
              onSubmit={handleResetPassword}
              onBack={handleBackFromReset}
              isLoading={loading}
              error={error}
            />
          )}
        </AnimatePresence>
      </AnimationErrorBoundary>
    </div>
  );

  if (onClose) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-md"
          onClick={handleBackdropClick}
          aria-hidden="true"
        />

        <motion.div
          initial={isMounted ? { opacity: 0, scale: 0.95, y: 20 } : undefined}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={isMounted ? { opacity: 0, scale: 0.95, y: 20 } : undefined}
          transition={
            isMounted ? { duration: 0.3, ease: "easeOut" } : { duration: 0 }
          }
          className="relative w-full max-w-[450px]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute -top-10 sm:-top-12 right-0 text-white/80 hover:text-white transition-colors z-10 p-2 rounded-full hover:bg-white/10"
          >
            <X className="w-6 h-6" />
          </button>

          {authCardContent}
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[9999] overflow-y-auto flex flex-col bg-[#0e1013]"
      onClick={handleBackdropClick}
    >
      {/* Top-left PineGen brand: in-flow on mobile so scrolling never overlaps, fixed on desktop */}
      <div className="w-full px-6 pt-5 pb-2 md:fixed md:top-6 md:left-7 md:p-0 md:w-auto z-[10001] flex-shrink-0">
        <Link
          href={getLocalizedRoute(ROUTES.HOME)}
          className="inline-flex items-center gap-2.5 hover:opacity-80 transition-opacity select-none"
          aria-label="PineGen - Home"
        >
          <img
            src="/logo-icon-transparent.png"
            alt="PineGen"
            width={22}
            height={22}
            className="w-[22px] h-[22px] object-contain"
            fetchPriority="high"
            loading="eager"
            decoding="sync"
          />
          <span className="text-[17px] sm:text-[18px] font-semibold text-[#e5e7eb] tracking-tight">
            PineGen AI
          </span>
        </Link>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center w-full px-6 pt-4 pb-12 md:py-16">
        <motion.div
          initial={isMounted ? { opacity: 0, y: 12 } : undefined}
          animate={{ opacity: 1, y: 0 }}
          transition={
            isMounted ? { duration: 0.28, ease: "easeOut" } : { duration: 0 }
          }
          className="relative z-10 my-auto w-full max-w-[1000px] grid grid-cols-1 md:grid-cols-[1fr_430px] lg:grid-cols-[470px_450px] gap-8 sm:gap-10 md:gap-[72px] items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left Column: Value Proposition + Saved Idea */}
          <div className="w-full max-w-[470px] mx-auto md:mx-0">
            <h1 className="text-[32px] sm:text-[40px] lg:text-[44px] font-bold text-[#f3f4f6] leading-[1.16] tracking-[-0.025em]">
              Sign up and we’ll build
              <br />
              your idea right away
            </h1>

            {savedIdea ? (
              <div
                data-testid="saved-idea-card"
                className="mt-6 sm:mt-7 w-full rounded-[14px] bg-[#17191e] border border-[#22252d] px-5 py-4"
              >
                <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6e7480]">
                  YOUR IDEA · SAVED
                </div>
                <div className="mt-1.5 text-[16px] sm:text-[17px] font-semibold text-[#e5e7eb] leading-snug break-words">
                  {savedIdea}
                </div>
              </div>
            ) : null}

            <ul className="mt-6 sm:mt-7 space-y-2.5 sm:space-y-3 text-[15px] sm:text-[16px] text-[#9ca3af]">
              <li className="flex items-center gap-2.5">
                <span className="text-[#8e95a2] text-[15px] leading-none">✓</span>
                <span>5 free credits  </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#8e95a2] text-[15px] leading-none">✓</span>
                <span>Pine Script v6, checked to compile</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="text-[#8e95a2] text-[15px] leading-none">✓</span>
                <span>Backtest result in about a minute</span>
              </li>
            </ul>
          </div>

          {/* Right Column: Auth Card */}
          <div className="w-full max-w-[450px] mx-auto md:mx-0">
            {authCardContent}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AuthFlow;
