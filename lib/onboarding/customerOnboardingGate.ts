/**
 * Whether this customer may use /app without completing the questionnaire.
 *
 * - New signups set `needsOnboarding: true` → blocked until completion.
 * - Finished users have `onboardingCompletedAt` and/or `needsOnboarding: false`.
 * - Legacy documents with no onboarding fields are treated as complete (grandfathered).
 */
export function customerHasCompletedOnboarding(
  customer: Record<string, unknown>,
): boolean {
  if (customer?.onboardingCompletedAt != null) {
    return true;
  }
  if (customer?.needsOnboarding === false) {
    return true;
  }
  if (customer?.needsOnboarding === true) {
    return false;
  }
  return true;
}
