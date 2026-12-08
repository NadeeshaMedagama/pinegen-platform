"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import LoadingAnimation from "@/app/components/LoadingAnimation";

const OPENER_CLOSE_FALLBACK_MS = 300;
const IFRAME_PARENT_FALLBACK_MS = 4000;

function GoogleAuthCompleteLoading() {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#111] text-white"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoadingAnimation size="large" color="#ffffff" />
      <p className="text-sm text-gray-400">Signing you in…</p>
    </div>
  );
}

function GoogleAuthCompleteContent() {
  const searchParams = useSearchParams();
  const authResult = searchParams.get("authResult") || "login";
  const attemptId = searchParams.get("attemptId") || "";
  const rawReturnUrl = searchParams.get("returnUrl") || "/app";
  const returnUrl = isAllowedPostLoginReturnUrl(rawReturnUrl)
    ? rawReturnUrl
    : "/app";

  useEffect(() => {
    if (typeof window === "undefined") return;

    const payload = {
      type: "GOOGLE_AUTH_COMPLETED",
      authResult,
      attemptId,
      returnUrl,
      at: Date.now(),
    };

    const timeoutIds: number[] = [];

    const schedule = (fn: () => void, delayMs: number) => {
      const id = window.setTimeout(fn, delayMs);
      timeoutIds.push(id);
      return id;
    };

    const goToReturnUrl = () => {
      window.location.replace(returnUrl);
    };

    const goParentToReturnUrl = () => {
      if (window.parent && window.parent !== window) {
        window.parent.location.replace(returnUrl);
        return;
      }
      goToReturnUrl();
    };

    try {
      localStorage.setItem("google_auth_completed", JSON.stringify(payload));
    } catch {}

    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(payload, window.location.origin);
      }
    } catch {}
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, window.location.origin);
      }
    } catch {}

    schedule(() => {
      if (window.opener && !window.opener.closed) {
        window.close();
        schedule(() => {
          if (!window.closed) {
            goToReturnUrl();
          }
        }, OPENER_CLOSE_FALLBACK_MS);
        return;
      }

      if (window.parent && window.parent !== window) {
        // Parent modal should navigate; fallback if message/handoff fails.
        schedule(goParentToReturnUrl, IFRAME_PARENT_FALLBACK_MS);
        return;
      }

      goToReturnUrl();
    }, 0);

    return () => {
      timeoutIds.forEach((id) => window.clearTimeout(id));
    };
  }, [attemptId, authResult, returnUrl]);

  return <GoogleAuthCompleteLoading />;
}

export default function GoogleAuthCompletePage() {
  return (
    <Suspense fallback={<GoogleAuthCompleteLoading />}>
      <GoogleAuthCompleteContent />
    </Suspense>
  );
}
