/** @jest-environment node */
/**
 * Unit tests for ImageService and shared `toAbsoluteStrapiMediaUrl()` (spec: A6.5 · D7 · S8 · E4).
 */
import { createInMemoryLogger } from "@/lib/schema/core/logger";
import { SchemaIds } from "@/lib/schema/ids";
import {
  ImageService,
  toAbsoluteStrapiMediaUrl,
} from "@/lib/schema/services/ImageService";

describe("toAbsoluteStrapiMediaUrl (S8)", () => {
  const strapiBase = "https://cms.pinegen.ai/";

  it("handles Strapi v4, v5, array, nested attributes, and plain string shapes", () => {
    expect(
      toAbsoluteStrapiMediaUrl(
        { data: [{ attributes: { url: "/uploads/v4_arr.png" } }] },
        strapiBase,
      ),
    ).toBe("https://cms.pinegen.ai/uploads/v4_arr.png");

    expect(
      toAbsoluteStrapiMediaUrl(
        { data: { attributes: { url: "/uploads/v4_single.webp" } } },
        strapiBase,
      ),
    ).toBe("https://cms.pinegen.ai/uploads/v4_single.webp");

    expect(
      toAbsoluteStrapiMediaUrl(
        { attributes: { url: "uploads/no_leading_slash.png" } },
        strapiBase,
      ),
    ).toBe("https://cms.pinegen.ai/uploads/no_leading_slash.png");

    expect(
      toAbsoluteStrapiMediaUrl({ url: "/uploads/v5_flat.png" }, strapiBase),
    ).toBe("https://cms.pinegen.ai/uploads/v5_flat.png");

    expect(
      toAbsoluteStrapiMediaUrl([{ url: "/uploads/v5_arr.png" }], strapiBase),
    ).toBe("https://cms.pinegen.ai/uploads/v5_arr.png");

    expect(
      toAbsoluteStrapiMediaUrl("https://cdn.example.com/custom/img.png", ""),
    ).toBe("https://cdn.example.com/custom/img.png");
  });

  it("returns null instead of relative paths or /placeholder-image.jpg", () => {
    expect(toAbsoluteStrapiMediaUrl("/placeholder-image.jpg", strapiBase)).toBeNull();
    expect(toAbsoluteStrapiMediaUrl("/uploads/relative.png", "")).toBeNull();
    expect(toAbsoluteStrapiMediaUrl("/uploads/relative.png", "/relative-base")).toBeNull();
    expect(toAbsoluteStrapiMediaUrl({ data: null }, strapiBase)).toBeNull();
    expect(toAbsoluteStrapiMediaUrl(undefined, strapiBase)).toBeNull();
  });
});

describe("ImageService", () => {
  it("provides site-wide ogImage, logo, and screenshot objects", () => {
    const logger = createInMemoryLogger();
    const service = new ImageService({
      ids: new SchemaIds("https://www.pinegen.ai"),
      logger,
      strapiBaseUrl: "https://cms.pinegen.ai",
    });

    expect(service.ogImage()).toEqual({
      url: "https://www.pinegen.ai/og.png?v=20250330",
      width: 1200,
      height: 630,
    });
    expect(service.ogImage("/custom-og.png")).toEqual({
      url: "https://www.pinegen.ai/custom-og.png",
    });
    expect(service.ogImage({ url: "https://cms.pinegen.ai/uploads/cover.png", width: 800, height: 400 })).toEqual({
      url: "https://cms.pinegen.ai/uploads/cover.png",
      width: 800,
      height: 400,
    });

    expect(service.logo()).toEqual({
      url: "https://www.pinegen.ai/logo-icon.png",
      width: 1014,
      height: 1014,
    });
    expect(service.screenshot()).toEqual({
      url: "https://www.pinegen.ai/images/key-features/InstantCodeGeneration.webp",
    });
  });

  it("extracts post cover images in desktopView → phoneView → image1 priority and logs invalid relative paths", () => {
    const logger = createInMemoryLogger();
    const service = new ImageService({
      ids: new SchemaIds("https://www.pinegen.ai"),
      logger,
      strapiBaseUrl: "https://cms.pinegen.ai",
    });

    expect(
      service.extractPostCoverUrl({
        desktopView: { data: { attributes: { url: "/uploads/desktop.webp" } } },
        phoneView: { data: { attributes: { url: "/uploads/phone.webp" } } },
        image1: { data: { attributes: { url: "/uploads/image1.webp" } } },
      }),
    ).toBe("https://cms.pinegen.ai/uploads/desktop.webp");

    expect(
      service.extractPostCoverUrl({
        phoneView: { data: { attributes: { url: "/uploads/phone.webp" } } },
        image1: { data: { attributes: { url: "/uploads/image1.webp" } } },
      }),
    ).toBe("https://cms.pinegen.ai/uploads/phone.webp");

    expect(
      service.extractPostCoverUrl({
        image1: { url: "/uploads/image1.webp" },
      }),
    ).toBe("https://cms.pinegen.ai/uploads/image1.webp");

    const noBaseLogger = createInMemoryLogger();
    const noBaseService = new ImageService({
      ids: new SchemaIds("https://www.pinegen.ai"),
      logger: noBaseLogger,
      strapiBaseUrl: "",
    });
    expect(
      noBaseService.extractPostCoverUrl(
        { desktopView: { url: "/uploads/only-relative.png" } },
        { template: "article", canonicalUrl: "https://www.pinegen.ai/resources/pinegen-ai-blogs/test" },
      ),
    ).toBeNull();
    expect(noBaseLogger.find("warn", "relative or invalid Strapi media URL")).toBeDefined();
  });
});
