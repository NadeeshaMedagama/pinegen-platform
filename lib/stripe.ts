/**
 * Stripe client initialization
 * Initializes Stripe at runtime (not build time) to avoid requiring keys during build
 */

import Stripe from "stripe";

let stripeInstance: Stripe | null = null;

/**
 * Get Stripe instance - initializes on first call (runtime, not build time)
 */
let loggedStripeMode = false;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error(
        "STRIPE_SECRET_KEY is not configured. Please add it to your .env file."
      );
    }
    if (
      !loggedStripeMode &&
      process.env.NODE_ENV === "development" &&
      secretKey.startsWith("sk_test_")
    ) {
      loggedStripeMode = true;
      // eslint-disable-next-line no-console
      console.info(
        "[Stripe] Using test mode (sk_test_). Use Stripe CLI to forward webhooks: npm run stripe:listen"
      );
    }
    stripeInstance = new Stripe(secretKey, {
      apiVersion: "2025-08-27.basil",
    });
  }
  return stripeInstance;
}

