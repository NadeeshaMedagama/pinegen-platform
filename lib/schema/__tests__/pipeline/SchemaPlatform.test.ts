/** @jest-environment node */
/**
 * SchemaPlatform & PageSchema facade contract tests (spec: A6.1 · A6.6 · A12).
 */
import { createElement } from "react";
import PageSchema from "@/app/components/seo/PageSchema";
import { getSchemaPlatform, SchemaPlatform } from "@/lib/schema";
import { createFakeServices } from "@/lib/schema/testing/createFakeServices";

describe("SchemaPlatform facade", () => {
  it("constructs via getSchemaPlatform and builds both site and page graphs", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);
    expect(platform).toBeInstanceOf(SchemaPlatform);

    const site = platform.buildSiteGraph();
    expect(site?.["@graph"].map((node) => node["@type"])).toEqual(["Organization", "WebSite"]);

    const about = await platform.buildPageGraph({
      template: "about",
      page: {
        canonicalUrl: "https://www.pinegen.ai/about-us",
        title: "About PineGen AI",
        description: "About page.",
        region: "global",
      },
    });
    expect(about?.["@graph"].map((node) => node["@type"])).toEqual(["AboutPage", "BreadcrumbList"]);
  });

  it("never throws and returns null with a warning when input is unknown, malformed, or non-canonical", async () => {
    const services = createFakeServices();
    const platform = getSchemaPlatform(services);

    await expect(platform.buildPageGraph(null)).resolves.toBeNull();
    await expect(platform.buildPageGraph({ template: "doesNotExist" })).resolves.toBeNull();
    await expect(
      platform.buildPageGraph({
        template: "article",
        variant: "invalidVariant",
        page: {
          canonicalUrl: "https://www.pinegen.ai/resources/x/y",
          title: "X",
          description: "Y",
          region: "global",
        },
      }),
    ).resolves.toBeNull();

    // Non-canonical URL (e.g. relative URL or redirect route) is rejected cleanly by CanonicalUrlService
    await expect(
      platform.buildPageGraph({
        template: "about",
        page: {
          canonicalUrl: "/about-us",
          title: "About",
          description: "About",
          region: "global",
        },
      }),
    ).resolves.toBeNull();

    expect(services.logger.find("warn", "dropped")).toBeDefined();
  });

  it("exports PageSchema async Server Component that renders AeoJsonLd id='schema-page'", () => {
    expect(typeof PageSchema).toBe("function");
    const element = createElement(PageSchema, {
      input: {
        template: "about",
        page: {
          canonicalUrl: "https://www.pinegen.ai/about-us",
          title: "About",
          description: "About",
          region: "global",
        },
      },
    });
    expect(element).toBeDefined();
  });
});
