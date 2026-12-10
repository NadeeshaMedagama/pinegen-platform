/**
 * Centralized SEO & geo-targeting API.
 * Import from `@/lib/seo` - never hardcode hreflang or canonical values in pages.
 */

export * from "@/config/seoConfig";
export * from "@/lib/seo/types";
export * from "@/lib/seo/seo-utils";
export * from "@/lib/seo/build-metadata";
export * from "@/lib/seo/validate";
export * from "@/lib/urls";

/** @deprecated alias - use `isMirroredUsPath` */
export {
  isMirroredUsPath as isMirroredLocalePath,
  canonicalPathForMirroredLocalePath,
} from "@/lib/seo/seo-utils";
