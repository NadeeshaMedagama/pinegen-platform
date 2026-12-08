"use client";

import { useEffect, Suspense, useState, useCallback } from "react";
import { Loader2, XCircle, Mail } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

// -----------------------------------------------------------------------------
// Component: RegistrationSuccessInner
// Description: Handles the UI state during the email verification process.
// It directly redirects to the backend verification endpoint to ensure proper
// cookie handling, avoiding the "spinning loop" issue caused by client-side fetches.
// -----------------------------------------------------------------------------
function RegistrationSuccessInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const error = searchParams.get("error");
  
  // State to manage UI rendering: 'verifying' (initial) or 'error' (missing/invalid token)
  const [status, setStatus] = useState<"verifying" | "error">("verifying");
  
  // State for the "Resend Verification Email" feature
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (error) {
      console.warn("Verification failed from redirect:", error);
      setStatus("error");
      return;
    }

    // Top-level browser navigation is used instead of fetch() to prevent ITP 
    // (Intelligent Tracking Prevention) from dropping the authentication cookie 
    // set during the 302 redirect by the API.
    if (!token) {
      console.warn("Verification failed: No token found in search parameters");
      setStatus("error");
      return;
    }

    // Immediately redirect to the API endpoint which handles the verification
    // and naturally redirects the user to the app upon success.
    window.location.replace(`/api/auth/verify?token=${token}`);
  }, [token, error]);

  // Handle the action of resending the verification email
  const handleResend = useCallback(async () => {
    if (!email) return;
    setResending(true);
    
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      
      if (res.ok) {
        setResendSuccess(true);
      } else {
        console.error("Failed to resend verification email.");
      }
    } catch (error) {
      console.error("Exception during resend verification:", error);
    } finally {
      setResending(false);
    }
  }, [email]);

  return (
    <div className="relative z-[100] flex min-h-screen items-center justify-center bg-dark p-4 md:p-6 font-sans text-white">
      {/* Container Card with responsive styling and smooth animations */}
      <div className="relative z-50 w-full max-w-[500px] rounded-[32px] bg-dark-light p-8 md:p-12 border border-white/5 animate-in fade-in duration-500">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="animate-in fade-in duration-500 zoom-in-95 w-full">
            
            {/* Verifying State: Displayed briefly before the redirect occurs */}
            {status === "verifying" && (
              <>
                <Loader2 className="h-10 w-10 md:h-12 md:w-12 text-[#7c7fff] animate-spin mb-8 md:mb-10 mx-auto" />
                <h1 className="mb-4 md:mb-6 text-2xl md:text-[32px] font-bold tracking-tight text-[#7c7fff]">
                  Verifying your account...
                </h1>
                <p className="text-base md:text-[18px] text-white/70">
                  Please wait while we confirm your email and redirect you.
                </p>
              </>
            )}

            {/* Error State: Displayed if token is missing or invalid */}
            {status === "error" && (
              <>
                <XCircle className="h-10 w-10 md:h-12 md:w-12 text-red-500 mb-6 md:mb-8 mx-auto" />
                <h1 className="mb-4 text-2xl md:text-[32px] font-bold tracking-tight text-red-400">
                  Verification Failed
                </h1>
                <p className="text-base md:text-[18px] text-white/70 mb-8">
                  {error || "The verification link is invalid, expired, or missing."}
                </p>
                
                {/* Fallback Option: "Send me a new link" UI */}
                {resendSuccess ? (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-6">
                    <p className="text-green-400 font-medium">New verification link sent!</p>
                    <p className="text-sm text-green-400/80 mt-1">Please check your inbox.</p>
                  </div>
                ) : (
                  <div className="w-full flex flex-col gap-4 mb-8 text-left">
                    <label className="text-sm text-white/80 font-medium px-1">Email Address</label>
                    <input 
                      type="email" 
                      placeholder="Enter your email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-[#212121] border border-[#565869] rounded-xl text-white focus:outline-none focus:border-[#7c7fff] transition-colors"
                      aria-label="Email Address for Resend"
                    />
                    <button
                      onClick={handleResend}
                      disabled={!email || resending}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#212121] border border-[#565869] hover:bg-[#2a2a2a] disabled:opacity-50 text-white rounded-xl font-medium transition-all"
                      aria-label="Send new verification link"
                    >
                      {resending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mail className="w-5 h-5" />}
                      Send me a new link
                    </button>
                  </div>
                )}

                {/* Back to Login Fallback */}
                <button
                  onClick={() => router.push("/login")}
                  className="w-full px-8 py-3 bg-[#7c7fff] hover:bg-[#6b6eff] text-white rounded-xl font-bold transition-all"
                  aria-label="Navigate back to login"
                >
                  Back to Login
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Page: RegistrationSuccessPage
// Description: Wrapper component for the success page utilizing Suspense for 
// handling search parameters safely in Next.js App Router.
// -----------------------------------------------------------------------------
export default function RegistrationSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
      <RegistrationSuccessInner />
    </Suspense>
  );
}
