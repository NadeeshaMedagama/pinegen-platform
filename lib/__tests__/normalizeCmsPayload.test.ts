import {
  cmsArrayFromKeyedMap,
  normalizeHomeCmsPayload,
  normalizePricingCmsPayload,
} from "../cms/normalize-cms-payload";
import {
  cmsEnvironmentKeyFromRequest,
  cmsPreviewEnvironmentKey,
  sanitizeCmsEnvironmentKey,
} from "../cms/environment";

describe("normalizeCmsPayload", () => {
  it("converts numeric keyed map to array", () => {
    const raw = {
      "0": { id: "pro", displayName: "Pro Plan" },
      "1": { id: "business", displayName: "Business" },
    };
    const arr = cmsArrayFromKeyedMap<{ id: string; displayName?: string }>(raw);
    expect(arr).toHaveLength(2);
    expect(arr[0]?.id).toBe("pro");
    expect(arr[1]?.id).toBe("business");
  });

  it("converts plan-id keyed map to array with ids", () => {
    const raw = {
      pro: { displayName: "Pro Plus" },
      hobby: { displayName: "Free" },
    };
    const arr = cmsArrayFromKeyedMap<{ id: string; displayName?: string }>(raw);
    expect(arr.map((x) => x.id).sort()).toEqual(["hobby", "pro"]);
    expect(arr.find((x) => x.id === "pro")?.displayName).toBe("Pro Plus");
  });

  it("normalizes pricing payload lists for the page loader", () => {
    const row = {
      metaTitle: "Custom pricing",
      planOverrides: { pro: { displayName: "Pro CMS" } },
      pricingFaqs: { "0": { question: "Q", answer: "A" } },
    };
    const out = normalizePricingCmsPayload(row);
    expect(out.metaTitle).toBe("Custom pricing");
    expect(out.planOverrides?.[0]?.id).toBe("pro");
    expect(out.pricingFaqs?.[0]?.question).toBe("Q");
  });

  it("normalizes home features and faqs from keyed maps", () => {
    // Raw CMS rows store lists as keyed maps, not the arrays the type describes.
    const row: Record<string, unknown> = {
      heroTitleLine1: "Hello",
      features: { "0": { title: "F1", description: "D1" } },
      faqs: { "0": { question: "HQ", answer: "HA" } },
    };
    const out = normalizeHomeCmsPayload(row);
    expect(out.heroTitleLine1).toBe("Hello");
    expect(out.features?.[0]?.title).toBe("F1");
    expect(out.faqs?.[0]?.question).toBe("HQ");
  });
});

describe("cms environment + preview path", () => {
  it("maps production host from forwarded header (API proxy case)", () => {
    const req = {
      url: "http://localhost:3000/api/cms-editor-space/content",
      headers: {
        get: (name: string) =>
          name === "x-forwarded-host" ? "www.pinegen.ai" : null,
      },
    } as Request;
    expect(cmsEnvironmentKeyFromRequest(req)).toBe("prod");
  });

  it("preview env key sanitizes consistently for CMS storage keys", () => {
    const preview = cmsPreviewEnvironmentKey("prod");
    expect(sanitizeCmsEnvironmentKey(preview)).toBe("prod-preview");
  });
});
