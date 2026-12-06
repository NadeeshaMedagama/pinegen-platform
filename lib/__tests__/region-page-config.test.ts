import {
  CMS_PAGES_BY_LOCALE,
  cmsPagesForLocale,
  cmsRouteBelongsToLocale,
  defaultCmsPageForLocale,
  isGccCmsLocale,
} from "@/lib/cms/region-page-config";

describe("region-page-config", () => {
  it("maps USA pages per product spec", () => {
    expect(cmsPagesForLocale("us")).toEqual([
      "home",
      "contact",
      "faq",
      "manual",
      "pricing",
      "features",
      "privacy",
      "terms",
      "refund",
    ]);
  });

  it("maps UK/AU/SG without regional manual", () => {
    for (const loc of ["uk", "au", "sg"] as const) {
      expect(cmsPagesForLocale(loc)).toEqual([
        "home",
        "contact",
        "faq",
        "pricing",
        "features",
        "privacy",
        "terms",
        "refund",
      ]);
    }
  });

  it("GCC is landing-only", () => {
    expect(isGccCmsLocale("ar")).toBe(true);
    expect(cmsPagesForLocale("ar")).toEqual(["home"]);
    expect(defaultCmsPageForLocale("ar")).toBe("home");
  });

  it("filters SEO routes by country", () => {
    expect(cmsRouteBelongsToLocale("/us/pricing", "us")).toBe(true);
    expect(cmsRouteBelongsToLocale("/us/manual", "us")).toBe(true);
    expect(cmsRouteBelongsToLocale("/us/resources", "us")).toBe(false);
    expect(cmsRouteBelongsToLocale("/uk/manual", "uk")).toBe(false);
    expect(cmsRouteBelongsToLocale("/ar", "ar")).toBe(true);
    expect(cmsRouteBelongsToLocale("/ar/pricing", "ar")).toBe(false);
    expect(cmsRouteBelongsToLocale("/pricing", "en")).toBe(true);
    expect(cmsRouteBelongsToLocale("/us/pricing", "en")).toBe(false);
  });

  it("every active geo locale has a page mapping", () => {
    for (const loc of ["en", "us", "uk", "au", "sg", "ar"] as const) {
      expect(CMS_PAGES_BY_LOCALE[loc].length).toBeGreaterThan(0);
    }
  });
});
