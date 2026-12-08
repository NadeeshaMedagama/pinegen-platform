"use client";

import { useEffect, useState, Suspense, useRef } from "react";
import { useSearchParams } from "next/navigation";

import { buildPaymentFailedUrlFromSearchParams } from "@/lib/paymentRecoveryUrl";

function PaymentSuccessPageInner() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [showExtraGen, setShowExtraGen] = useState(false);
  const [generations, setGenerations] = useState(0);
  const [packageName, setPackageName] = useState("");
  const [loadingMessage, setLoadingMessage] = useState(
    "Processing your payment...",
  );
  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    const params = new URLSearchParams(queryString);
    const gens = params.get("generations");
    const pkg = params.get("package");
    if (gens && parseInt(gens, 10) > 0) {
      const sessionId = params.get("session_id");
      const parsedGens = parseInt(gens, 10);

      const run = async () => {
        if (!sessionId) {
          
          window.location.href = buildPaymentFailedUrlFromSearchParams(params);
          return;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);
        try {
          const res = await fetch("/api/payment/success", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (!res.ok) {
            
            const data = (await res.json().catch(() => ({}))) as {
              redirect?: string;
            };
            window.location.href =
              data.redirect || buildPaymentFailedUrlFromSearchParams(params);
            return;
          }
        } catch {
          
          window.location.href = buildPaymentFailedUrlFromSearchParams(params);
          return;
        } finally {
          clearTimeout(timeoutId);
        }

        
        setGenerations(parsedGens);
        setPackageName(pkg || "");
        setShowExtraGen(true);
        setTimeout(() => {
          window.location.href = "/app?payment=success";
        }, 2000);
      };

      void run();
      return;
    }

    const subscriptionCreated = params.get("subscription");
    if (subscriptionCreated === "created") {
      
      setLoadingMessage("Your subscription is being activated...");
      setTimeout(() => {
        window.location.href = "/app?payment=success";
      }, 2000);
      return;
    }

    const sessionId = params.get("session_id");
    if (!sessionId) {
      
      window.location.href = buildPaymentFailedUrlFromSearchParams(params);
      return;
    }

    const processPayment = async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch("/api/payment/success", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
          signal: controller.signal,
        });
        const data = await res.json();
        clearTimeout(timeoutId);
        if (data.success && data.autoLogin) {
          
          setLoadingMessage("Payment successful! Redirecting to app...");
          setTimeout(() => {
            window.location.href = data.redirect || "/app?payment=success";
          }, 2000);
        } else if (data.redirect) {
          
          window.location.href = data.redirect;
        } else {
          
          window.location.href = buildPaymentFailedUrlFromSearchParams(params);
        }
      } catch {
        
        window.location.href = buildPaymentFailedUrlFromSearchParams(params);
      } finally {
        clearTimeout(timeoutId);
      }
    };
    void processPayment();
  }, [queryString]);

  if (showExtraGen) {
    return (
      <div className="min-h-[calc(100vh-20px)] flex items-center justify-center bg-[#191919] text-white">
        <div className="text-center bg-[#222] p-8 rounded-2xl">
          <svg
            className="h-12 w-12 mx-auto mb-4 text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <h1 className="text-2xl font-bold mb-2">Thank you!</h1>
          <p className="mb-2">
            Your purchase of <b>{generations}</b> extra credits
            {packageName ? ` for the ${packageName} package` : ""} was
            successful.
          </p>
          <p className="mb-6 text-gray-400">
            The extra generations have been added to your account.
          </p>
          <p className="text-green-400 font-semibold">Redirecting to chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-20px)] flex items-center justify-center bg-[#191919] text-white">
      <div className="text-center">
        <svg
          className="animate-spin h-8 w-8 mx-auto mb-4 text-white"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
            fill="none"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v8z"
          />
        </svg>
        <h1 className="text-xl font-semibold">{loadingMessage}</h1>
        <p className="mt-2 text-green-400">
          Payment successful! Redirecting to chat...
        </p>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense>
      <PaymentSuccessPageInner />
    </Suspense>
  );
}
