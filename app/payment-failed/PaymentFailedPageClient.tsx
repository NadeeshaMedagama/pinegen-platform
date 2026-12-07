"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { PaymentErrorModal } from "@/app/components/PaymentErrorModal";
import { normalizePaddlePlanParam } from "@/app/utils/paddlePriceMap";
import {
  buildPaymentSuccessRetryUrl,
  sanitizePaymentFromPath,
} from "@/lib/paymentRecoveryUrl";
import type { PaymentFailedPageContext } from "@/lib/paymentRecoveryToken";

type PaymentFailedPageClientProps = PaymentFailedPageContext;

function PaymentFailedPageInner({
  sessionId: trustedSessionId,
  recovery: trustedRecovery,
  isActivationFailure,
}: PaymentFailedPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [paddleError, setPaddleError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(trustedSessionId && trustedRecovery));

  // Fetch the exact failure reason from Stripe via our API endpoint
  useEffect(() => {
    if (!trustedSessionId || !trustedRecovery) return;

    setIsLoading(true);
    const controller = new AbortController();

    fetch(
      `/api/payment/failure-reason?session_id=${encodeURIComponent(
        trustedSessionId,
      )}&recovery=${encodeURIComponent(trustedRecovery)}`,
      {
        method: "GET",
        signal: controller.signal,
      },
    )
      .then(async (res) => {
        if (!res.ok) {
          setIsLoading(false);
          return;
        }
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (data.failureReason) {
          setPaymentError(data.failureReason);
        }
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [trustedRecovery, trustedSessionId]);

  useEffect(() => {
    if (!trustedSessionId || !trustedRecovery) return;

    const controller = new AbortController();

    void fetch("/api/payment/failed-email", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: trustedSessionId,
        recovery: trustedRecovery,
      }),
      signal: controller.signal,
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
    });

    return () => controller.abort();
  }, [trustedRecovery, trustedSessionId]);

  const context = useMemo(() => {
    const planRaw = searchParams.get("plan");
    const billing = (searchParams.get("billing") ?? "").toLowerCase().trim();
    const email = searchParams.get("email") ?? "";
    const type = (searchParams.get("type") ?? "subscription").toLowerCase();

    return {
      type,
      plan: normalizePaddlePlanParam(planRaw),
      billing: billing === "monthly" ? "monthly" : "yearly",
      email,
    } as const;
  }, [searchParams]);

  const from = sanitizePaymentFromPath(
    searchParams.get("from"),
    (searchParams.get("type") ?? "subscription") === "extra-generations"
      ? "/app"
      : "/pricing",
  );
  const canRetryActivation = Boolean(
    trustedSessionId || searchParams.get("subscription"),
  );

  const canUsePaddle = !isActivationFailure && context.type === "subscription" && context.email.includes("@");

  const message = useMemo(() => {
    if (paddleError) return paddleError;
    if (isActivationFailure) {
      return "Your payment went through, but we couldn't activate your account yet. Try again or contact support.";
    }
    if (!context.email?.includes("@")) {
      return "We couldn't find your email. Please return to pricing and start checkout again.";
    }
    if (paymentError) {
      const suffix = canUsePaddle ? "You can try again, or use Paddle to finish your subscription.": "You can try again.";
      return paymentError.endsWith(".") ? `${paymentError} ${suffix}` : `${paymentError}. ${suffix}`;
    }
    if (context.type !== "subscription") {
      return "Payment could not be completed. Return to the app or pricing to try again.";
    }
    return "We couldn't complete your payment. Try again with your card, or use Paddle to finish your subscription.";
  }, [context, paddleError, paymentError, isActivationFailure, canUsePaddle]);

  const handleTryPaddle = useCallback(() => {
    if (context.type !== "subscription" || !context.email?.includes("@"))
      return;
    setPaddleError(null);
    setPaymentError(null);
    const qp = new URLSearchParams({
      plan: context.plan,
      billing: context.billing,
      email: context.email,
    });
    router.push(`/paddle-checkout?${qp.toString()}`);
  }, [context, router]);

  const dismissToFrom = useCallback(() => {
    router.replace(from);
  }, [router, from]);

  const tryAgain = useCallback(() => {
    if (isActivationFailure && canRetryActivation) {
      router.replace(
        buildPaymentSuccessRetryUrl(searchParams, {
          sessionId: trustedSessionId,
          recovery: trustedRecovery,
        }),
      );
      return;
    }
    router.replace(from);
  }, [
    canRetryActivation,
    from,
    isActivationFailure,
    router,
    searchParams,
    trustedRecovery,
    trustedSessionId,
  ]);

  return (
    <div className="min-h-[100dvh] bg-[#191919]">
      <PaymentErrorModal
        message={message}
        onDismiss={dismissToFrom}
        secondaryAction={{
          label:
            isActivationFailure && canRetryActivation
              ? "Retry activation"
              : "Try again",
          onClick: tryAgain,
        }}
        onUsePaddle={canUsePaddle ? handleTryPaddle : undefined}
        isLoading={isLoading}
      />
    </div>
  );
}

export default function PaymentFailedPageClient(props: PaymentFailedPageClientProps) {
  return (
    <Suspense fallback={null}>
      <PaymentFailedPageInner {...props} />
    </Suspense>
  );
}
