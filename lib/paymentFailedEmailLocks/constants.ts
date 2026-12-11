/** Mongo collection for payment-failed email idempotency locks. */
export const PAYMENT_FAILED_EMAIL_LOCKS_COLLECTION = "paymentFailedEmailLocks";

export type PaymentFailedEmailLockDoc = {
  _id: string;
  createdAt?: Date;
  expiresAt?: Date;
};

/** Default: 7 days - long enough for webhook retries, short enough to allow recovery later. */
export const DEFAULT_PAYMENT_FAILED_EMAIL_LOCK_TTL_SECONDS = 7 * 24 * 60 * 60;

export function getPaymentFailedEmailLockTtlSeconds(): number {
  const raw = process.env.PAYMENT_FAILED_EMAIL_LOCK_TTL_SECONDS;
  if (!raw) return DEFAULT_PAYMENT_FAILED_EMAIL_LOCK_TTL_SECONDS;

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 60) {
    return DEFAULT_PAYMENT_FAILED_EMAIL_LOCK_TTL_SECONDS;
  }
  return parsed;
}

export function getPaymentFailedEmailLockTtlMs(): number {
  return getPaymentFailedEmailLockTtlSeconds() * 1000;
}
