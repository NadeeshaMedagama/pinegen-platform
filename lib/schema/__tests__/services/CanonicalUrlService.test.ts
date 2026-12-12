/** @jest-environment node */
/**
 * Unit tests for CanonicalUrlService (spec: A6.5 · R1 · S2).
 */
import { createInMemoryLogger } from "@/lib/schema/core/logger";
import { CanonicalUrlService } from "@/lib/schema/services/CanonicalUrlService";

describe("CanonicalUrlService (R1 · S2)", () => {
  it("builds canonical URLs matching SEO metadata helpers across global, regional, and /ar routes", () => {
    const service = new CanonicalUrlService({
      siteOrigin: "https://www.pinegen.ai/",
    });

    expect(service.build("global", "/")).toBe("https://www.pinegen.ai/");
    expect(service.build("uk", "/")).toBe("https://www.pinegen.ai/uk");
    expect(service.build("ar", "/")).toBe("https://www.pinegen.ai/ar");
    expect(service.build("uk", "/pricing")).toBe("https://www.pinegen.ai/uk/pricing");
    expect(service.build("global", "/help-center/frequently-asked-questions")).toBe(
      "https://www.pinegen.ai/help-center/frequently-asked-questions",
    );
    expect(service.build("uk", "/frequently-asked-questions")).toBe(
      "https://www.pinegen.ai/uk/frequently-asked-questions",
    );
  });

  it("validates clean URLs on MAIN_DOMAIN and logs warnings before returning null on invalid URLs", () => {
    const logger = createInMemoryLogger();
    const service = new CanonicalUrlService({
      siteOrigin: "https://www.pinegen.ai",
      logger,
    });

    expect(service.validate("https://www.pinegen.ai/")).toBe("https://www.pinegen.ai/");
    expect(service.validate("https://www.pinegen.ai/uk/pricing")).toBe(
      "https://www.pinegen.ai/uk/pricing",
    );
    expect(service.validate("https://www.pinegen.ai/pricing/")).toBe(
      "https://www.pinegen.ai/pricing",
    );

    expect(service.validate("/uk/pricing", { template: "pricing" })).toBeNull();
    expect(service.validate("https://evil.example.com/pricing", { template: "pricing" })).toBeNull();
    expect(service.validate("https://www.pinegen.ai/pricing?region=uk", { template: "pricing" })).toBeNull();
    expect(service.validate("https://www.pinegen.ai/pricing#faq", { template: "pricing" })).toBeNull();
    expect(service.validate("ftp://www.pinegen.ai/pricing", { template: "pricing" })).toBeNull();

    expect(logger.entries.filter((e) => e.level === "warn")).toHaveLength(5);
  });
});
