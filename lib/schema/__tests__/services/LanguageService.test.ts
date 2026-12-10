/** @jest-environment node */
/**
 * Unit tests for LanguageService (spec: A6.5 · A9 · D5 · S3 · N10 · N23 · DECISIONS P0-9).
 */
import type { RegionCode } from "@/config/regions";
import { LanguageService } from "@/lib/schema/services/LanguageService";

const A9_EXPECTED: ReadonlyArray<{
  region: RegionCode;
  pathPrefix: string;
  tag: string;
  manualTag: string;
  dir: "ltr" | "rtl";
  manualDir: "ltr" | "rtl";
  hreflang: string;
}> = [
  { region: "global", pathPrefix: "", tag: "en", manualTag: "en", dir: "ltr", manualDir: "ltr", hreflang: "x-default" },
  { region: "us", pathPrefix: "/us", tag: "en-US", manualTag: "en-US", dir: "ltr", manualDir: "ltr", hreflang: "en-US" },
  { region: "uk", pathPrefix: "/uk", tag: "en-GB", manualTag: "en-GB", dir: "ltr", manualDir: "ltr", hreflang: "en-GB" },
  { region: "au", pathPrefix: "/au", tag: "en-AU", manualTag: "en-AU", dir: "ltr", manualDir: "ltr", hreflang: "en-AU" },
  { region: "sg", pathPrefix: "/sg", tag: "en-SG", manualTag: "en-SG", dir: "ltr", manualDir: "ltr", hreflang: "en-SG" },
  { region: "ar", pathPrefix: "/ar", tag: "ar", manualTag: "ar", dir: "rtl", manualDir: "rtl", hreflang: "ar" },
  { region: "tr", pathPrefix: "/tr", tag: "tr", manualTag: "en", dir: "ltr", manualDir: "ltr", hreflang: "tr" },
  { region: "ca", pathPrefix: "/ca", tag: "en-CA", manualTag: "en-CA", dir: "ltr", manualDir: "ltr", hreflang: "en-CA" },
  { region: "sa", pathPrefix: "/sa", tag: "ar-SA", manualTag: "en", dir: "rtl", manualDir: "ltr", hreflang: "ar-SA" },
  { region: "ae", pathPrefix: "/ae", tag: "en-AE", manualTag: "en-AE", dir: "ltr", manualDir: "ltr", hreflang: "en-AE" },
  { region: "za", pathPrefix: "/za", tag: "en-ZA", manualTag: "en-ZA", dir: "ltr", manualDir: "ltr", hreflang: "en-ZA" },
  { region: "ph", pathPrefix: "/ph", tag: "en-PH", manualTag: "en-PH", dir: "ltr", manualDir: "ltr", hreflang: "en-PH" },
  { region: "th", pathPrefix: "/th", tag: "en-TH", manualTag: "en-TH", dir: "ltr", manualDir: "ltr", hreflang: "en-TH" },
  { region: "pl", pathPrefix: "/pl", tag: "en-PL", manualTag: "en-PL", dir: "ltr", manualDir: "ltr", hreflang: "en-PL" },
  { region: "nl", pathPrefix: "/nl", tag: "en-NL", manualTag: "en-NL", dir: "ltr", manualDir: "ltr", hreflang: "en-NL" },
  { region: "fr", pathPrefix: "/fr", tag: "fr-FR", manualTag: "fr-FR", dir: "ltr", manualDir: "ltr", hreflang: "fr-FR" },
];

describe("LanguageService (A9 · D5 · N23)", () => {
  const service = new LanguageService();

  it("matches the full A9 table across all 16 regions for home/marketing, userManual, content, htmlAttributes, and hreflangFor", () => {
    for (const row of A9_EXPECTED) {
      expect(service.contentLanguage(row.region, "home")).toBe(row.tag);
      expect(service.contentLanguage(row.region, "pricing")).toBe(row.tag);
      expect(service.contentLanguage(row.region, "features")).toBe(row.tag);
      expect(service.contentLanguage(row.region, "faqHub")).toBe(row.tag);
      expect(service.contentLanguage(row.region, "contact")).toBe(row.tag);
      expect(service.contentLanguage(row.region, "userManual")).toBe(row.manualTag);

      // Content templates are always English
      expect(service.contentLanguage(row.region, "collection")).toBe("en");
      expect(service.contentLanguage(row.region, "article")).toBe("en");
      expect(service.contentLanguage(row.region, "author")).toBe("en");

      // htmlAttributes
      const homePath = row.pathPrefix || "/";
      expect(service.htmlAttributes(homePath)).toEqual({
        lang: row.tag,
        dir: row.dir,
      });
      const pricingPath = row.pathPrefix ? `${row.pathPrefix}/pricing` : "/pricing";
      expect(service.htmlAttributes(`${pricingPath}?foo=bar#sec`)).toEqual({
        lang: row.tag,
        dir: row.dir,
      });

      const manualPath = row.pathPrefix
        ? `${row.pathPrefix}/user-manual`
        : "/help-center/user-manual";
      expect(service.htmlAttributes(manualPath)).toEqual({
        lang: row.manualTag,
        dir: row.manualDir,
      });

      // hreflang
      expect(service.hreflangFor(row.region)).toBe(row.hreflang);
    }
  });

  it("uses the served row's language on cross-language CMS fallback (N23), while keeping English regional tags on same-language fallbacks", () => {
    // Non-English regions falling back to English CMS rows report "en"
    expect(service.contentLanguage("tr", "home", "en")).toBe("en");
    expect(service.contentLanguage("sa", "pricing", "en")).toBe("en");
    expect(service.contentLanguage("ar", "home", "en")).toBe("en");
    expect(service.contentLanguage("fr", "contact", "en")).toBe("en");
    expect(service.contentLanguage("fr", "userManual", "en")).toBe("en");
    expect(service.contentLanguage("fr", "features", "us")).toBe("en-US");

    // Non-English regions with their own row keep their regional tag
    expect(service.contentLanguage("tr", "home", "tr")).toBe("tr");
    expect(service.contentLanguage("sa", "pricing", "sa")).toBe("ar-SA");
    expect(service.contentLanguage("fr", "userManual", "fr")).toBe("fr-FR");

    // English regions falling back to global "en" or "us" CMS row keep their regional tag so
    // inLanguage === <html lang> === hreflang (A10)
    expect(service.contentLanguage("uk", "pricing", "en")).toBe("en-GB");
    expect(service.contentLanguage("au", "features", "us")).toBe("en-AU");
    expect(service.contentLanguage("ae", "contact", "en")).toBe("en-AE");
  });

  it("never outputs bare country codes (ca, sa, ae, za, ph) as language tags (S3)", () => {
    const bare = new Set(["ca", "sa", "ae", "za", "ph"]);
    for (const region of ["ca", "sa", "ae", "za", "ph"] as const) {
      expect(bare.has(service.contentLanguage(region, "faqHub"))).toBe(false);
      expect(bare.has(service.contentLanguage(region, "userManual"))).toBe(false);
      expect(bare.has(service.htmlAttributes(`/${region}/frequently-asked-questions`).lang)).toBe(false);
    }
  });
});
