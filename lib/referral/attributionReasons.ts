/** attachReferralOnSignup already queued pending - signup must not throw/re-queue. */
export const ATTRIBUTION_QUEUED_REASONS = new Set([
  "referrer_lookup_failed",
  "referrer_profile_ensure_failed",
  "existing_referral_lookup_failed",
  "referral_write_failed",
  "customer_referred_by_sync_failed",
  "customer_referred_by_not_set",
  "customer_not_found",
  "click_lookup_failed",
]);

export function isAttributionAlreadyQueued(reason?: string): boolean {
  return !!reason && ATTRIBUTION_QUEUED_REASONS.has(reason);
}

export function isStableAttributionLastError(
  lastError?: string | null,
): boolean {
  return !!lastError && ATTRIBUTION_QUEUED_REASONS.has(lastError);
}

/** Preserve structured pending codes when a generic throw follows attach queue. */
export function resolvePendingLastErrorOnCatch(
  existing: string | null | undefined,
  thrownMessage: string,
): string {
  if (isStableAttributionLastError(existing)) {
    return existing!;
  }
  return thrownMessage;
}
