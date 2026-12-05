import type { Metadata } from "next";
import type { RegionCode } from "@/config/regions";
import type { SeoIndexableRegion } from "@/config/seoConfig";

export type SeoPathInput = string;

export interface SeoUrlOptions {
  /** Absolute origin, e.g. `https://pinegen.ai` */
  origin?: string;
}

export interface SeoAlternateMap {
  [hreflang: string]: string;
}

export interface SeoCanonicalResult {
  path: string;
  absoluteUrl: string;
}

export interface SeoRegionPageInput {
  region: RegionCode;
  /** Global marketing path: `/`, `/pricing`, `/faq`, … */
  globalPath: string;
  title: string;
  description: string;
  robots?: Metadata["robots"];
}

export interface SeoValidationIssue {
  code:
    | "DUPLICATE_CANONICAL"
    | "MISSING_X_DEFAULT"
    | "MISSING_REGION_ALTERNATE"
    | "INVALID_LOCALE_COUNTRY"
    | "HREFLANG_CLUSTER_INCOMPLETE";
  message: string;
  context?: Record<string, string>;
}

export interface SeoValidationResult {
  valid: boolean;
  issues: SeoValidationIssue[];
}
