import { getCmsCacheService } from "@/lib/cms/cache/cms-cache";
import {
  cmsPreviewRowMatchesOwner,
  resolveCmsStorageContext,
} from "@/lib/cms/resolve-cms-preview";
import type {
  CmsPageKey,
  LegalPolicyCmsPayload,
  LegalPolicyCmsSection,
  LegalPolicyCmsSubsection,
} from "@/lib/cms/types";
import getConfig from "@/app/utils/config";

export type LegalPolicyPageKey = Extract<CmsPageKey, "privacy" | "terms" | "refund">;

export type LegalPolicyContent = {
  id: number;
  title: string;
  lastUpdated: string;
  introduction: string;
  sections: Array<{
    id: number;
    heading: string;
    content: string;
    order?: number;
    subsections?: Array<{
      id: number;
      heading: string;
      content: string;
      order?: number;
    }>;
  }>;
};

const DEFAULT_TITLES: Record<LegalPolicyPageKey, string> = {
  privacy: "Privacy Policy",
  terms: "Terms and Conditions",
  refund: "Refund Policy",
};

const STRAPI_POLICY_SLUGS: Record<LegalPolicyPageKey, string> = {
  terms: "terms-and-conditions",
  privacy: "privacy-policy",
  refund: "refund-policy",
};

function pickString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function normalizeSubsections(
  subsections: readonly LegalPolicyCmsSubsection[] | undefined,
): LegalPolicyContent["sections"][number]["subsections"] {
  const rows = (subsections ?? [])
    .map((subsection, index) => {
      const heading = pickString(subsection.heading);
      if (!heading) return null;
      return {
        id: index + 1,
        heading,
        content: pickString(subsection.content) ?? "",
        order: subsection.order ?? index,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  rows.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  return rows.length ? rows : undefined;
}

function normalizeSections(
  sections: readonly LegalPolicyCmsSection[] | undefined,
): LegalPolicyContent["sections"] {
  const rows = (sections ?? [])
    .map((section, index) => {
      const heading = pickString(section.heading);
      if (!heading) return null;
      return {
        id: index + 1,
        heading,
        content: pickString(section.content) ?? "",
        order: section.order ?? index,
        subsections: normalizeSubsections(section.subsections),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  rows.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  return rows;
}

function hasRenderablePolicy(payload: Partial<LegalPolicyCmsPayload>): boolean {
  return Boolean(
    pickString(payload.introduction) || normalizeSections(payload.sections).length,
  );
}

function normalizeLegalPolicy(
  page: LegalPolicyPageKey,
  payload: Partial<LegalPolicyCmsPayload>,
): LegalPolicyContent | null {
  if (!hasRenderablePolicy(payload)) return null;

  return {
    id: 0,
    title: pickString(payload.title) ?? DEFAULT_TITLES[page],
    lastUpdated: pickString(payload.lastUpdated) ?? "",
    introduction: pickString(payload.introduction) ?? "",
    sections: normalizeSections(payload.sections),
  };
}

async function findPolicyRow(
  page: LegalPolicyPageKey,
  locale: string,
  envKey: string,
): Promise<Record<string, unknown> | null> {
  try {
    return await getCmsCacheService().findPage(page, locale, envKey);
  } catch {
    return null;
  }
}

export async function fetchLegalPolicyFromStrapi(
  page: LegalPolicyPageKey,
): Promise<LegalPolicyContent | null> {
  const strapiUrl =
    getConfig().STRAPI_URL ||
    (typeof process !== "undefined" && process.env?.STRAPI_URL) ||
    "https://cms.pinegen.ai";
  if (!strapiUrl) return null;

  const slug = STRAPI_POLICY_SLUGS[page];
  const url = `${strapiUrl.replace(/\/+$/, "")}/api/${slug}?populate=*&filters[publishedAt][$notNull]=true`;

  try {
    const res = await fetch(url, {
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const item = Array.isArray(json.data) ? json.data[0] : json.data;
    if (!item) return null;

    const isFlat = !item.attributes && item.title !== undefined;
    const attrs = isFlat ? item : item.attributes || item;

    const sectionsData = attrs.sections || attrs.policy_sections || [];
    const sections: LegalPolicyCmsSection[] = Array.isArray(sectionsData)
      ? sectionsData.map((s: any, idx: number) => ({
          heading: s.heading || "",
          content:
            typeof s.content === "string"
              ? s.content
              : (s.content?.text || s.content?.html || ""),
          order: s.order ?? idx + 1,
          subsections: Array.isArray(s.subsections || s.policy_subsections)
            ? (s.subsections || s.policy_subsections).map(
                (sub: any, sidx: number) => ({
                  heading: sub.heading || "",
                  content:
                    typeof sub.content === "string"
                      ? sub.content
                      : (sub.content?.text || sub.content?.html || ""),
                  order: sub.order ?? sidx + 1,
                }),
              )
            : undefined,
        }))
      : [];

    let intro = attrs.introduction || item.introduction || "";
    if (typeof intro === "object" && intro !== null) {
      if (intro.text) intro = intro.text;
      else if (intro.html) intro = intro.html;
      else intro = JSON.stringify(intro);
    }

    return normalizeLegalPolicy(page, {
      title: attrs.title || DEFAULT_TITLES[page],
      lastUpdated: attrs.lastUpdated || attrs.updatedAt || "",
      introduction: String(intro),
      sections,
    });
  } catch {
    return null;
  }
}

export function loadStaticLegalPolicyFallback(
  page: LegalPolicyPageKey,
): LegalPolicyContent | null {
  try {
    const fs = require("fs");
    const path = require("path");
    const filePath = path.resolve(process.cwd(), `data/cms-${page}.json`);
    if (fs.existsSync(filePath)) {
      const fileData = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      const payload = fileData.payload || fileData.data?.en?.payload || fileData;
      return normalizeLegalPolicy(page, payload);
    }
  } catch {
    // ignore filesystem read error
  }
  return null;
}

export async function getLegalPolicyCms(
  page: LegalPolicyPageKey,
  locale: string,
): Promise<LegalPolicyContent | null> {
  const loc = (locale || "en").trim().toLowerCase();
  const storage = await resolveCmsStorageContext();

  let row = await findPolicyRow(page, loc, storage.envKey);
  if (!cmsPreviewRowMatchesOwner(row, storage.previewOwnerId)) {
    row = await findPolicyRow(page, loc, storage.liveEnvKey);
  }

  let normalized = row ? normalizeLegalPolicy(page, row as Partial<LegalPolicyCmsPayload>) : null;

  if (!normalized && loc !== "en") {
    let fallbackRow = await findPolicyRow(page, "en", storage.envKey);
    if (!cmsPreviewRowMatchesOwner(fallbackRow, storage.previewOwnerId)) {
      fallbackRow = await findPolicyRow(page, "en", storage.liveEnvKey);
    }
    if (fallbackRow) {
      normalized = normalizeLegalPolicy(page, fallbackRow as Partial<LegalPolicyCmsPayload>);
    }
  }

  if (normalized) {
    return normalized;
  }

  // Fallback 1: Strapi (source headless CMS)
  const strapiPolicy = await fetchLegalPolicyFromStrapi(page);
  if (strapiPolicy) {
    return strapiPolicy;
  }

  // Fallback 2: Local bundled static JSON backup file (zero external dependencies)
  const staticPolicy = loadStaticLegalPolicyFallback(page);
  if (staticPolicy) {
    return staticPolicy;
  }

  return null;
}
