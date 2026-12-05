import {
  buildAbsoluteUrl,
  buildCanonicalUrl,
  buildLanguageAlternates,
  isGlobalOnlySeoPath,
  resolveCanonicalPath,
} from "../seo/seo-utils";

const ORIGIN = "https://www.pinegen.ai";

describe("seo-utils canonical rules", () => {
  it("canonicalizes global-only /resources to the global URL", () => {
    expect(resolveCanonicalPath("uk", "/resources")).toBe("/resources");
    const { absoluteUrl } = buildCanonicalUrl("uk", "/resources", {
      origin: ORIGIN,
    });
    expect(absoluteUrl).toBe("https://www.pinegen.ai/resources");
  });

  it("marks /resources as global-only", () => {
    expect(isGlobalOnlySeoPath("/resources")).toBe(true);
  });

  it("self-canonicalizes US shared marketing sub-pages", () => {
    expect(resolveCanonicalPath("us", "/pricing")).toBe("/us/pricing");
    expect(resolveCanonicalPath("us", "/frequently-asked-questions")).toBe("/us/frequently-asked-questions");
    expect(resolveCanonicalPath("us", "/contact-us")).toBe("/us/contact-us");
  });

  it("uses trailing slash only on the global home canonical URL", () => {
    expect(buildAbsoluteUrl("/", { origin: ORIGIN })).toBe(
      "https://www.pinegen.ai/",
    );
    expect(buildAbsoluteUrl("/uk", { origin: ORIGIN })).toBe(
      "https://www.pinegen.ai/uk",
    );
    expect(buildAbsoluteUrl("/pine-scripts-ai-ar", { origin: ORIGIN })).toBe(
      "https://www.pinegen.ai/pine-scripts-ai-ar",
    );
  });

  it("omits trailing slash on all non-root paths", () => {
    expect(buildAbsoluteUrl("/pricing", { origin: ORIGIN })).toBe(
      "https://www.pinegen.ai/pricing",
    );
    expect(buildAbsoluteUrl("/uk/pricing", { origin: ORIGIN })).toBe(
      "https://www.pinegen.ai/uk/pricing",
    );
  });
});

describe("seo-utils hreflang cluster", () => {
  it("includes x-default, en, and all geo region alternates on home", () => {
    const alternates = buildLanguageAlternates("/", { origin: ORIGIN });
    expect(alternates["x-default"]).toBe("https://www.pinegen.ai/");
    expect(alternates.en).toBe("https://www.pinegen.ai/");
    expect(alternates["en-US"]).toBe("https://www.pinegen.ai/us");
    expect(alternates["en-GB"]).toBe("https://www.pinegen.ai/uk");
    expect(alternates["en-AU"]).toBe("https://www.pinegen.ai/au");
    expect(alternates["en-SG"]).toBe("https://www.pinegen.ai/sg");
    expect(alternates["ar-SA"]).toBe(
      "https://www.pinegen.ai/sa",
    );
  });

  it("does not use trailing slashes for x-default on sub-pages", () => {
    // /frequently-asked-questions is the logical global path; getRegionPath("global", ...)
    // maps it to /help-center/frequently-asked-questions for the canonical x-default/en URLs.
    // Regional hreflangs (en-US, en-GB, …) are produced by buildAlternateUrlForRegion
    // which extracts the slug from the help-center prefix to build /us/... and /uk/... URLs.
    const alternates = buildLanguageAlternates("/frequently-asked-questions", { origin: ORIGIN });
    expect(alternates["x-default"]).toBe("https://www.pinegen.ai/help-center/frequently-asked-questions");
    expect(alternates.en).toBe("https://www.pinegen.ai/help-center/frequently-asked-questions");
    expect(alternates["en-US"]).toBe("https://www.pinegen.ai/us/frequently-asked-questions");
    expect(alternates["en-GB"]).toBe("https://www.pinegen.ai/uk/frequently-asked-questions");

    const pricing = buildLanguageAlternates("/pricing", { origin: ORIGIN });
    expect(pricing["x-default"]).toBe("https://www.pinegen.ai/pricing");
    expect(pricing.en).toBe("https://www.pinegen.ai/pricing");

    const features = buildLanguageAlternates("/features", { origin: ORIGIN });
    expect(features["x-default"]).toBe("https://www.pinegen.ai/features");
    expect(features.en).toBe("https://www.pinegen.ai/features");

    const contact = buildLanguageAlternates("/contact-us", { origin: ORIGIN });
    expect(contact["x-default"]).toBe("https://www.pinegen.ai/help-center/contact-us");
    expect(contact.en).toBe("https://www.pinegen.ai/help-center/contact-us");
  });

  it("maps GCC country Arabic alternates to the Arabic landing page", () => {
    const home = buildLanguageAlternates("/", { origin: ORIGIN });
    expect(home["ar-SA"]).toBe("https://www.pinegen.ai/sa");

    const pricing = buildLanguageAlternates("/pricing", { origin: ORIGIN });
    expect(pricing["en-GB"]).toBe("https://www.pinegen.ai/uk/pricing");
  });
});
