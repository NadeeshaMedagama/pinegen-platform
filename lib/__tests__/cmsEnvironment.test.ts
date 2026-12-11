/// <reference types="jest" />

import {
  CMS_ACTIVE_ENV_KEYS,
  CMS_LEGACY_ENV_KEYS,
  CMS_PRODUCTION_CONTENT_ENV,
  cmsContentStorageEnvKey,
  cmsEditorSurfaceLabel,
  cmsEnvironmentKeyFromHeadersLike,
  cmsEnvironmentKeyFromHostLike,
  cmsEnvironmentKeyFromRequest,
  cmsEnvironmentLabel,
  cmsPreviewEnvironmentKey,
  hostLikeFromRequest,
  isHostedProductionCmsHost,
  isHostedProductionCmsRequest,
  isLocalDevelopmentHost,
  isProductionMarketingHost,
  sanitizeCmsEnvironmentKey,
} from "../cms/environment";
import { cmsProductionOriginFromEnv } from "../cms/production-host";

const TEST_CMS_HOST = "content.qa.pinegen.ai";
const TEST_CMS_ORIGIN = "https://content.qa.pinegen.ai";

function mockRequest(
  url: string,
  headers: Record<string, string> = {},
): Request {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return {
    url,
    headers: {
      get: (name: string) => lower[name.toLowerCase()] ?? null,
    },
  } as Request;
}

describe("cms environment", () => {
  const previousWriteHosts = process.env.CMS_PRODUCTION_WRITE_HOSTS;

  beforeEach(() => {
    process.env.CMS_PRODUCTION_WRITE_HOSTS = TEST_CMS_ORIGIN;
  });

  afterEach(() => {
    if (previousWriteHosts === undefined) {
      delete process.env.CMS_PRODUCTION_WRITE_HOSTS;
    } else {
      process.env.CMS_PRODUCTION_WRITE_HOSTS = previousWriteHosts;
    }
  });

  describe("content storage namespace", () => {
    it("always resolves to production regardless of host", () => {
      expect(cmsContentStorageEnvKey()).toBe(CMS_PRODUCTION_CONTENT_ENV);
      expect(cmsEnvironmentKeyFromHostLike("localhost:3000")).toBe("prod");
      expect(cmsEnvironmentKeyFromHostLike("qa.pinegen.ai")).toBe("prod");
      expect(cmsEnvironmentKeyFromHostLike("pinegen.ai")).toBe("prod");
      expect(cmsEnvironmentKeyFromHostLike("cms.pinegen.ai")).toBe("prod");
    });

    it("ignores request host and proxy headers", () => {
      const req = mockRequest(
        "http://localhost:3000/api/cms-editor-space/content",
        {
          "x-forwarded-host": "www.pinegen.ai",
          host: "localhost:3000",
        },
      );
      expect(cmsEnvironmentKeyFromRequest(req)).toBe("prod");
      expect(cmsEnvironmentKeyFromHeadersLike(req.headers)).toBe("prod");
    });
  });

  describe("hostLikeFromRequest", () => {
    it("prefers x-forwarded-host over host", () => {
      const req = mockRequest("http://localhost:3000/api/foo", {
        "x-forwarded-host": "www.pinegen.ai",
        host: "localhost:3000",
      });
      expect(hostLikeFromRequest(req)).toBe("www.pinegen.ai");
    });

    it("uses the first host when forwarded header is comma-separated", () => {
      const req = mockRequest("http://localhost:3000/api/foo", {
        "x-forwarded-host": "content.qa.pinegen.ai, internal",
        host: "localhost:3000",
      });
      expect(hostLikeFromRequest(req)).toBe("content.qa.pinegen.ai");
    });

    it("falls back to url host when headers are missing", () => {
      const req = mockRequest("https://content.qa.pinegen.ai/api/foo");
      expect(hostLikeFromRequest(req)).toBe("content.qa.pinegen.ai");
    });
  });

  describe("cmsEditorSurfaceLabel", () => {
    it("labels hosted production CMS as Production", () => {
      expect(cmsEditorSurfaceLabel(TEST_CMS_HOST)).toBe("Production");
    });

    it("labels localhost as read-only local development", () => {
      expect(cmsEditorSurfaceLabel("localhost:3001")).toBe(
        "Local Development (read-only)",
      );
    });

    it("labels other hosts as read-only", () => {
      expect(cmsEditorSurfaceLabel("qa.pinegen.ai")).toBe("Read-only");
    });
  });

  describe("write access", () => {
    it("allows writes only from hosted production CMS host", () => {
      expect(isHostedProductionCmsHost(TEST_CMS_HOST)).toBe(true);
      expect(isHostedProductionCmsHost("localhost:3001")).toBe(false);
      expect(isLocalDevelopmentHost("localhost:3000")).toBe(true);
    });

    it("falls back to the hosted CMS editor when CMS_PRODUCTION_WRITE_HOSTS is unset", () => {
      delete process.env.CMS_PRODUCTION_WRITE_HOSTS;
      expect(isHostedProductionCmsHost("content.qa.pinegen.ai")).toBe(true);
      expect(isHostedProductionCmsHost("localhost:3001")).toBe(false);
    });

    it("blocks localhost CMS API writes", () => {
      const req = mockRequest(
        "http://localhost:3001/api/cms-editor-space/content",
        { host: "localhost:3001" },
      );
      expect(isHostedProductionCmsRequest(req)).toBe(false);
    });

    it("allows production CMS host writes", () => {
      const req = mockRequest(
        `${TEST_CMS_ORIGIN}/api/cms-editor-space/content`,
        { host: TEST_CMS_HOST },
      );
      expect(isHostedProductionCmsRequest(req)).toBe(true);
    });
  });

  describe("cmsProductionOriginFromEnv", () => {
    it("normalizes https origins from env", () => {
      expect(cmsProductionOriginFromEnv()).toBe(TEST_CMS_ORIGIN);
    });

    it("adds https when env uses a bare hostname", () => {
      process.env.CMS_PRODUCTION_WRITE_HOSTS = TEST_CMS_HOST;
      expect(cmsProductionOriginFromEnv()).toBe(TEST_CMS_ORIGIN);
    });
  });

  describe("cmsPreviewEnvironmentKey", () => {
    it("suffixes preview namespace from production key", () => {
      expect(cmsPreviewEnvironmentKey("prod")).toBe("prod__preview");
      expect(cmsPreviewEnvironmentKey()).toBe("prod__preview");
    });
  });

  describe("sanitizeCmsEnvironmentKey", () => {
    it("normalizes preview keys for Supabase row filters", () => {
      expect(sanitizeCmsEnvironmentKey("prod__preview")).toBe("prod-preview");
    });

    it("falls back to production for empty input", () => {
      expect(sanitizeCmsEnvironmentKey("")).toBe("prod");
      expect(sanitizeCmsEnvironmentKey("   ")).toBe("prod");
    });
  });

  describe("cmsEnvironmentLabel", () => {
    it("maps known keys to human labels", () => {
      expect(cmsEnvironmentLabel("prod")).toBe("Production");
      expect(cmsEnvironmentLabel("prod-preview")).toBe("Production Preview");
    });
  });

  describe("isProductionMarketingHost", () => {
    it("recognizes apex and www marketing hosts", () => {
      expect(isProductionMarketingHost("pinegen.ai")).toBe(true);
      expect(isProductionMarketingHost("www.pinegen.ai")).toBe(true);
      expect(isProductionMarketingHost("qa.pinegen.ai")).toBe(false);
    });
  });

  describe("migration constants", () => {
    it("lists legacy env keys removed during migration", () => {
      expect(CMS_LEGACY_ENV_KEYS).toEqual(
        expect.arrayContaining(["local", "qa", "local-preview", "qa-preview"]),
      );
    });

    it("lists active storage namespaces after migration", () => {
      expect(CMS_ACTIVE_ENV_KEYS).toEqual(["prod", "prod-preview"]);
    });
  });
});
