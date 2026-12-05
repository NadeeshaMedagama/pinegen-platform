import type { Metadata } from "next";
import { withDefaultSocialImages } from "@/app/lib/ogImage";
import getConfig from "@/app/utils/config";
import { getRouteSeo } from "@/lib/cms/load-route-seo";
import { normalizeMarketingPathname } from "@/lib/cms/route-seo-storage";
import {
  buildAbsoluteUrl,
  buildLanguageAlternates,
  globalSubPathFromRegionalPath,
} from "@/lib/seo/seo-utils";
import { GEO_REGION_CODES } from "@/config/regions";

type MetadataAlternates = NonNullable<Metadata["alternates"]>;
const REGIONAL_COUNTRY_ROUTE = new RegExp(
  `^\\/(${GEO_REGION_CODES.join("|")})(?:\\/|$)`
);

function pickString(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

export async function resolveRouteSeoText(
  pathname: string,
  fallback: { title: string; description: string },
): Promise<{ title: string; description: string }> {
  const seo = await getRouteSeo(pathname);
  return {
    title: pickString(seo?.metaTitle) ?? fallback.title,
    description: pickString(seo?.metaDescription) ?? fallback.description,
  };
}

/**
 * Merge optional Supabase `cms_route_seo` overrides onto layout/page metadata.
 * Preserves nested keys from `fallback` when an override field is empty.
 */
function fallbackCanonicalUrl(fallback: Metadata, routeDefault: string): string {
  const alt = fallback.alternates;
  const can =
    alt &&
      typeof alt === "object" &&
      "canonical" in alt &&
      typeof (alt as { canonical?: unknown }).canonical === "string"
      ? String((alt as { canonical: string }).canonical).trim()
      : "";
  if (can) return can;
  const p = routeDefault.startsWith("/") ? routeDefault : `/${routeDefault}`;
  return buildAbsoluteUrl(p, { origin: getConfig().MAIN_DOMAIN });
}

function fallbackLanguageAlternates(
  fallback: Metadata,
  routeDefault: string,
): MetadataAlternates["languages"] {
  const alt = fallback.alternates;
  const languages =
    alt &&
    typeof alt === "object" &&
    "languages" in alt &&
    (alt as MetadataAlternates).languages;

  if (languages && typeof languages === "object") {
    return languages;
  }

  return buildLanguageAlternates(globalSubPathFromRegionalPath(routeDefault), {
    origin: getConfig().MAIN_DOMAIN,
  });
}

function routeScopedLanguageAlternates(
  routeDefault: string,
  canonicalUrl: string,
  languages: MetadataAlternates["languages"],
): MetadataAlternates["languages"] {
  if (
    !languages ||
    typeof languages !== "object" ||
    !REGIONAL_COUNTRY_ROUTE.test(routeDefault)
  ) {
    return languages;
  }
  // Preserve global x-default (e.g. /pricing/) if already generated
  if ("x-default" in languages && languages["x-default"]) {
    return languages;
  }
  return {
    ...languages,
    "x-default": canonicalUrl,
  };
}

/** Ensure every route self-canonicalizes and exposes page-specific OG/Twitter URLs. */
function enrichMetadataWithCanonical(
  fallback: Metadata,
  canonicalUrl: string,
  languages: MetadataAlternates["languages"],
): Metadata {
  const title =
    typeof fallback.title === "string" ? fallback.title : undefined;
  const description =
    typeof fallback.description === "string" ? fallback.description : undefined;
  const og = fallback.openGraph;
  const tw = fallback.twitter;

  return withDefaultSocialImages({
    ...fallback,
    openGraph:
      og && typeof og === "object"
        ? {
          ...og,
          ...(title !== undefined ? { title } : {}),
          ...(description !== undefined ? { description } : {}),
          url: canonicalUrl,
        }
        : {
          ...(title !== undefined ? { title } : {}),
          ...(description !== undefined ? { description } : {}),
          url: canonicalUrl,
          siteName: "PineGen AI",
          type: "website",
        },
    twitter:
      tw && typeof tw === "object"
        ? {
          ...tw,
          ...(title !== undefined ? { title } : {}),
          ...(description !== undefined ? { description } : {}),
        }
        : title || description
          ? {
            card: "summary_large_image",
            ...(title !== undefined ? { title } : {}),
            ...(description !== undefined ? { description } : {}),
          }
          : tw,
    alternates: {
      ...(fallback.alternates && typeof fallback.alternates === "object"
        ? fallback.alternates
        : {}),
      canonical: canonicalUrl,
      languages,
    },
  });
}

export async function mergeRouteSeoOntoMetadata(
  pathname: string,
  fallback: Metadata,
): Promise<Metadata> {
  const seo = await getRouteSeo(pathname);
  const routeDefault = normalizeMarketingPathname(pathname);
  const canonicalUrl = fallbackCanonicalUrl(fallback, routeDefault);
  const languages = routeScopedLanguageAlternates(
    routeDefault,
    canonicalUrl,
    fallbackLanguageAlternates(fallback, routeDefault),
  );

  if (
    !seo ||
    (!pickString(seo.metaTitle) && !pickString(seo.metaDescription))
  ) {
    return enrichMetadataWithCanonical(fallback, canonicalUrl, languages);
  }

  const title =
    pickString(seo.metaTitle) ??
    (typeof fallback.title === "string" ? fallback.title : undefined);
  const description =
    pickString(seo.metaDescription) ??
    (typeof fallback.description === "string"
      ? fallback.description
      : undefined);

  return enrichMetadataWithCanonical(
    {
      ...fallback,
      ...(title !== undefined ? { title } : {}),
      ...(description !== undefined ? { description } : {}),
    },
    canonicalUrl,
    languages,
  );
}
