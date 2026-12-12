/** @jest-environment node */
import {
  CONTENT_LANGUAGE,
  PRODUCT_DESCRIPTION,
  PRODUCT_FACTS,
  SCHEMA_BRAND_NAME,
  WEBSITE_ALTERNATE_NAME,
  WEBSITE_ALTERNATE_NAME_ENABLED,
  WEBSITE_LANGUAGE,
  buildWebSiteInput,
} from "@/lib/schema/config/brand";
import { ORGANIZATION_DESCRIPTION, ORGANIZATION_FACTS, buildOrganizationInput } from "@/lib/schema/config/organization";
import { SchemaIds } from "@/lib/schema/ids";

const ids = new SchemaIds("https://www.pinegen.ai");

describe("lib/schema/config/brand.ts", () => {
  it("has the product facts of the spec", () => {
    expect(SCHEMA_BRAND_NAME).toBe("PineGen AI");
    expect(PRODUCT_FACTS).toEqual({
      applicationCategory: "FinanceApplication",
      applicationSubCategory: "Pine Script code generator for TradingView",
      operatingSystem: "Web",
      screenshotPath: "/images/key-features/InstantCodeGeneration.webp",
    });
  });

  it("has the chosen product description matching the homepage meta description (P0-13 · Phase 10)", () => {
    expect(PRODUCT_DESCRIPTION).toBe(
      "Turn plain-English trading ideas into compiler-validated Pine Script v6 for TradingView. Generate, fix and backtest without coding.",
    );
  });

  it("states the languages: English for the site and for posts, guides, collections and authors (A9)", () => {
    expect(WEBSITE_LANGUAGE).toBe("en");
    expect(CONTENT_LANGUAGE).toBe("en");
  });

  it("keeps WebSite alternateName off, with one constant to turn it on (D7)", () => {
    expect(WEBSITE_ALTERNATE_NAME).toBe("PineGen");
    expect(WEBSITE_ALTERNATE_NAME_ENABLED).toBe(false);
    expect(buildWebSiteInput(ids)).toEqual({ name: "PineGen AI", url: "https://www.pinegen.ai/", inLanguage: "en", alternateName: undefined });
  });
});

describe("lib/schema/config/organization.ts (D7)", () => {
  it("has the facts of D7", () => {
    expect(ORGANIZATION_FACTS).toEqual({
      logoPath: "/logo-icon.png",
      logoWidth: 1014,
      logoHeight: 1014,
      contactType: "customer support",
      contactPath: "/help-center/contact-us",
      availableLanguage: "en",
      parentName: "Ranga Technologies (Pvt) Ltd",
      parentSameAs: "https://www.linkedin.com/company/rangatechnologies",
    });
  });

  it("has the company description provided in Phase 10 (P0-12)", () => {
    expect(ORGANIZATION_DESCRIPTION).toBe(
      "PineGen AI makes an AI tool that turns plain-English trading ideas into Pine Script v6 code for TradingView. It is a product of Ranga Technologies (Pvt) Ltd.",
    );
    expect(buildOrganizationInput(ids).description).toBe(ORGANIZATION_DESCRIPTION);
  });

  it("builds every URL from the site origin", () => {
    const input = buildOrganizationInput(new SchemaIds("https://preview.example.test"));
    expect(input.url).toBe("https://preview.example.test/");
    expect(input.logo?.url).toBe("https://preview.example.test/logo-icon.png");
    expect(input.contactPoint?.url).toBe("https://preview.example.test/help-center/contact-us");
  });

  it("shares the email and the profile links with the footer's list", () => {
    const input = buildOrganizationInput(ids);
    expect(input.email).toBe("info@pinegen.ai");
    expect(input.contactPoint?.email).toBe("info@pinegen.ai");
    expect(input.sameAs).toHaveLength(7);
    expect(input.sameAs?.some((url) => url.includes("discord"))).toBe(false);
  });
});
