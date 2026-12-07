import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { getStripe } from "@/lib/stripe";

export const PAYMENT_RECOVERY_METADATA_KEY = "payment_recovery";

export type PaymentRecoveryStage = "checkout" | "activation";

export type PaymentRecoveryClaims = {
  sid: string;
  stage: PaymentRecoveryStage;
};

const ISSUER = "pinegen-payment";
const AUDIENCE = "pinegen-checkout-recovery";
const DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60;
const API_REDIRECT_TTL_SECONDS = 2 * 60 * 60;
const STRIPE_CHECKOUT_SESSION_ID_PATTERN = /^cs_(?:test|live)_[A-Za-z0-9]+$/;

function getPaymentRecoveryJwtSecret(): string {
  const secret =
    process.env.PAYMENT_RECOVERY_JWT_SECRET ||
    process.env.AUTH_FLOW_JWT_SECRET ||
    process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error(
      "Missing or weak PAYMENT_RECOVERY_JWT_SECRET/AUTH_FLOW_JWT_SECRET/JWT_SECRET.",
    );
  }
  return secret;
}

export function signPaymentRecoveryToken(
  claims: PaymentRecoveryClaims,
  options?: { ttlSeconds?: number },
): string {
  return jwt.sign(claims, getPaymentRecoveryJwtSecret(), {
    algorithm: "HS256",
    expiresIn: options?.ttlSeconds ?? DEFAULT_TTL_SECONDS,
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

export function signPaymentRecoveryApiRedirectToken(
  claims: PaymentRecoveryClaims,
): string {
  return signPaymentRecoveryToken(claims, { ttlSeconds: API_REDIRECT_TTL_SECONDS });
}

export function verifyPaymentRecoveryToken(
  token: string | null | undefined,
): PaymentRecoveryClaims | null {
  if (!token?.trim()) return null;

  try {
    const decoded = jwt.verify(token.trim(), getPaymentRecoveryJwtSecret(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    }) as Partial<PaymentRecoveryClaims>;

    const sid = String(decoded.sid ?? "").trim();
    const stage = decoded.stage;
    if (!STRIPE_CHECKOUT_SESSION_ID_PATTERN.test(sid)) return null;
    if (stage !== "checkout" && stage !== "activation") return null;

    return { sid, stage };
  } catch (error) {
    if (error instanceof TokenExpiredError || error instanceof JsonWebTokenError) {
      return null;
    }
    return null;
  }
}

export function isAuthorizedFailedEmailRequest(
  sessionId: string,
  recovery: string | null | undefined,
): boolean {
  const normalizedSessionId = sessionId.trim();
  const claims = verifyPaymentRecoveryToken(recovery);
  return Boolean(claims && claims.sid === normalizedSessionId);
}

export type PaymentFailedPageContext = {
  sessionId: string | null;
  recovery: string | null;
  isActivationFailure: boolean;
};

/** Server-only: derive trusted payment-failed state from a signed recovery token. */
export function resolvePaymentFailedPageContext(
  searchParams: Record<string, string | string[] | undefined>,
): PaymentFailedPageContext {
  const recovery = pickSearchParam(searchParams, "recovery");
  const claims = verifyPaymentRecoveryToken(recovery);
  const legacySessionId = pickSearchParam(searchParams, "session_id");

  const sessionId = claims?.sid ?? legacySessionId;
  const isActivationFailure = claims?.stage === "activation";

  return {
    sessionId: sessionId || null,
    recovery: recovery || null,
    isActivationFailure,
  };
}

/** Checkout cancel URLs omit recovery; load it from Stripe session metadata when needed. */
export async function resolvePaymentFailedPageContextAsync(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<PaymentFailedPageContext> {
  const base = resolvePaymentFailedPageContext(searchParams);
  if (
    base.recovery ||
    !base.sessionId ||
    !STRIPE_CHECKOUT_SESSION_ID_PATTERN.test(base.sessionId)
  ) {
    return base;
  }

  try {
    const session = await getStripe().checkout.sessions.retrieve(
      base.sessionId,
    );
    const recovery = String(
      session.metadata?.[PAYMENT_RECOVERY_METADATA_KEY] ?? "",
    ).trim();
    const claims = verifyPaymentRecoveryToken(recovery);
    if (!claims || claims.sid !== base.sessionId) return base;
    return { ...base, recovery };
  } catch {
    return base;
  }
}

function pickSearchParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string,
): string | null {
  const value = searchParams[key];
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) {
    const first = value[0];
    return typeof first === "string" ? first.trim() || null : null;
  }
  return null;
}
