import { getSitemapEntries } from "@/app/lib/sitemap/getSitemapEntries";
import { isPublicSitemapPath } from "@/app/lib/sitemap/sitemapIndexability";
import { getRouteLastModified } from "@/app/lib/sitemap/routeLastmod";
import { buildLanguageAlternates } from "@/lib/seo";
import redirectsConfig from "@/config/redirects.json";

describe("Sitemap & SEO URL Integrity", () => {
  it("does not append trailing slashes to x-default on sub-pages but keeps it on home", () => {
    const origin = "https://www.pinegen.ai";

    const homeAlternates = buildLanguageAlternates("/", { origin });
    expect(homeAlternates["x-default"]).toBe("https://www.pinegen.ai/");

    const pricingAlternates = buildLanguageAlternates("/pricing", { origin });
    expect(pricingAlternates["x-default"]).toBe("https://www.pinegen.ai/pricing");

    const featuresAlternates = buildLanguageAlternates("/features", { origin });
    expect(featuresAlternates["x-default"]).toBe("https://www.pinegen.ai/features");

    const contactAlternates = buildLanguageAlternates("/contact-us", { origin });
    expect(contactAlternates["x-default"]).toBe(
      "https://www.pinegen.ai/help-center/contact-us",
    );

    const faqAlternates = buildLanguageAlternates(
      "/frequently-asked-questions",
      { origin },
    );
    expect(faqAlternates["x-default"]).toBe(
      "https://www.pinegen.ai/help-center/frequently-asked-questions",
    );
  });

  it("excludes dashboard, onboarding, and duplicate earn-credits URLs from the sitemap", () => {
    expect(isPublicSitemapPath("/earn-credit/dashboard")).toBe(false);
    expect(isPublicSitemapPath("/partner-program/dashboard")).toBe(false);
    expect(isPublicSitemapPath("/affiliates/dashboard")).toBe(false);
    expect(isPublicSitemapPath("/referrals/dashboard")).toBe(false);
    expect(isPublicSitemapPath("/onboarding")).toBe(false);
    expect(isPublicSitemapPath("/onboarding/preview")).toBe(false);
    expect(isPublicSitemapPath("/earn-credits")).toBe(false);

    expect(isPublicSitemapPath("/earn-credit")).toBe(true);
  });

  it("configures a 301 permanent redirect from /earn-credits to /earn-credit", () => {
    const redirects = redirectsConfig.otherRedirects as {
      source: string;
      destination: string;
      statusCode?: number;
    }[];
    const match = redirects.find((r) => r.source === "/earn-credits");
    expect(match).toBeDefined();
    expect(match?.destination).toBe("/earn-credit");
    expect(match?.statusCode).toBe(301);
  });

  it("provides reliable lastModified dates reflecting content edits instead of build time now", async () => {
    const entries = await getSitemapEntries();

    // Verify no excluded pages leaked in
    for (const entry of entries) {
      expect(entry.url).not.toMatch(/\/dashboard(\/|$)/);
      expect(entry.url).not.toMatch(/\/onboarding(\/|$)/);
      expect(entry.url).not.toMatch(/\/earn-credits(\/|$)/);
    }

    const home = entries.find((e) => e.url === "https://www.pinegen.ai/");
    expect(home).toBeDefined();
    expect(home?.lastModified).toBeInstanceOf(Date);

    // Verify home lastModified is not "now" (not within the last 60 seconds)
    const nowTime = Date.now();
    const homeTime = (home?.lastModified as Date).getTime();
    expect(nowTime - homeTime).toBeGreaterThan(60_000);

    // Verify distinct content edit dates exist across pages
    const distinctDates = new Set(
      entries
        .map((e) =>
          e.lastModified
            ? new Date(e.lastModified).toISOString().slice(0, 10)
            : null,
        )
        .filter(Boolean),
    );
    expect(distinctDates.size).toBeGreaterThan(5);

    // Verify getRouteLastModified returns a valid historical date
    const homeLastmod = getRouteLastModified("/");
    expect(homeLastmod).toBeInstanceOf(Date);
    expect(nowTime - (homeLastmod as Date).getTime()).toBeGreaterThan(60_000);
  });
});
