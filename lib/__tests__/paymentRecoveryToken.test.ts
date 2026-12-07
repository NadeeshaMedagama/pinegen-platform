import {
  isAuthorizedFailedEmailRequest,
  resolvePaymentFailedPageContext,
  signPaymentRecoveryApiRedirectToken,
  signPaymentRecoveryToken,
  verifyPaymentRecoveryToken,
} from "../paymentRecoveryToken";

describe("paymentRecoveryToken", () => {
  const secret = "test-payment-recovery-secret-32chars-min";

  beforeEach(() => {
    process.env.PAYMENT_RECOVERY_JWT_SECRET = secret;
  });

  afterEach(() => {
    delete process.env.PAYMENT_RECOVERY_JWT_SECRET;
  });

  it("signs and verifies checkout recovery tokens", () => {
    const token = signPaymentRecoveryToken({
      sid: "cs_test_123",
      stage: "checkout",
    });
    const claims = verifyPaymentRecoveryToken(token);
    expect(claims).toEqual({ sid: "cs_test_123", stage: "checkout" });
  });

  it("authorizes failed-email requests only for matching session ids", () => {
    const token = signPaymentRecoveryToken({
      sid: "cs_test_123",
      stage: "checkout",
    });
    expect(isAuthorizedFailedEmailRequest("cs_test_123", token)).toBe(true);
    expect(isAuthorizedFailedEmailRequest("cs_other", token)).toBe(false);
  });

  it("resolves activation failure only from signed recovery tokens", () => {
    const token = signPaymentRecoveryApiRedirectToken({
      sid: "cs_test_123",
      stage: "activation",
    });

    const trusted = resolvePaymentFailedPageContext({
      stage: "activation",
      recovery: token,
    });
    expect(trusted.isActivationFailure).toBe(true);
    expect(trusted.sessionId).toBe("cs_test_123");

    const forged = resolvePaymentFailedPageContext({
      stage: "activation",
      session_id: "cs_test_123",
    });
    expect(forged.isActivationFailure).toBe(false);
  });

  it("rejects invalid recovery tokens", () => {
    expect(verifyPaymentRecoveryToken("not-a-token")).toBeNull();
    expect(verifyPaymentRecoveryToken(undefined)).toBeNull();
  });
});
