"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  PRICING_PLAN_UNAVAILABLE_CODE,
  isPricingPlanAvailable,
} from "@/app/lib/centralizedPricingPlans";
import getConfig from "@/app/utils/config";
import { normalizePaddlePlanParam } from "@/app/utils/paddlePriceMap";
import logger from "@/lib/logger";
import { ROUTES } from "@/lib/routes";
import { sanitizeAllowedReturnPath } from "@/lib/postLoginReturnUrl";

declare global {
  interface Window {
    Paddle?: {
      Environment?: {
        set: (env: "sandbox" | "production") => void;
      };
      Initialize: (options: {
        token: string;
        eventCallback?: (event: { name?: string }) => void;
      }) => void;
      Checkout: {
        open: (options: { transactionId: string }) => void;
      };
    };
  }
}

function PaddleCheckoutInner() {
  const searchParams = useSearchParams();
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [opening, setOpening] = useState(false);

  const context = useMemo(() => {
    const planRaw = searchParams.get("plan");
    const billing = (searchParams.get("billing") ?? "").toLowerCase().trim();
    const email = (searchParams.get("email") ?? "").trim();
    const returnPath =
      sanitizeAllowedReturnPath(searchParams.get("returnPath") ?? undefined) ??
      undefined;
    return {
      plan: normalizePaddlePlanParam(planRaw),
      billing: billing === "monthly" ? "monthly" : "yearly",
      email,
      returnPath,
    } as const;
  }, [searchParams]);
  const paddleTransactionId = (searchParams.get("_ptxn") ?? "").trim();
  const paddleClientToken = (
    getConfig().PADDLE_CLIENT_TOKEN ?? getConfig().PADDLE_ENV_ID ?? ""
  ).trim();

  const ensurePaddleLoaded = useCallback(async () => {
    if (typeof window === "undefined") return false;
    if (window.Paddle) return true;

    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector(
        'script[data-paddle-loader="true"]',
      ) as HTMLScriptElement | null;
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => reject(new Error("Failed to load Paddle.js")),
          { once: true },
        );
        return;
      }

      const script = document.createElement("script");
      script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
      script.async = true;
      script.dataset.paddleLoader = "true";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Paddle.js"));
      document.head.appendChild(script);
    });

    return Boolean(window.Paddle);
  }, []);

  const confirmPaddleTransaction = useCallback(async (transactionId: string) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/paddle/confirm", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId,
          returnPath: context.returnPath,
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as { redirect?: string; error?: string };
      if (res.status === 409) {
        return null;
      }
      if (!res.ok) {
        throw new Error(data?.error || "Failed to confirm Paddle payment.");
      }
      return data.redirect || "/payment/success?subscription=created";
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, [context.returnPath]);

  useEffect(() => {
    if (paddleTransactionId) {
      let cancelled = false;
      let checkoutDismissed = false;
      setFetching(true);
      setError(null);
      setCheckoutUrl(null);
      setRedirecting(false);

      (async () => {
        try {
          setOpening(true);
          const loaded = await ensurePaddleLoaded();
          if (!loaded || !window.Paddle) {
            throw new Error("Could not load Paddle checkout.");
          }
          if (!paddleClientToken) {
            throw new Error("Paddle client token is missing in public config.");
          }

          const isSandboxToken =
            paddleClientToken.toLowerCase().includes("sandbox") ||
            paddleClientToken.toLowerCase().startsWith("test_");
          window.Paddle.Environment?.set(isSandboxToken ? "sandbox" : "production");
          window.Paddle.Initialize({
            token: paddleClientToken,
            eventCallback: (event) => {
              const eventName = String(event?.name ?? "").toLowerCase();
              // If user closes/errors the checkout modal, leave this page
              // only when user closes the modal, leave this page
              // instead of hanging on the confirming loop.
              if (eventName === "checkout.closed") {
                checkoutDismissed = true;
                if (!cancelled) {
                  window.location.replace(ROUTES.PRICING);
                }
              }
            },
          });
          window.Paddle.Checkout.open({ transactionId: paddleTransactionId });

          setOpening(false);
          setConfirming(true);
          let redirect: string | null = null;
          const startedAt = Date.now();
          while (!redirect && Date.now() - startedAt < 5 * 60 * 1000) {
            if (cancelled || checkoutDismissed) return;
            redirect = await confirmPaddleTransaction(paddleTransactionId);
            if (!redirect) {
              await new Promise((r) => window.setTimeout(r, 2500));
            }
          }
          if (!redirect) {
            throw new Error("Payment confirmation timed out. Please try again.");
          }
          if (!cancelled) {
            setRedirecting(true);
            window.location.assign(redirect);
          }
        } catch (e: unknown) {
          const msg =
            e instanceof DOMException && e.name === "AbortError"
              ? "Payment confirmation timed out. Please refresh and try again."
              : e instanceof Error
                ? e.message
                : "Could not confirm Paddle payment.";
          if (!cancelled) {
            setError(msg);
          }
          logger.error(
            "Paddle transaction confirmation failed",
            e instanceof Error ? e : new Error(String(e)),
            { component: "PaddleCheckoutPage", function: "confirm" },
          );
        } finally {
          if (!cancelled) {
            setOpening(false);
          }
          if (!cancelled) {
            setConfirming(false);
          }
          if (!cancelled) {
            setFetching(false);
          }
        }
      })();

      return () => {
        cancelled = true;
      };
    }

    if (!isPricingPlanAvailable(context.plan)) {
      if (typeof window !== "undefined") {
        window.location.replace(ROUTES.PRICING);
      }
      return () => {};
    }

    let cancelled = false;
    setFetching(true);
    setError(null);
    setCheckoutUrl(null);
    setRedirecting(false);

    (async () => {
      let timeoutId: number | null = null;
      try {
        if (!context.email?.includes("@")) {
          if (!cancelled) {
            setError("Missing email. Start checkout from pricing or the app.");
            setFetching(false);
          }
          return;
        }

        const controller = new AbortController();
        timeoutId = window.setTimeout(() => controller.abort(), 15000);
        const res = await fetch("/api/paddle-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            planType: context.plan,
            billingType: context.billing,
            email: context.email,
            returnPath: context.returnPath,
          }),
          signal: controller.signal,
        });

        const data = (await res.json()) as {
          checkoutUrl?: string;
          error?: string;
          code?: string;
        };

        if (!res.ok || !data.checkoutUrl) {
          if (data?.code === PRICING_PLAN_UNAVAILABLE_CODE) {
            if (!cancelled) {
              window.location.replace(ROUTES.PRICING);
            }
            return;
          }
          throw new Error(data?.error || "Failed to start checkout.");
        }

        if (!cancelled) {
          setCheckoutUrl(data.checkoutUrl);
          const parsed = new URL(data.checkoutUrl, window.location.origin);
          const returnedTxn = (parsed.searchParams.get("_ptxn") ?? "").trim();
          const isPaddleReturnRoute =
            parsed.pathname === "/paddle-checkout";

          // Some Paddle setups return a payment link in the form
          // /paddle-checkout?_ptxn=... . Route to local return handler first,
          // then let the _ptxn branch open Paddle checkout and poll confirmation.
          if (isPaddleReturnRoute && returnedTxn) {
            if (!cancelled) {
              setRedirecting(true);
              const returnQuery = context.returnPath
                ? `&returnPath=${encodeURIComponent(context.returnPath)}`
                : "";
              window.location.assign(
                `/paddle-checkout?_ptxn=${encodeURIComponent(returnedTxn)}${returnQuery}`,
              );
            }
            return;
          }

          setRedirecting(true);
          window.location.assign(data.checkoutUrl);
        }
      } catch (e: unknown) {
        const msg =
          e instanceof DOMException && e.name === "AbortError"
            ? "Checkout request timed out. Please try again."
            : e instanceof Error
              ? e.message
              : "Could not load Paddle checkout.";
        if (!cancelled) {
          setError(msg);
        }
        logger.error(
          "Paddle checkout page failed",
          e instanceof Error ? e : new Error(String(e)),
          { component: "PaddleCheckoutPage", function: "bootstrap" },
        );
      } finally {
        if (timeoutId !== null) {
          window.clearTimeout(timeoutId);
        }
        if (!cancelled) {
          setConfirming(false);
        }
        if (!cancelled) {
          setFetching(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [confirmPaddleTransaction, context, ensurePaddleLoaded, paddleClientToken, paddleTransactionId]);
  const openCheckoutInSameTab = useCallback(() => {
    if (!checkoutUrl) return;
    setRedirecting(true);
    window.location.assign(checkoutUrl);
  }, [checkoutUrl]);
  const hideInternalLoaderDuringPaddleModal =
    Boolean(paddleTransactionId) && !error && (opening || confirming);

  return (
    <div className="min-h-[100dvh] bg-[#191919] text-white flex flex-col">
      <div className="flex-1 flex flex-col min-h-0 w-full">
        {error && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 max-w-md mx-auto px-6">
            <p className="text-sm text-red-200/95">{error}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center text-sm">
              <Link
                href={ROUTES.PRICING}
                className="rounded-full border border-white/15 px-5 py-2.5 text-white/90 hover:bg-white/[0.06]"
              >
                Try again
              </Link>
              <Link
                href="/support"
                className="rounded-full border border-white/15 px-5 py-2.5 text-white/90 hover:bg-white/[0.06]"
              >
                Support
              </Link>
            </div>
          </div>
        )}

        {!error && !hideInternalLoaderDuringPaddleModal && (
          <div className="flex-1 flex flex-col items-center justify-center px-6">
            <div className="flex flex-col items-center gap-4 text-center max-w-md">
              <span className="inline-block h-10 w-10 border-2 border-white/20 border-t-[#767EF6] rounded-full animate-spin" />
              <p className="text-sm text-[#FCFAFA]/85">
                {confirming
                  ? "Confirming Paddle payment..."
                  : opening
                  ? "Opening Paddle checkout..."
                  : fetching
                  ? "Preparing Paddle checkout..."
                  : redirecting
                    ? "Redirecting to Paddle checkout..."
                    : "Checkout is ready."}
              </p>
              {checkoutUrl && !redirecting && (
                <button
                  type="button"
                  onClick={openCheckoutInSameTab}
                  className="rounded-full border border-white/15 px-5 py-2.5 text-white/90 hover:bg-white/[0.06]"
                >
                  Continue to Paddle
                </button>
              )}
            </div>
          </div>
        )}
        {!error && hideInternalLoaderDuringPaddleModal && (
          <div className="flex-1" aria-live="polite">
            <span className="sr-only">Paddle checkout is loading.</span>
          </div>
        )}
      </div>
    </div>
  );
}

function PaddleCheckoutFallback() {
  return (
    <div className="min-h-[100dvh] bg-[#191919] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <span className="inline-block h-10 w-10 border-2 border-white/20 border-t-[#767EF6] rounded-full animate-spin" />
        <p className="text-sm text-[#FCFAFA]/75">Loading...</p>
      </div>
    </div>
  );
}

export default function PaddleCheckoutPage() {
  return (
    <Suspense fallback={<PaddleCheckoutFallback />}>
      <PaddleCheckoutInner />
    </Suspense>
  );
}
