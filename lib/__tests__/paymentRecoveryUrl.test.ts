import {
  buildActivationFailedUrlFromStripeSession,
  buildCheckoutCancelUrl,
  buildCheckoutFailedRetryPathFromStripeSession,
  buildPaymentFailedEmailLockId,
  buildPaymentFailedUrl,
  buildPaymentFailedUrlFromSearchParams,
  buildPaymentSuccessRetryUrl,
  getPaymentSiteOrigin,
  isStripeCheckoutSessionEligibleForFailedEmail,
  isValidPaymentRelativePath,
  PAYMENT_RELATIVE_PATH_ERROR,
  sanitizePaymentFromPath,
  toAbsolutePaymentUrl,
} from "../paymentRecoveryUrl";

describe("paymentRecoveryUrl", () => {
  it("builds activation failure url for subscriptions", () => {
    process.env.PAYMENT_RECOVERY_JWT_SECRET =
      "test-payment-recovery-secret-32chars-min";
    const url = buildActivationFailedUrlFromStripeSession({
      id: "cs_test",
      metadata: {
        email: "user@example.com",
        package: "pro",
        billing: "monthly",
      },
    });
    expect(url).toContain("/payment-failed?");
    expect(url).toContain("stage=activation");
    expect(url).toContain("type=subscription");
    expect(url).toContain("email=user%40example.com");
    expect(url).toContain("session_id=cs_test");
    expect(url).toContain("recovery=");
    delete process.env.PAYMENT_RECOVERY_JWT_SECRET;
  });

  it("omits checkout PII from API activation redirects", () => {
    process.env.PAYMENT_RECOVERY_JWT_SECRET =
      "test-payment-recovery-secret-32chars-min";
    const url = buildActivationFailedUrlFromStripeSession(
      {
        id: "cs_test",
        metadata: {
          email: "user@example.com",
          package: "pro",
          billing: "monthly",
        },
      },
      { omitPii: true },
    );
    expect(url).toContain("session_id=cs_test");
    expect(url).toContain("recovery=");
    expect(url).not.toContain("email=");
    delete process.env.PAYMENT_RECOVERY_JWT_SECRET;
  });

  it("builds retry url from failed-page params", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&plan=pro&billing=monthly&from=%2Fpricing",
    );
    expect(buildPaymentSuccessRetryUrl(params)).toBe(
      "/payment/success?session_id=cs_test&email=user%40example.com&plan=pro&billing=monthly&from=%2Fpricing",
    );
  });

  it("preserves amount in payment success retry url for extra-generations", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&generations=50&package=pro&amount=19.99&from=%2Fapp",
    );
    expect(buildPaymentSuccessRetryUrl(params)).toBe(
      "/payment/success?session_id=cs_test&email=user%40example.com&package=pro&generations=50&amount=19.99&from=%2Fapp",
    );
  });

  it("builds extra-generations failure url with amount from stripe session metadata", () => {
    process.env.PAYMENT_RECOVERY_JWT_SECRET =
      "test-payment-recovery-secret-32chars-min";
    const url = buildActivationFailedUrlFromStripeSession({
      id: "cs_test",
      metadata: {
        type: "extra-generations",
        email: "user@example.com",
        package: "pro",
        generations: "50",
        amount: "19.99",
      },
    });
    expect(url).toContain("type=extra-generations");
    expect(url).toContain("amount=19.99");
    expect(url).toContain("generations=50");
    delete process.env.PAYMENT_RECOVERY_JWT_SECRET;
  });

  it("builds extra-generations failure url from success params without activation stage", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&generations=50&package=pro",
    );
    const url = buildPaymentFailedUrlFromSearchParams(params);
    expect(url).toContain("type=extra-generations");
    expect(url).toContain("from=%2Fapp");
    expect(url).toContain("generations=50");
    expect(url).not.toContain("stage=activation");
    expect(url).not.toContain("stage=checkout");
  });

  it("builds subscription checkout fallback without activation stage", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&plan=pro&billing=monthly&from=%2Fpricing",
    );
    const url = buildPaymentFailedUrlFromSearchParams(params);
    expect(url).toContain("type=subscription");
    expect(url).not.toContain("stage=activation");
  });

  it("preserves activation stage when present in search params", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&plan=pro&billing=monthly&stage=activation",
    );
    const url = buildPaymentFailedUrlFromSearchParams(params);
    expect(url).toContain("stage=activation");
  });

  it("honors explicit stage override over search params", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&email=user@example.com&stage=activation",
    );
    const url = buildPaymentFailedUrlFromSearchParams(params, {
      stage: "checkout",
    });
    expect(url).toContain("stage=checkout");
    expect(url).not.toContain("stage=activation");
  });

  it("builds checkout-stage failure without activation flag", () => {
    const url = buildPaymentFailedUrl({
      type: "subscription",
      stage: "checkout",
      email: "user@example.com",
    });
    expect(url).toContain("stage=checkout");
    expect(url).not.toContain("stage=activation");
  });

  it("keeps Stripe cancel session_id placeholder unencoded", () => {
    const url = buildCheckoutCancelUrl("http://localhost:3000", {
      type: "subscription",
      plan: "business",
      billing: "yearly",
      email: "user@example.com",
      from: "/pricing",
    });
    expect(url).toContain("session_id={CHECKOUT_SESSION_ID}");
    expect(url).not.toContain("%7BCHECKOUT_SESSION_ID%7D");
    expect(url).toBe(
      "http://localhost:3000/payment-failed?type=subscription&plan=business&billing=yearly&email=user%40example.com&from=%2Fpricing&session_id={CHECKOUT_SESSION_ID}",
    );
  });

  it("builds stable payment failed email lock ids", () => {
    expect(buildPaymentFailedEmailLockId("session", "cs_test")).toBe(
      "payment-failed:session:cs_test",
    );
    expect(buildPaymentFailedEmailLockId("invoice", "in_test")).toBe(
      "payment-failed:invoice:in_test",
    );
  });

  describe("isStripeCheckoutSessionEligibleForFailedEmail", () => {
    it("rejects settled payment statuses", () => {
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail({
          status: "complete",
          payment_status: "paid",
        }),
      ).toBe(false);
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail({
          status: "complete",
          payment_status: "no_payment_required",
        }),
      ).toBe(false);
    });

    it("allows open or expired unpaid sessions after user cancel", () => {
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail({
          status: "open",
          payment_status: "unpaid",
        }),
      ).toBe(true);
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail({
          status: "expired",
          payment_status: "unpaid",
        }),
      ).toBe(true);
    });

    it("rejects complete+unpaid on user cancel (async payment may still be pending)", () => {
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail({
          status: "complete",
          payment_status: "unpaid",
        }),
      ).toBe(false);
    });

    it("allows complete+unpaid when Stripe webhook confirmed failure", () => {
      expect(
        isStripeCheckoutSessionEligibleForFailedEmail(
          {
            status: "complete",
            payment_status: "unpaid",
          },
          "stripe_confirmed",
        ),
      ).toBe(true);
    });
  });

  it("builds checkout retry path from stripe session metadata", () => {
    process.env.PAYMENT_RECOVERY_JWT_SECRET =
      "test-payment-recovery-secret-32chars-min";
    const result = buildCheckoutFailedRetryPathFromStripeSession({
      id: "cs_test",
      metadata: {
        email: "user@example.com",
        package: "pro",
        billing: "monthly",
      },
    });
    expect(result.email).toBe("user@example.com");
    expect(result.lockId).toBe("payment-failed:session:cs_test");
    expect(result.retryPath).toContain("/payment-failed?");
    expect(result.retryPath).toContain("stage=checkout");
    expect(result.retryPath).toContain("session_id=cs_test");
    expect(result.retryPath).toContain("recovery=");
    delete process.env.PAYMENT_RECOVERY_JWT_SECRET;
  });

  it("sanitizes payment from paths against an allowlist", () => {
    expect(sanitizePaymentFromPath("/pricing")).toBe("/pricing");
    expect(sanitizePaymentFromPath("/app")).toBe("/app");
    expect(sanitizePaymentFromPath("https://evil.com", "/pricing")).toBe(
      "/pricing",
    );
    expect(sanitizePaymentFromPath("//evil.com", "/pricing")).toBe("/pricing");
    expect(sanitizePaymentFromPath("/evil", "/app")).toBe("/app");
    expect(sanitizePaymentFromPath("/app/../evil", "/pricing")).toBe(
      "/pricing",
    );
  });

  it("strips unsafe from values from built payment failed urls", () => {
    const url = buildPaymentFailedUrl({
      type: "subscription",
      stage: "checkout",
      email: "user@example.com",
      from: "https://evil.com",
    });
    expect(url).toContain("from=%2Fpricing");
    expect(url).not.toContain("evil.com");
  });

  it("strips unsafe from values from payment success retry urls", () => {
    const params = new URLSearchParams(
      "session_id=cs_test&from=https%3A%2F%2Fevil.com",
    );
    expect(buildPaymentSuccessRetryUrl(params)).toBe(
      "/payment/success?session_id=cs_test&from=%2Fpricing",
    );
  });

  it("builds absolute retry urls from relative paths", () => {
    const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = "https://www.pinegen.ai";
    try {
      const path = buildPaymentFailedUrl({
        type: "subscription",
        stage: "checkout",
        email: "user@example.com",
      });
      expect(toAbsolutePaymentUrl(path)).toBe(`https://www.pinegen.ai${path}`);
      expect(getPaymentSiteOrigin()).toBe("https://www.pinegen.ai");
    } finally {
      if (originalAppUrl === undefined) {
        delete process.env.NEXT_PUBLIC_APP_URL;
      } else {
        process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
      }
    }
  });

  it("rejects invalid payment relative paths instead of falling back to homepage", () => {
    expect(isValidPaymentRelativePath("/payment-failed?type=subscription")).toBe(
      true,
    );
    expect(isValidPaymentRelativePath("https://evil.com/phish")).toBe(false);
    expect(isValidPaymentRelativePath("//evil.com/phish")).toBe(false);
    expect(isValidPaymentRelativePath("/app/../evil")).toBe(false);
    expect(isValidPaymentRelativePath("payment-failed")).toBe(false);

    for (const invalid of [
      "https://evil.com/phish",
      "//evil.com/phish",
      "/app/../evil",
      "payment-failed",
      "",
    ]) {
      expect(() => toAbsolutePaymentUrl(invalid)).toThrow(
        PAYMENT_RELATIVE_PATH_ERROR,
      );
    }
  });
});
