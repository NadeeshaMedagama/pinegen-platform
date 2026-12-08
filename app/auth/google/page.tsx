"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import getConfig from "@/app/utils/config";
import { isAllowedPostLoginReturnUrl } from "@/lib/postLoginReturnUrl";
import { isIOSSafari } from "@/lib/browserUtils";

interface IdConfiguration {
  client_id: string;
  auto_select?: boolean;
  callback?: (response: { credential?: string }) => void;
  login_uri?: string;
  ux_mode?: "popup" | "redirect";
  state?: string;
  context?: string;
  use_fedcm_for_prompt?: boolean;
  use_fedcm_for_button?: boolean;
}


function GoogleAuthPageContent() {
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [bootstrapping, setBootstrapping] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const attemptId = searchParams.get("attemptId") || "";
  const fallbackDoneRef = useRef(false);

  const returnUrl = useMemo(() => {
    const value = searchParams.get("returnUrl");
    if (!value) return "/app";
    return isAllowedPostLoginReturnUrl(value) ? value : "/app";
  }, [searchParams]);

  const bridgeUrl = useMemo(() => {
    return `/auth/google/complete?returnUrl=${encodeURIComponent(returnUrl)}${attemptId ? `&attemptId=${encodeURIComponent(attemptId)}` : ""}`;
  }, [returnUrl, attemptId]);

  const passthroughData = useMemo(() => {
    const passthroughKeys = [
      "anonId",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "utmSource",
      "utmMedium",
      "utmCampaign",
      "utmTerm",
      "utmContent",
    ] as const;
    const data: Record<string, string> = {};
    passthroughKeys.forEach((key) => {
      const value = searchParams.get(key);
      if (value) data[key] = value;
    });
    return data;
  }, [searchParams]);

  // Save authentication parameters to a cookie for Safari redirect flow
  useEffect(() => {
    if (!isIOSSafari()) return;

    const state = {
      returnUrl: bridgeUrl,
      ...passthroughData,
    };
    document.cookie = `google_auth_state=${encodeURIComponent(JSON.stringify(state))}; path=/; max-age=3600; SameSite=None; Secure`;
  }, [bridgeUrl, passthroughData]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const clientId = getConfig().GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError("Google sign-in is not configured. Please contact support.");
      setBootstrapping(false);
      return;
    }

    const showFallbackButton = (google: NonNullable<typeof window.google>) => {
      if (fallbackDoneRef.current) return;
      const container = document.getElementById("google-signin-btn");
      if (!container) return;
      fallbackDoneRef.current = true;
      container.innerHTML = "";
      const w = Math.min(400, Math.max(280, window.innerWidth - 40));
      google.accounts.id.renderButton(container, {
        type: "standard",
        theme: "filled_black",
        size: "medium",
        text: "continue_with",
        shape: "pill",
        logo_alignment: "left",
        width: String(w),
      });
      setBootstrapping(false);
    };

    const initialize = () => {
      const google = window.google;
      if (!google?.accounts?.id) return;

      const initParams: IdConfiguration = {
        client_id: clientId,
        auto_select: false,
        use_fedcm_for_prompt: false,
        use_fedcm_for_button: false,
        context: "signin",
      };

      if (isIOSSafari()) {
        // GIS redirect flow requires absolute URL for login_uri (must match registered redirect URI exactly)
        const absoluteLoginUri = `${window.location.origin}/api/auth/google`;
        
        initParams.ux_mode = "redirect";
        initParams.login_uri = absoluteLoginUri;
      } else {
        initParams.callback = (response: { credential?: string }) => {
          if (!response?.credential) {
            setError("Google sign-in failed. Please try again.");
            setIsSubmitting(false);
            return;
          }

          setError("");
          setIsSubmitting(true);
          const form = document.createElement("form");
          form.method = "POST";
          form.action = "/api/auth/google";
          form.style.display = "none";

          const appendField = (name: string, value: string) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = value;
            form.appendChild(input);
          };

          appendField("credential", response.credential);
          appendField("returnUrl", bridgeUrl);
          Object.entries(passthroughData).forEach(([key, value]) => {
            appendField(key, value);
          });

          document.body.appendChild(form);
          form.submit();
        };
      }

      google.accounts.id.initialize(initParams);

      const notify = (notification: {
        isNotDisplayed: () => boolean;
        isSkippedMoment: () => boolean;
        isDismissedMoment: () => boolean;
      }) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          showFallbackButton(google);
          return;
        }
        if (notification.isDismissedMoment()) {
          showFallbackButton(google);
        }
      };

      google.accounts.id.prompt(notify);

      const quickReveal = window.setTimeout(() => setBootstrapping(false), 450);
      const forceFallback = window.setTimeout(() => {
        if (!fallbackDoneRef.current) {
          showFallbackButton(google);
        }
      }, 2600);

      return () => {
        window.clearTimeout(quickReveal);
        window.clearTimeout(forceFallback);
      };
    };

    let cleanupReveal: (() => void) | undefined;

    const run = () => {
      cleanupReveal = initialize() as (() => void) | undefined;
    };

    if (window.google?.accounts?.id) {
      run();
      return () => cleanupReveal?.();
    }

    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    ) as HTMLScriptElement | null;

    if (existing) {
      const interval = window.setInterval(() => {
        if (window.google?.accounts?.id) {
          window.clearInterval(interval);
          run();
        }
      }, 100);
      const timeout = window.setTimeout(() => window.clearInterval(interval), 8000);
      return () => {
        window.clearInterval(interval);
        window.clearTimeout(timeout);
        cleanupReveal?.();
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = run;
    script.onerror = () => {
      setError("Unable to load Google sign-in. Please try again.");
      setBootstrapping(false);
    };
    document.head.appendChild(script);

    return () => cleanupReveal?.();
  }, [returnUrl, searchParams, attemptId]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const signalCancelled = () => {
      if (isSubmitting) return;
      const payload = {
        type: "GOOGLE_AUTH_CANCELLED",
        attemptId,
        at: Date.now(),
      };
      try {
        localStorage.setItem("google_auth_cancelled", JSON.stringify(payload));
      } catch {
        /* ignore */
      }
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(payload, window.location.origin);
        }
      } catch {
        /* ignore */
      }
    };

    window.addEventListener("beforeunload", signalCancelled);
    return () => window.removeEventListener("beforeunload", signalCancelled);
  }, [attemptId, isSubmitting]);

  return (
    <main className="min-h-screen bg-[#111] text-white flex items-center justify-center px-6">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1b1b1d] p-6 sm:p-8">
        <div className="relative w-full min-h-[48px] flex justify-center">
          {bootstrapping && !error && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-[1] flex justify-center"
              role="status"
              aria-live="polite"
              aria-label="Preparing Google sign-in"
            >
              <div className="h-12 w-full max-w-sm rounded-[999px] border border-[#565869] bg-[#2B2B2E] animate-pulse" />
            </div>
          )}
          <div
            id="google-signin-btn"
            className="relative z-[2] flex min-h-[48px] w-full justify-center overflow-visible px-1"
          />
        </div>

        {bootstrapping && !error && (
          <p className="text-xs text-center text-white/50 mt-4">
            Opening Google sign-in…
          </p>
        )}

        {isSubmitting && !error && (
          <p className="text-xs text-center text-white/60 mt-4">
            Completing sign-in…
          </p>
        )}

        {error && (
          <p className="text-sm text-red-400 text-center mt-4">{error}</p>
        )}
      </section>
    </main>
  );
}

function GoogleAuthPageFallback() {
  return (
    <main className="min-h-screen bg-[#111] text-white flex items-center justify-center px-6">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#1b1b1d] p-6 sm:p-8">
        <div className="relative w-full min-h-[48px] flex justify-center">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-[1] flex justify-center"
            role="status"
            aria-live="polite"
            aria-label="Preparing Google sign-in"
          >
            <div className="h-12 w-full max-w-sm rounded-[999px] border border-[#565869] bg-[#2B2B2E] animate-pulse" />
          </div>
        </div>
        <p className="text-xs text-center text-white/50 mt-4">
          Opening Google sign-in…
        </p>
      </section>
    </main>
  );
}

export default function GoogleAuthPage() {
  return (
    <Suspense fallback={<GoogleAuthPageFallback />}>
      <GoogleAuthPageContent />
    </Suspense>
  );
}
