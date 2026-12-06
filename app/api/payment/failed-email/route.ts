import { NextRequest, NextResponse } from "next/server";
import { sendPaymentFailedEmailFromVerifiedSessionId } from "@/lib/paymentFailedEmail";
import { getTrustedClientIp } from "@/lib/geo/public-api-guard";
import { serverLogger } from "@/lib/serverLogger";
import { checkRateLimit } from "@/lib/serverHealthMonitor";

const FAILED_EMAIL_RATE_LIMIT_THRESHOLD = 20;

function statusForVerificationError(error?: string): number {
  if (error === "Checkout session not found") {
    return 404;
  }
  if (error === "Invalid payment recovery authorization") {
    return 403;
  }
  if (
    error === "Invalid checkout session ID" ||
    error === "Checkout session is not eligible for a failure email" ||
    error === "Recipient email not found on checkout session"
  ) {
    return 400;
  }
  return 500;
}

function checkFailedEmailRateLimit(
  clientIp: string,
): { allowed: boolean; reason?: string } {
  const result = checkRateLimit(`payment-failed-email:${clientIp}`);
  if (!result.allowed) return result;

  const now = Date.now();
  const g = globalThis as {
    __pinegenFailedEmailRate?: Map<string, { count: number; resetTime: number }>;
  };
  if (!g.__pinegenFailedEmailRate) {
    g.__pinegenFailedEmailRate = new Map();
  }
  const buckets = g.__pinegenFailedEmailRate;
  const record = buckets.get(clientIp);

  if (!record || now > record.resetTime) {
    buckets.set(clientIp, { count: 1, resetTime: now + 60_000 });
    return { allowed: true };
  }

  record.count += 1;
  if (record.count > FAILED_EMAIL_RATE_LIMIT_THRESHOLD) {
    return {
      allowed: false,
      reason: "Rate limit exceeded for payment recovery emails.",
    };
  }

  return { allowed: true };
}

export async function POST(request: NextRequest) {
  try {
    const clientIp = getTrustedClientIp(request);
    if (process.env.NODE_ENV === "production" && !clientIp) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const rateLimit = checkFailedEmailRateLimit(clientIp || "unknown");
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: rateLimit.reason || "Rate limit exceeded." },
        { status: 429 },
      );
    }

    const body = (await request.json()) as {
      sessionId?: string | null;
      recovery?: string | null;
    };

    const sessionId = String(body.sessionId ?? "").trim();
    const recovery = String(body.recovery ?? "").trim();
    if (!sessionId) {
      return NextResponse.json(
        { error: "Checkout session ID is required." },
        { status: 400 },
      );
    }
    if (!recovery) {
      return NextResponse.json(
        { error: "Payment recovery authorization is required." },
        { status: 400 },
      );
    }

    const result = await sendPaymentFailedEmailFromVerifiedSessionId(
      sessionId,
      recovery,
    );

    if (result.skipped) {
      return NextResponse.json({ success: true, skipped: true });
    }

    if (!result.success) {
      const status = statusForVerificationError(result.error);
      if (status >= 500) {
        await serverLogger.error(
          "Failed to send payment failed email",
          new Error(result.error || "Send failed"),
          { sessionId },
          request,
        );
      }
      return NextResponse.json(
        { error: result.error || "Failed to send email." },
        { status },
      );
    }

    return NextResponse.json({ success: true, skipped: false });
  } catch (error: unknown) {
    await serverLogger.error(
      "Payment failed email route error",
      error instanceof Error ? error : new Error(String(error)),
      {},
      request,
    );
    return NextResponse.json(
      { error: "Failed to process payment failed email." },
      { status: 500 },
    );
  }
}
