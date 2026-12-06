import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { verifyPaymentRecoveryToken } from "@/lib/paymentRecoveryToken";
import { serverLogger } from "@/lib/serverLogger";

export const dynamic = "force-dynamic";

function extractDirectFailureReason(
  session: Stripe.Checkout.Session
): string | null {
  if (session.payment_intent && typeof session.payment_intent === "object") {
    const msg = session.payment_intent.last_payment_error?.message;
    if (msg) return msg;
  }

  if (session.setup_intent && typeof session.setup_intent === "object") {
    const msg = session.setup_intent.last_setup_error?.message;
    if (msg) return msg;
  }

  return null;
}

// Fallback: Look up the customer's most recent failed intent since open sessions don't link them directly.
async function findFailureReasonByCustomer(
  stripe: Stripe,
  customerId: string,
  sessionId: string
): Promise<string | null> {
  const [piList, siList] = await Promise.all([
    stripe.paymentIntents.list({
      customer: customerId,
      limit: 10,
    }),
    stripe.setupIntents.list({
      customer: customerId,
      limit: 10,
    }),
  ]);

  const failedPis = piList.data.filter((pi) => pi.last_payment_error?.message);
  const failedSis = siList.data.filter((si) => si.last_setup_error?.message);

  const metadataMatchPi = failedPis.find(
    (pi) => pi.metadata?.checkout_session_id === sessionId
  );
  if (metadataMatchPi) {
    return metadataMatchPi.last_payment_error!.message!;
  }

  const metadataMatchSi = failedSis.find(
    (si) => si.metadata?.checkout_session_id === sessionId
  );
  if (metadataMatchSi) {
    return metadataMatchSi.last_setup_error!.message!;
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id") || "";
    const recovery = searchParams.get("recovery") || "";

    if (!sessionId) {
      return NextResponse.json(
        { error: "session_id is required" },
        { status: 400 }
      );
    }

    const claims = verifyPaymentRecoveryToken(recovery);
    if (!claims || claims.sid !== sessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stripe = getStripe();

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent", "setup_intent"],
    });

    let failureReason = extractDirectFailureReason(session);

    if (!failureReason && session.customer && typeof session.customer === "string") {
      failureReason = await findFailureReasonByCustomer(
        stripe,
        session.customer,
        sessionId
      );
    }

    return NextResponse.json({ failureReason });
  } catch (error: any) {
    await serverLogger.error(
      "Error retrieving checkout session failure reason",
      error
    );
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}