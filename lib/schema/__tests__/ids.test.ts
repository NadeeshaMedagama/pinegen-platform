/** @jest-environment node */
import { SCHEMA_BRAND_NAME, SchemaIds, getSchemaIds } from "@/lib/schema/ids";

const ids = new SchemaIds("https://www.pinegen.ai");

describe("SchemaIds (spec: A6.2, every id in the level tree)", () => {
  describe("site-wide ids", () => {
    it("come from the site origin", () => {
      expect(ids.organization()).toBe("https://www.pinegen.ai/#organization");
      expect(ids.website()).toBe("https://www.pinegen.ai/#website");
      expect(ids.product()).toBe("https://www.pinegen.ai/#softwareapplication");
    });

    it("list the three that a page graph may reference without defining", () => {
      expect(ids.siteWide()).toEqual([ids.organization(), ids.website(), ids.product()]);
      expect(ids.isSiteWide(ids.product())).toBe(true);
      expect(ids.isSiteWide("https://www.pinegen.ai/#software")).toBe(false);
    });

    it("do not depend on a trailing slash or spaces in the origin", () => {
      expect(new SchemaIds(" https://www.pinegen.ai/// ").organization()).toBe("https://www.pinegen.ai/#organization");
      expect(new SchemaIds("https://www.pinegen.ai/").root).toBe("https://www.pinegen.ai");
    });
  });

  describe("page ids take the canonical URL", () => {
    const canonical = "https://www.pinegen.ai/uk/pricing";

    it.each([
      ["page", ids.page(canonical), `${canonical}#webpage`],
      ["breadcrumb", ids.breadcrumb(canonical), `${canonical}#breadcrumb`],
      ["faq", ids.faq(canonical), `${canonical}#faq`],
      ["question 1", ids.question(canonical, 1), `${canonical}#faq-question-1`],
      ["question 12", ids.question(canonical, 12), `${canonical}#faq-question-12`],
      ["article", ids.article(canonical), `${canonical}#article`],
      ["manual", ids.manual(canonical), `${canonical}#manual`],
      ["itemList", ids.itemList(canonical), `${canonical}#itemlist`],
      ["featuresList", ids.featuresList(canonical), `${canonical}#features-list`],
      ["offers", ids.offers(canonical), `${canonical}#offers`],
    ])("%s", (_name, actual, expected) => {
      expect(actual).toBe(expected);
    });

    it("keeps the region prefix: /uk is not /", () => {
      expect(ids.page("https://www.pinegen.ai/uk")).toBe("https://www.pinegen.ai/uk#webpage");
      expect(ids.page("https://www.pinegen.ai/")).toBe("https://www.pinegen.ai/#webpage");
    });

    it("strips any #fragment from the canonical URL", () => {
      expect(ids.page("https://www.pinegen.ai/pricing#plans")).toBe("https://www.pinegen.ai/pricing#webpage");
      expect(ids.pageBase("https://www.pinegen.ai/pricing#plans")).toBe("https://www.pinegen.ai/pricing");
    });

    it("never produces a double slash from a trailing slash", () => {
      expect(ids.page("https://www.pinegen.ai/uk/")).toBe("https://www.pinegen.ai/uk/#webpage");
      expect(ids.page("https://www.pinegen.ai/uk/")).not.toMatch(/\/\/#/);
    });

    it("every page-specific id starts with the canonical URL", () => {
      for (const id of [ids.page, ids.breadcrumb, ids.faq, ids.article, ids.manual, ids.itemList, ids.featuresList, ids.offers]) {
        expect(id.call(ids, canonical).startsWith(canonical)).toBe(true);
      }
    });
  });

  describe("author ids use the author page URL", () => {
    const author = "https://www.pinegen.ai/resources/authors/jane-doe";

    it("Person and Organization", () => {
      expect(ids.person(author)).toBe(`${author}#person`);
      expect(ids.authorOrganization(author)).toBe(`${author}#organization`);
    });
  });

  describe("absolute()", () => {
    it.each([
      ["/", "https://www.pinegen.ai/"],
      ["", "https://www.pinegen.ai/"],
      ["/help-center/contact-us", "https://www.pinegen.ai/help-center/contact-us"],
      ["help-center/contact-us", "https://www.pinegen.ai/help-center/contact-us"],
      ["//logo-icon.png", "https://www.pinegen.ai/logo-icon.png"],
      ["/og.png?v=20250330", "https://www.pinegen.ai/og.png?v=20250330"],
    ])("%p → %p", (path, expected) => {
      expect(ids.absolute(path)).toBe(expected);
    });

    it("defaults to the site root", () => {
      expect(ids.absolute()).toBe("https://www.pinegen.ai/");
    });
  });

  it("never throws on odd input", () => {
    expect(() => ids.page("")).not.toThrow();
    expect(ids.page("")).toBe("#webpage");
    expect(() => ids.question("not a url", 0)).not.toThrow();
  });
});

describe("the legacy exports the old builders still use", () => {
  it("SCHEMA_BRAND_NAME", () => {
    expect(SCHEMA_BRAND_NAME).toBe("PineGen AI");
  });

  it("getSchemaIds keeps its shape", () => {
    expect(getSchemaIds("https://www.pinegen.ai/")).toEqual({
      root: "https://www.pinegen.ai",
      organizationId: "https://www.pinegen.ai/#organization",
      websiteId: "https://www.pinegen.ai/#website",
    });
  });
});
