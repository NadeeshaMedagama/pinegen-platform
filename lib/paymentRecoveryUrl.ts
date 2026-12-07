import {
  signPaymentRecoveryApiRedirectToken,
  signPaymentRecoveryToken,
  type PaymentRecoveryStage,
} from "@/lib/paymentRecoveryToken";

export type PaymentFailedStage = PaymentRecoveryStage;

export type PaymentFromPath = "/pricing" | "/app";

const PAYMENT_FROM_ALLOWLIST: ReadonlySet<PaymentFromPath> = new Set([
  "/pricing",
  "/app",
]);

/** Only allow internal relative paths used for post-payment navigation. */
export function sanitizePaymentFromPath(
  from: string | null | undefined,
  fallback: PaymentFromPath = "/pricing",
): PaymentFromPath {
  if (!from) return fallback;

  const trimmed = from.trim();
  if (!trimmed) return fallback;

  const lower = trimmed.toLowerCase();
  if (
    lower.includes("://") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("..")
  ) {
    return fallback;
  }

  const pathOnly = trimmed.split(/[?#]/)[0];
  if (!pathOnly.startsWith("/")) return fallback;

  if (PAYMENT_FROM_ALLOWLIST.has(pathOnly as PaymentFromPath)) {
    return pathOnly as PaymentFromPath;
  }

  return fallback;
}

function defaultPaymentFromForType(
  type?: PaymentFailedUrlInput["type"],
): PaymentFromPath {
  return type === "extra-generations" ? "/app" : "/pricing";
}

export function getPaymentSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    "https://www.pinegen.ai";
  return raw.replace(/\/$/, "");
}

export const PAYMENT_RELATIVE_PATH_ERROR =
  "Payment URL must be a same-origin relative path starting with '/'.";

/** Validates internal relative paths used in payment recovery emails and redirects. */
export function isValidPaymentRelativePath(path: string): boolean {
  const trimmed = path.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
  if (
    trimmed.includes("://") ||
    trimmed.includes("\\") ||
    trimmed.includes("..")
  ) {
    return false;
  }
  return true;
}

export function toAbsolutePaymentUrl(path: string): string {
  if (!isValidPaymentRelativePath(path)) {
    throw new Error(PAYMENT_RELATIVE_PATH_ERROR);
  }
  return `${getPaymentSiteOrigin()}${path.trim()}`;
}

export type PaymentFailedUrlInput = {
  type?: "subscription" | "extra-generations";
  stage?: PaymentFailedStage;
  plan?: string | null;
  package?: string | null;
  billing?: string | null;
  email?: string | null;
  from?: string | null;
  sessionId?: string | null;
  generations?: string | null;
  amount?: string | null;
  subscription?: string | null;
  recovery?: string | null;
};

/** Params preserved when round-tripping between /payment-failed and /payment/success. */
const PAYMENT_SUCCESS_RETRY_QUERY_KEYS = [
  "session_id",
  "subscription",
  "email",
  "plan",
  "billing",
  "package",
  "generations",
  "amount",
  "recovery",
] as const;

function copySearchParams(
  source: URLSearchParams,
  target: URLSearchParams,
  keys: readonly string[],
): void {
  for (const key of keys) {
    const value = source.get(key);
    if (value) target.set(key, value);
  }
}

export type BuildPaymentFailedUrlOptions = {
  /** Omit email and other checkout PII from query params (API error redirects). */
  omitPii?: boolean;
};

function parsePaymentFailedStage(
  value: string | null | undefined,
): PaymentFailedStage | undefined {
  const normalized = String(value ?? "")
    .toLowerCase()
    .trim();
  if (normalized === "checkout" || normalized === "activation") {
    return normalized;
  }
  return undefined;
}

export function buildPaymentFailedUrl(
  input: PaymentFailedUrlInput,
  options: BuildPaymentFailedUrlOptions = {},
): string {
  const type = input.type ?? "subscription";
  const omitPii = options.omitPii === true;
  const params = new URLSearchParams();
  params.set("type", type);
  if (input.stage) {
    params.set("stage", input.stage);
  }
  if (!omitPii) {
    if (input.plan) params.set("plan", input.plan);
    if (input.package) params.set("package", input.package);
    if (input.billing) params.set("billing", input.billing);
    if (input.email) params.set("email", input.email);
  }
  params.set(
    "from",
    sanitizePaymentFromPath(input.from, defaultPaymentFromForType(type)),
  );
  if (input.sessionId) params.set("session_id", input.sessionId);
  if (!omitPii && input.generations)
    params.set("generations", input.generations);
  if (!omitPii && input.amount) params.set("amount", input.amount);
  if (!omitPii && input.subscription) {
    params.set("subscription", input.subscription);
  }
  if (input.recovery) params.set("recovery", input.recovery);
  return `/payment-failed?${params.toString()}`;
}

export function buildPaymentFailedUrlFromSearchParams(
  searchParams: URLSearchParams,
  overrides: Partial<PaymentFailedUrlInput> = {},
): string {
  const generations = searchParams.get("generations");
  const typeParam = searchParams.get("type");
  const isExtra =
    typeParam === "extra-generations" ||
    Boolean(generations && parseInt(generations, 10) > 0);

  const stage =
    overrides.stage ?? parsePaymentFailedStage(searchParams.get("stage"));

  return buildPaymentFailedUrl({
    type: isExtra ? "extra-generations" : "subscription",
    stage,
    plan: searchParams.get("plan"),
    package: searchParams.get("package"),
    billing: searchParams.get("billing"),
    email: searchParams.get("email"),
    from: searchParams.get("from"),
    sessionId: searchParams.get("session_id"),
    generations,
    amount: searchParams.get("amount"),
    subscription: searchParams.get("subscription"),
    recovery: searchParams.get("recovery"),
    ...overrides,
  });
}

export function buildPaymentSuccessRetryUrl(
  searchParams: URLSearchParams,
  overrides: Partial<{
    sessionId: string | null;
    recovery: string | null;
  }> = {},
): string {
  const params = new URLSearchParams();
  copySearchParams(searchParams, params, PAYMENT_SUCCESS_RETRY_QUERY_KEYS);
  if (overrides.sessionId) params.set("session_id", overrides.sessionId);
  if (overrides.recovery) params.set("recovery", overrides.recovery);
  const generations = searchParams.get("generations");
  const isExtra = Boolean(generations && parseInt(generations, 10) > 0);
  params.set(
    "from",
    sanitizePaymentFromPath(
      searchParams.get("from"),
      isExtra ? "/app" : "/pricing",
    ),
  );
  return `/payment/success?${params.toString()}`;
}

type StripeSessionLike = {
  id: string;
  metadata?: Record<string, string | null | undefined> | null;
  customer_details?: { email?: string | null } | null;
  payment_status?: string | null;
  status?: string | null;
};

export function resolveStripeCheckoutSessionEmail(
  session: StripeSessionLike,
): string | null {
  const email = String(
    session.metadata?.email || session.customer_details?.email || "",
  )
    .toLowerCase()
    .trim();
  return email.includes("@") ? email : null;
}

function stripeCheckoutPaymentContext(session: StripeSessionLike) {
  const isExtra = session.metadata?.type === "extra-generations";
  return {
    email: resolveStripeCheckoutSessionEmail(session),
    type: isExtra ? ("extra-generations" as const) : ("subscription" as const),
    plan: isExtra ? null : (session.metadata?.package ?? null),
    package: isExtra ? (session.metadata?.package ?? null) : null,
    billing: isExtra ? null : (session.metadata?.billing ?? null),
    generations: isExtra ? (session.metadata?.generations ?? null) : null,
    amount: isExtra ? (session.metadata?.amount ?? null) : null,
  };
}

/** How we learned checkout did not succeed - drives eligibility rules. */
export type CheckoutFailureSource = "user_cancel" | "stripe_confirmed";

const SETTLED_CHECKOUT_PAYMENT_STATUSES = new Set([
  "paid",
  "no_payment_required",
]);

function normalizeCheckoutSessionField(
  value: string | null | undefined,
): string {
  return String(value ?? "")
    .toLowerCase()
    .trim();
}

/**
 * Whether a failed-payment recovery email may be sent for this session.
 *
 * Card checkouts only reach `complete` once paid. Async methods can be
 * `complete` while still `unpaid`, so we only trust that combo when Stripe
 * has already confirmed failure (expired / async_payment_failed webhooks).
 */
export function isStripeCheckoutSessionEligibleForFailedEmail(
  session: Pick<StripeSessionLike, "payment_status" | "status">,
  source: CheckoutFailureSource = "user_cancel",
): boolean {
  const paymentStatus = normalizeCheckoutSessionField(session.payment_status);
  if (SETTLED_CHECKOUT_PAYMENT_STATUSES.has(paymentStatus)) {
    return false;
  }

  if (source === "stripe_confirmed") {
    // Webhook event already guarantees checkout failure.
    return true;
  }

  const status = normalizeCheckoutSessionField(session.status);
  // Cancel redirect or client verification - session still open or timed out.
  return status === "open" || status === "expired";
}

export function buildActivationFailedUrlFromStripeSession(
  session: StripeSessionLike,
  options: { from?: string; omitPii?: boolean } = {},
): string {
  const ctx = stripeCheckoutPaymentContext(session);
  const omitPii = options.omitPii === true;
  const recovery = signPaymentRecoveryApiRedirectToken({
    sid: session.id,
    stage: "activation",
  });

  return buildPaymentFailedUrl(
    {
      type: ctx.type,
      stage: "activation",
      from: options.from,
      email: omitPii ? null : ctx.email,
      sessionId: session.id,
      plan: ctx.plan,
      package: ctx.package,
      billing: ctx.billing,
      generations: ctx.generations,
      amount: ctx.amount,
      recovery,
    },
    { omitPii },
  );
}

export function buildCheckoutFailedUrlFromStripeSession(
  session: StripeSessionLike,
  options: { omitPii?: boolean } = {},
): string {
  const ctx = stripeCheckoutPaymentContext(session);
  const omitPii = options.omitPii === true;
  const recovery = signPaymentRecoveryApiRedirectToken({
    sid: session.id,
    stage: "checkout",
  });

  return buildPaymentFailedUrl(
    {
      type: ctx.type,
      from: ctx.type === "extra-generations" ? "/app" : "/pricing",
      email: omitPii ? null : ctx.email,
      sessionId: session.id,
      plan: ctx.plan,
      package: ctx.package,
      billing: ctx.billing,
      generations: ctx.generations,
      amount: ctx.amount,
      recovery,
    },
    { omitPii },
  );
}

export function buildPaymentFailedEmailLockId(
  source: "session" | "invoice",
  id: string,
): string {
  return `payment-failed:${source}:${id}`;
}

export function buildCheckoutFailedRetryPathFromStripeSession(session: {
  id: string;
  metadata?: Record<string, string | null | undefined> | null;
  customer_details?: { email?: string | null } | null;
}): { email: string | null; retryPath: string; lockId: string } {
  const ctx = stripeCheckoutPaymentContext(session);
  const recovery = signPaymentRecoveryToken({
    sid: session.id,
    stage: "checkout",
  });
  const input: PaymentFailedUrlInput = {
    type: ctx.type,
    stage: "checkout",
    from: ctx.type === "extra-generations" ? "/app" : "/pricing",
    email: ctx.email,
    sessionId: session.id,
    plan: ctx.plan,
    package: ctx.package,
    billing: ctx.billing,
    generations: ctx.generations,
    amount: ctx.amount,
    recovery,
  };

  return {
    email: ctx.email,
    retryPath: buildPaymentFailedUrl(input),
    lockId: buildPaymentFailedEmailLockId("session", session.id),
  };
}

/** Stripe substitutes {CHECKOUT_SESSION_ID} on cancel redirect. Recovery token lives in session metadata. */
export function buildCheckoutCancelUrl(
  origin: string,
  params: Record<string, string>,
): string {
  const search = new URLSearchParams(params);
  const query = search.toString();
  // Must stay literal - URLSearchParams encodes braces and Stripe won't substitute.
  const sessionParam = "session_id={CHECKOUT_SESSION_ID}";
  return `${origin}/payment-failed?${query ? `${query}&` : ""}${sessionParam}`;
}
