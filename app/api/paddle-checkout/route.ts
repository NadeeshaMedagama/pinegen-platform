import { NextRequest, NextResponse } from "next/server";
import {
  PRICING_PLAN_UNAVAILABLE_CODE,
  isPricingPlanAvailable,
} from "@/app/lib/centralizedPricingPlans";
import {
  getPaddlePriceId,
  normalizePaddlePlanParam,
} from "@/app/utils/paddlePriceMap";
import { sanitizeAllowedReturnPath } from "@/lib/postLoginReturnUrl";

interface PaddleCheckoutRequestBody {
  planType?: string;
  billingType?: string;
  email?: string;
  returnPath?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { planType, billingType, email, returnPath: returnPathFromBody } =
      (await request.json()) as PaddleCheckoutRequestBody;

    const checkoutReturnPath = sanitizeAllowedReturnPath(returnPathFromBody);

    const normalizedPlan = normalizePaddlePlanParam(planType);
    const normalizedBilling =
      (billingType ?? "").toLowerCase() === "monthly" ? "monthly" : "yearly";

    if (!isPricingPlanAvailable(normalizedPlan)) {
      return NextResponse.json(
        {
          error: "This plan is not available for purchase.",
          code: PRICING_PLAN_UNAVAILABLE_CODE,
        },
        { status: 403 },
      );
    }

    const priceId = getPaddlePriceId(
      normalizedPlan,
      normalizedBilling,
    );

    if (!priceId) {
      return NextResponse.json(
        {
          error:
            "Paddle priceId is not configured for this plan/billing. Please contact support.",
        },
        { status: 400 },
      );
    }

    const apiKey = process.env.PADDLE_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Paddle API key is not configured on the server." },
        { status: 500 },
      );
    }

    const body = {
      items: [
        {
          // Catalog item: Paddle-hosted checkout using a configured priceId.
          // This avoids any “custom/dynamic price” transaction items.
          price_id: priceId,
          quantity: 1,
        },
      ],
      collection_mode: "automatic",
      customer: email
        ? {
            email,
          }
        : undefined,
      custom_data: {
        planType: normalizedPlan,
        billingType: normalizedBilling,
        email: email?.trim().toLowerCase(),
        source: "pinegen-paddle-fallback",
        ...(checkoutReturnPath ? { returnPath: checkoutReturnPath } : {}),
      },
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const response = await fetch("https://api.paddle.com/transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      const detail = String(data?.error?.detail || data?.message || "").toLowerCase();
      const isVendorCheckoutBlocked =
        response.status === 403 &&
        (detail.includes("checkout creation is blocked for this vendor") ||
          detail.includes("blocked for this vendor"));

      return NextResponse.json(
        {
          error: isVendorCheckoutBlocked
            ? "Paddle checkout is blocked for this vendor/account in the current environment. For local testing use Paddle sandbox keys/tokens/price IDs, and for production approve your payment-link domain in Paddle checkout settings."
            : data?.error?.detail ||
              data?.message ||
              "Failed to create Paddle transaction.",
        },
        { status: response.status || 500 },
      );
    }

    const transactionId =
      data?.data?.id || data?.id || null;
    const apiCheckoutUrl =
      data?.data?.checkout?.url || data?.checkout?.url || null;

    // Use Paddle API returned checkout URL directly.
    // Hosted checkout links (hsc_*) are not available in all Paddle accounts.
    const checkoutUrl = apiCheckoutUrl;

    if (!checkoutUrl) {
      return NextResponse.json(
        {
          error:
            "Paddle transaction created but no checkout URL was returned by Paddle API.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ checkoutUrl });
  } catch (error: any) {
    if (error?.name === "AbortError") {
      return NextResponse.json(
        { error: "Paddle API timeout while creating checkout transaction." },
        { status: 504 },
      );
    }
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Unexpected error while creating Paddle checkout transaction.",
      },
      { status: 500 },
    );
  }
}
