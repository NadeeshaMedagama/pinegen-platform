/**
 * LanguageService: single source of truth for `inLanguage`, `<html lang dir>`, and hreflang
 * across the schema platform and root layout (spec: A6.5 · A9 · D5 · S3 · N10 · N23).
 */
import { getHreflangForRegion } from "@/lib/seo/seo-utils";
import { SEO_X_DEFAULT_HREFLANG } from "@/config/seoConfig";
import { getRegionFromPath, regions, type RegionCode } from "@/config/regions";
import { CONTENT_LANGUAGE } from "@/lib/schema/config/brand";
import { BARE_COUNTRY_CODES } from "@/lib/schema/config/banned";
import { languageTag } from "@/lib/schema/core/fields";
import type { TemplateId } from "@/lib/schema/core/types";
import type {
  HtmlAttributes,
  ILanguageService,
} from "@/lib/schema/services/interfaces";

const CONTENT_TEMPLATES = new Set<TemplateId>([
  "collection",
  "article",
  "author",
]);

function normalizeRegion(region: RegionCode | string): RegionCode {
  const normalized = (region || "global").trim().toLowerCase();
  if (normalized === "" || normalized === "en" || normalized === "global") {
    return "global";
  }
  return normalized in regions ? (normalized as RegionCode) : "global";
}

function baseLanguage(tag: string): string {
  return tag.split("-")[0]?.toLowerCase() ?? "";
}

export class LanguageService implements ILanguageService {
  /**
   * Returns the BCP 47 content language tag for a `(region, template, servedLocale)` tuple
   * (spec: A9 · D5 · S3 · N23).
   * - Content templates (`collection`, `article`, `author`) always return `"en"`.
   * - User manuals on `/tr` and `/sa` return `"en"`.
   * - If `servedLocale` indicates a CMS fallback in another language (e.g. `"en"` on `/tr`),
   *   returns the served row's language tag instead of the region's tag.
   */
  contentLanguage(
    region: RegionCode | string,
    template: TemplateId,
    servedLocale?: string,
  ): string {
    if (CONTENT_TEMPLATES.has(template)) {
      return CONTENT_LANGUAGE;
    }

    const targetTag = this.targetTagForRegion(normalizeRegion(region), template);
    if (!servedLocale || servedLocale.trim() === "") {
      return targetTag;
    }

    const servedTag = this.tagForServedLocale(servedLocale, template);
    if (servedTag !== null && baseLanguage(servedTag) !== baseLanguage(targetTag)) {
      return servedTag;
    }

    return targetTag;
  }

  /**
   * Returns `<html lang>` and `dir` for a URL pathname using the same language map
   * (spec: A9 `htmlAttributes(pathname)` · D5 · N10).
   */
  htmlAttributes(pathname: string): HtmlAttributes {
    const withoutQueryOrHash = (pathname || "/").split("?")[0]?.split("#")[0] || "/";
    const normalizedPath = withoutQueryOrHash.startsWith("/")
      ? withoutQueryOrHash
      : `/${withoutQueryOrHash}`;
    const region = getRegionFromPath(normalizedPath);
    const isUserManual = normalizedPath.includes("/user-manual");
    const lang = this.targetTagForRegion(
      region,
      isUserManual ? "userManual" : "home",
    );
    const dir: "ltr" | "rtl" = lang.toLowerCase().startsWith("ar") ? "rtl" : "ltr";
    return { lang, dir };
  }

  /**
   * Returns the hreflang token for a region by reusing `getHreflangForRegion()` for all indexed
   * geo regions and `"x-default"` for `"global"` (spec: A9 · DECISIONS P0-9).
   */
  hreflangFor(region: RegionCode): string {
    if (region === "global") {
      return SEO_X_DEFAULT_HREFLANG;
    }
    return getHreflangForRegion(region);
  }

  private targetTagForRegion(region: RegionCode, template: TemplateId): string {
    if (region === "global") {
      return "en";
    }
    if (template === "userManual" && (region === "tr" || region === "sa")) {
      return "en";
    }
    return regions[region].hreflang;
  }

  private tagForServedLocale(
    servedLocale: string,
    template: TemplateId,
  ): string | null {
    const trimmed = servedLocale.trim();
    const lower = trimmed.toLowerCase();
    if (!lower || lower === "en" || lower === "global") {
      return "en";
    }
    if (lower in regions) {
      return this.targetTagForRegion(lower as RegionCode, template);
    }
    if (
      languageTag.safeParse(trimmed).success &&
      !BARE_COUNTRY_CODES.includes(lower)
    ) {
      return trimmed;
    }
    return null;
  }
}
