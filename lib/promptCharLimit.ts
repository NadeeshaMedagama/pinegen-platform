/** Default prompt input limit for Trial, Hobby, and Free tiers. */
export const PROMPT_CHAR_LIMIT_DEFAULT = 10_000;

/** Prompt input limit for Pro and higher tiers. */
export const PROMPT_CHAR_LIMIT_PRO = 50_000;

const PRO_PLUS_PACKAGES = new Set([
  "pro",
  "business",
  "enterprise",
  "test",
]);

/**
 * Returns the max prompt character count for a user's package tier.
 * Trial/Hobby/Free (and unknown) -> 10,000; Pro+ -> 50,000.
 */
export function getPromptCharLimit(packageType?: string | null): number {
  const plan = (packageType ?? "hobby").trim().toLowerCase();
  return PRO_PLUS_PACKAGES.has(plan)
    ? PROMPT_CHAR_LIMIT_PRO
    : PROMPT_CHAR_LIMIT_DEFAULT;
}

export function isPromptTooLong(
  prompt: string,
  packageType?: string | null,
): boolean {
  return prompt.length > getPromptCharLimit(packageType);
}
