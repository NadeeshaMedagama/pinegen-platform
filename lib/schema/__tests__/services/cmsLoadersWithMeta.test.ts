/** @jest-environment node */
/**
 * Unit tests for Phase 3 `*WithMeta` CMS loaders (spec: A6.5 · A9 · N23).
 */
import type { CmsRowLookupDeps } from "@/lib/cms/cms-loader-meta";
import { getContactCmsWithMeta } from "@/lib/cms/load-contact";
import { getFaqCmsWithMeta } from "@/lib/cms/load-faq";
import { getFeaturesCmsWithMeta } from "@/lib/cms/load-features";
import { getHomeCmsWithMeta } from "@/lib/cms/load-home";
import { getManualCmsWithMeta } from "@/lib/cms/load-manual";
import { getPricingCmsWithMeta } from "@/lib/cms/load-pricing";
import { getResourcesCmsWithMeta } from "@/lib/cms/load-resources";
import { fetchFaqFromCmsWithMeta } from "@/lib/faq/fetchFaqFromCms";
import { fetchManualFromCmsWithMeta } from "@/lib/manual/fetchManualFromCms";

function makeFakeCmsDeps(
  rows: Record<string, Record<string, unknown> | null>,
  storage = { envKey: "prod", liveEnvKey: "prod", previewOwnerId: null as string | null },
): CmsRowLookupDeps {
  return {
    getStorageContext: async () => storage,
    getCache: () => ({
      async findPage(page, locale, envKey) {
        return rows[`${envKey}:${page}:${locale}`] ?? null;
      },
    }),
  };
}

describe("CMS loaders WithMeta variants (N23)", () => {
  it("returns servedLocale, updatedAt, and isFallback: false when the requested locale row exists", async () => {
    const deps = makeFakeCmsDeps({
      "prod:home:fr": {
        heroTitleLine1: "Accueil FR",
        updatedAt: "2026-06-12T09:58:38.035+00:00",
        revision: 4,
      },
      "prod:pricing:tr": {
        pricingSectionTitle: "Fiyatlandırma",
        updatedAt: "2026-07-01T12:00:00.000Z",
      },
      "prod:features:uk": {
        h1: "UK Features",
        updatedAt: "2026-08-01T00:00:00.000Z",
      },
      "prod:faq:sa": {
        h1: "الأسئلة",
        categories: [{ name: "عام", slug: "general", order: 0, isVisible: true }],
        items: [{ question: "س؟", answer: "ج.", categorySlug: "general", isVisible: true }],
        updatedAt: "2026-08-05T10:00:00.000Z",
      },
      "prod:contact:au": {
        heroTitle: "Contact Australia",
        updatedAt: "2026-08-10T10:00:00.000Z",
      },
      "prod:manual:fr": {
        h1: "Manuel PineGen AI",
        updatedAt: "2026-09-01T08:30:00.000Z",
        pages: [{ slug: "welcome", title: "Bienvenue", sidebarLabel: "Bienvenue", navGroupId: "start", blocks: [] }],
        navGroups: [{ id: "start", title: "Début", order: 0, isVisible: true }],
      },
      "prod:resources:en": {
        h1: "PineGen Resources",
        updatedAt: "2026-09-10T00:00:00.000Z",
      },
    });

    const home = await getHomeCmsWithMeta("fr", deps);
    expect(home.payload?.heroTitleLine1).toBe("Accueil FR");
    expect(home.meta).toEqual({
      requestedLocale: "fr",
      servedLocale: "fr",
      updatedAt: "2026-06-12T09:58:38.035+00:00",
      isFallback: false,
    });
    expect("updatedAt" in (home.payload as Record<string, unknown>)).toBe(false);

    const pricing = await getPricingCmsWithMeta("tr", deps);
    expect(pricing.payload?.pricingSectionTitle).toBe("Fiyatlandırma");
    expect(pricing.meta).toEqual({
      requestedLocale: "tr",
      servedLocale: "tr",
      updatedAt: "2026-07-01T12:00:00.000Z",
      isFallback: false,
    });

    const features = await getFeaturesCmsWithMeta("uk", deps);
    expect(features.payload?.h1).toBe("UK Features");
    expect(features.meta.servedLocale).toBe("uk");
    expect(features.meta.isFallback).toBe(false);

    const faq = await getFaqCmsWithMeta("sa", deps);
    expect(faq.meta.servedLocale).toBe("sa");
    expect(faq.meta.isFallback).toBe(false);

    const contact = await getContactCmsWithMeta("au", deps);
    expect(contact.meta.servedLocale).toBe("au");
    expect(contact.meta.isFallback).toBe(false);

    const manual = await getManualCmsWithMeta("fr", deps);
    expect(manual.payload?.h1).toBe("Manuel PineGen AI");
    expect(manual.meta).toEqual({
      requestedLocale: "fr",
      servedLocale: "fr",
      updatedAt: "2026-09-01T08:30:00.000Z",
      isFallback: false,
    });

    const resources = await getResourcesCmsWithMeta("en", deps);
    expect(resources.payload?.h1).toBe("PineGen Resources");
    expect(resources.meta).toEqual({
      requestedLocale: "en",
      servedLocale: "en",
      updatedAt: "2026-09-10T00:00:00.000Z",
      isFallback: false,
    });
  });

  it("reports fallback metadata when a regional row falls back to en or us", async () => {
    const deps = makeFakeCmsDeps({
      "prod:home:en": {
        heroTitleLine1: "Global Hero",
        updatedAt: "2026-05-01T00:00:00.000Z",
      },
      "prod:features:us": {
        h1: "US Features Fallback",
        updatedAt: "2026-05-02T00:00:00.000Z",
      },
    });

    const home = await getHomeCmsWithMeta("tr", deps);
    expect(home.payload?.heroTitleLine1).toBe("Global Hero");
    expect(home.meta).toEqual({
      requestedLocale: "tr",
      servedLocale: "en",
      updatedAt: "2026-05-01T00:00:00.000Z",
      isFallback: true,
    });

    const features = await getFeaturesCmsWithMeta("nl", deps);
    expect(features.payload?.h1).toBe("US Features Fallback");
    expect(features.meta).toEqual({
      requestedLocale: "nl",
      servedLocale: "us",
      updatedAt: "2026-05-02T00:00:00.000Z",
      isFallback: true,
    });
  });

  it("falls back cleanly across fetchFaqFromCmsWithMeta and fetchManualFromCmsWithMeta when regional row has empty collections", async () => {
    const deps = makeFakeCmsDeps({
      "prod:faq:uk": {
        h1: "UK FAQ (no categories)",
        categories: [],
        items: [],
        updatedAt: "2026-05-01T00:00:00.000Z",
      },
      "prod:faq:en": {
        categories: [{ name: "General", slug: "general", order: 0, isVisible: true }],
        items: [{ question: "Q1?", answer: "A1.", categorySlug: "general", isVisible: true }],
        updatedAt: "2026-06-01T00:00:00.000Z",
      },
      "prod:manual:de": {
        h1: "",
        pages: [],
        updatedAt: "2026-04-01T00:00:00.000Z",
      },
      "prod:manual:en": {
        h1: "User Manual",
        navGroups: [{ id: "g", title: "Start", order: 0, isVisible: true }],
        pages: [{ slug: "welcome", title: "Welcome", sidebarLabel: "Welcome", navGroupId: "g", blocks: [] }],
        updatedAt: "2026-07-15T00:00:00.000Z",
      },
    });

    const faqHub = await fetchFaqFromCmsWithMeta("uk", deps);
    expect(faqHub.payload?.faqsByCategory.general).toHaveLength(1);
    expect(faqHub.meta).toEqual({
      requestedLocale: "uk",
      servedLocale: "en",
      updatedAt: "2026-06-01T00:00:00.000Z",
      isFallback: true,
    });

    const manual = await fetchManualFromCmsWithMeta("de", deps);
    expect(manual.payload?.h1).toBe("User Manual");
    expect(manual.meta).toEqual({
      requestedLocale: "de",
      servedLocale: "en",
      updatedAt: "2026-07-15T00:00:00.000Z",
      isFallback: true,
    });
  });

  it("handles missing DB rows without inventing current-time updatedAt dates", async () => {
    const emptyDeps = makeFakeCmsDeps({});

    const home = await getHomeCmsWithMeta("tr", emptyDeps);
    expect(home.payload).toBeNull();
    expect(home.meta.updatedAt).toBeUndefined();

    const features = await getFeaturesCmsWithMeta("fr", emptyDeps);
    expect(features.payload?.sections?.length).toBeGreaterThan(0);
    expect(features.meta).toEqual({
      requestedLocale: "fr",
      servedLocale: "en",
      updatedAt: undefined,
      isFallback: true,
    });

    const pricing = await getPricingCmsWithMeta("tr", emptyDeps);
    expect(pricing.payload?.pricingSectionTitle).toBeTruthy();
    expect(pricing.meta).toEqual({
      requestedLocale: "tr",
      servedLocale: "en",
      updatedAt: undefined,
      isFallback: true,
    });
  });
});
