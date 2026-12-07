/**
 * Pure, client-safe H1 fallback helpers shared by client page components and the server-only schema
 * services so rendered H1s and schema `headline` / `name` values always match without duplication
 * (spec: DECISIONS A7/A8 note 5 · A2 rule 11 · S27 · N2).
 */
import type { FeaturesCmsPayload, ManualCmsPayload } from "@/lib/cms/types";

/**
 * Visible H1 on Features pages (`FeaturesPageClient.tsx` line 59–62).
 * Fallback chain: `cms.h1` -> `cms.metaTitle` -> `"PineGen AI Features"`.
 */
export function resolveFeaturesPageH1(
  payload: Partial<FeaturesCmsPayload> | null | undefined,
): string {
  return (
    payload?.h1?.trim() ||
    payload?.metaTitle?.trim() ||
    "PineGen AI Features"
  );
}

/**
 * Visible H1 on User Manual pages (`ManualPageContent.tsx` line 139 · A7 TechArticle.headline).
 * Fallback chain: `cms.h1` -> `"Manuel PineGen AI"` (when served in French) or `"User Manual"`.
 */
export function resolveManualPageH1(
  payload: Partial<ManualCmsPayload> | null | undefined,
  locale?: string,
): string {
  const explicit = payload?.h1?.trim();
  if (explicit) return explicit;
  const loc = (locale || "en").trim().toLowerCase();
  return loc === "fr" || loc === "fr-fr" ? "Manuel PineGen AI" : "User Manual";
}
