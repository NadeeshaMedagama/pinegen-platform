/**
 * CanonicalUrlService: builds canonical URLs using the same metadata helper (`buildCanonicalUrl`) and
 * verifies canonical URLs passed to the schema platform (spec: A6.5 · R1 · S2).
 */
import getConfig from "@/app/utils/config";
import type { RegionCode } from "@/config/regions";
import { silentLogger, type SchemaLogger } from "@/lib/schema/core/logger";
import type { TemplateId } from "@/lib/schema/core/types";
import type { ICanonicalUrlService } from "@/lib/schema/services/interfaces";
import { buildCanonicalUrl } from "@/lib/seo/seo-utils";
import { formatAbsoluteUrl, normalizeOrigin } from "@/lib/urls/normalize";

export interface CanonicalUrlServiceDeps {
  readonly siteOrigin?: string;
  readonly logger?: SchemaLogger;
}

export class CanonicalUrlService implements ICanonicalUrlService {
  private readonly siteOrigin: string;
  private readonly expectedOrigin: string;
  private readonly logger: SchemaLogger;

  constructor(deps: CanonicalUrlServiceDeps = {}) {
    this.siteOrigin = normalizeOrigin(
      deps.siteOrigin ?? getConfig().MAIN_DOMAIN,
    );
    this.expectedOrigin = parseOrigin(this.siteOrigin);
    this.logger = deps.logger ?? silentLogger;
  }

  /**
   * Build the absolute canonical URL for `(region, globalPath)` with `buildCanonicalUrl`
   * (spec: A6.5 CanonicalUrlService · S2 · R1).
   */
  build(region: RegionCode, globalPath: string): string {
    return buildCanonicalUrl(region, globalPath, {
      origin: this.siteOrigin,
    }).absoluteUrl;
  }

  /**
   * Validate a page's canonical URL: must be an absolute URL on `MAIN_DOMAIN` with no query string
   * or `#fragment`. Logs a warning and returns `null` when invalid (never throws; spec: A6.5 · A12).
   */
  validate(
    canonicalUrl: string,
    context: { readonly template?: TemplateId | string } = {},
  ): string | null {
    if (typeof canonicalUrl !== "string" || canonicalUrl.trim() === "") {
      this.logInvalid(canonicalUrl, "canonical URL must be a non-empty string", context);
      return null;
    }

    const trimmed = canonicalUrl.trim();
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      this.logInvalid(trimmed, "canonical URL is not a valid absolute URL", context);
      return null;
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      this.logInvalid(trimmed, "canonical URL must use http or https", context);
      return null;
    }

    if (this.expectedOrigin && parsed.origin !== this.expectedOrigin) {
      this.logInvalid(
        trimmed,
        `canonical URL origin ${parsed.origin} does not match ${this.expectedOrigin}`,
        context,
      );
      return null;
    }

    if (parsed.search !== "" || trimmed.includes("?")) {
      this.logInvalid(trimmed, "canonical URL must not contain a query string", context);
      return null;
    }

    if (parsed.hash !== "" || trimmed.includes("#")) {
      this.logInvalid(trimmed, "canonical URL must not contain a #fragment", context);
      return null;
    }

    return formatAbsoluteUrl(parsed.pathname || "/", this.siteOrigin);
  }

  private logInvalid(
    canonicalUrl: unknown,
    reason: string,
    context: { readonly template?: TemplateId | string },
  ): void {
    this.logger.warn(`invalid canonical URL dropped (${reason})`, {
      template: context.template ? String(context.template) : undefined,
      canonicalUrl: typeof canonicalUrl === "string" ? canonicalUrl : undefined,
      field: "canonicalUrl",
    });
  }
}

function parseOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url.replace(/\/+$/, "");
  }
}
