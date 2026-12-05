/**
 * The ONE list of PineGen AI's public profile links.
 * Organization.sameAs reads it now (spec: Organization.sameAs · D7); app/components/Footer.tsx starts reading it in Phase 5.
 * Order = the footer's order. Discord is a community invite, not an official profile, so it stays out of sameAs (D7).
 */
export interface SocialLink {
  readonly id: string;
  /** The footer's aria-label. */
  readonly label: string;
  readonly href: string;
  /** false keeps the link out of Organization.sameAs. */
  readonly inSameAs: boolean;
}

export const SOCIAL_LINKS: readonly SocialLink[] = [
  { id: "youtube", label: "YouTube", href: "https://www.youtube.com/@pinegenai", inSameAs: true },
  { id: "telegram", label: "Telegram", href: "https://t.me/PineGenAI", inSameAs: true },
  { id: "discord", label: "Discord", href: "https://discord.gg/dH9ETzQrbJ", inSameAs: false },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/pinegenai", inSameAs: true },
  { id: "x", label: "X (Twitter)", href: "https://x.com/PineGenAI", inSameAs: true },
  { id: "facebook", label: "Facebook", href: "https://www.facebook.com/PineGenAi/", inSameAs: true },
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@pinegenai", inSameAs: true },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/showcase/pinegen-ai", inSameAs: true },
];

/** The profile URLs printed in Organization.sameAs: the footer's links without Discord. */
export function getSameAsLinks(): string[] {
  return SOCIAL_LINKS.filter((link) => link.inSameAs).map((link) => link.href);
}

/** The support address shown in the footer and printed in Organization.email and its ContactPoint (D7). */
export const SUPPORT_EMAIL = "info@pinegen.ai";
