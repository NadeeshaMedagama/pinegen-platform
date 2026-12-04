"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { consumeAnalyticsToken } from "./actions";
import { trackEmailSignupAnalytics } from "@/lib/analytics";

export default function VerifiedClient({
  safeDestination,
  token,
}: {
  safeDestination: string;
  token: string;
}) {
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    
    async function processAnalytics() {
      try {
        const success = await consumeAnalyticsToken(token);
        if (success) {
          trackEmailSignupAnalytics();
        }
      } catch (err) {
        console.error("Failed to track analytics", err);
      } finally {
        timeoutId = setTimeout(() => {
          window.location.replace(safeDestination);
        }, 500);
      }
    }

    processAnalytics();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [safeDestination, token]);

  return (
    <div className="relative z-50 w-full max-w-[500px] rounded-[32px] bg-dark-light p-8 md:p-12 border border-white/5 animate-in fade-in duration-500">
      <div className="flex flex-col items-center justify-center text-center">
        <Loader2 className="h-10 w-10 md:h-12 md:w-12 text-[#7c7fff] animate-spin mb-8 md:mb-10 mx-auto" />
        <h1 className="mb-4 md:mb-6 text-2xl md:text-[32px] font-bold tracking-tight text-[#7c7fff]">
          Account Verified!
        </h1>
        <p className="text-base md:text-[18px] text-white/70">
          Taking you to the app...
        </p>
      </div>
    </div>
  );
}
