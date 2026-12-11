/** @jest-environment node */
/**
 * Unit tests for FeaturesService and ManualService (spec: A6.5 · D10 · N2 · S27 · N23).
 */
import { FeaturesService } from "@/lib/schema/services/FeaturesService";
import { ManualService } from "@/lib/schema/services/ManualService";

describe("FeaturesService (D10 · N2 · N23)", () => {
  it("filters hidden sections, preserves order, resolves shared H1, and extracts first sentences", async () => {
    let fetchCalls = 0;
    const service = new FeaturesService({
      loadFeaturesWithMeta: async (locale) => {
        fetchCalls++;
        return {
          payload: {
            metaTitle: "Fallback Meta Title",
            sections: [
              {
                id: "sec-hidden",
                title: "Hidden Feature",
                body: "Should be excluded.",
                isVisible: false,
              },
              {
                id: "instant-code",
                title: "Instant **Code** Generation",
                body: "<p>Build Pine Script v6.5 strategies in seconds. More details follow here.</p>",
                isVisible: true,
              },
              {
                id: "live-chart",
                title: "Live Preview Chart",
                whatIsIt: {
                  title: "What",
                  body: ["Preview scripts live in browser. Second sentence ignored."],
                },
                subtitle: "Subtitle fallback",
              },
              {
                id: "prompt-builder",
                title: "Prompt Builder",
                subtitle: "Structured prompts for beginners",
              },
            ],
          },
          meta: {
            requestedLocale: locale,
            servedLocale: "en",
            updatedAt: "2026-10-01T12:00:00.000Z",
            isFallback: locale !== "en",
          },
        };
      },
    });

    const uk = await service.getFeatures("uk");
    expect(fetchCalls).toBe(1);

    // Converting an already-loaded payload avoids a second CMS fetch
    const fromExisting = service.fromPayload(
      { h1: "Custom Features H1", sections: [] },
      { requestedLocale: "fr", servedLocale: "fr", isFallback: false },
    );
    expect(fetchCalls).toBe(1);
    expect(fromExisting.h1).toBe("Custom Features H1");
    expect(fromExisting.meta.servedLocale).toBe("fr");

    // H1 fallback: cms.h1 -> cms.metaTitle -> "PineGen AI Features"
    expect(uk.h1).toBe("Fallback Meta Title");
    expect(uk.featureList).toEqual([
      "Instant Code Generation",
      "Live Preview Chart",
      "Prompt Builder",
    ]);
    expect(uk.sections).toEqual([
      {
        id: "instant-code",
        title: "Instant Code Generation",
        description: "Build Pine Script v6.5 strategies in seconds.",
      },
      {
        id: "live-chart",
        title: "Live Preview Chart",
        description: "Preview scripts live in browser.",
      },
      {
        id: "prompt-builder",
        title: "Prompt Builder",
        description: "Structured prompts for beginners",
      },
    ]);
    expect(uk.meta).toEqual({
      requestedLocale: "uk",
      servedLocale: "en",
      updatedAt: "2026-10-01T12:00:00.000Z",
      isFallback: true,
    });

    const defaultTitle = service.fromPayload({ sections: [] });
    expect(defaultTitle.h1).toBe("PineGen AI Features");
  });
});

describe("ManualService (S27 · N23)", () => {
  it("resolves manual H1, updatedAt, and servedLocale with French fallback support", async () => {
    const service = new ManualService({
      loadManualWithMeta: async (locale) => {
        if (locale === "fr") {
          return {
            payload: {
              h1: "",
              navGroups: [{ id: "g1", title: "Début", order: 0, isVisible: true }],
              pages: [{ slug: "welcome", title: "Bienvenue", sidebarLabel: "Bienvenue", navGroupId: "g1", blocks: [] }],
            },
            meta: {
              requestedLocale: "fr",
              servedLocale: "fr",
              updatedAt: "2026-11-10T09:00:00.000Z",
              isFallback: false,
            },
          };
        }
        return {
          payload: {
            h1: "PineGen User Guide",
          },
          meta: {
            requestedLocale: locale,
            servedLocale: "en",
            updatedAt: "2026-11-01T09:00:00.000Z",
            isFallback: locale !== "en",
          },
        };
      },
    });

    const fr = await service.getManual("fr");
    expect(fr.h1).toBe("Manuel PineGen AI");
    expect(fr.updatedAt).toBe("2026-11-10T09:00:00.000Z");
    expect(fr.servedLocale).toBe("fr");
    expect(fr.isFallback).toBe(false);

    const sa = await service.getManual("sa");
    expect(sa.h1).toBe("PineGen User Guide");
    expect(sa.servedLocale).toBe("en");
    expect(sa.isFallback).toBe(true);

    const emptyDefault = service.fromPayload(null);
    expect(emptyDefault.h1).toBe("User Manual");
  });
});
