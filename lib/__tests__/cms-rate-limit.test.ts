import {
  checkCmsRateLimit,
  clearCmsRateLimit,
  isCmsRateLimitEnabled,
} from "@/lib/cms/cms-rate-limit";

describe("cms-rate-limit", () => {
  const originalEnv = process.env.CMS_RATE_LIMIT_DISABLED;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.CMS_RATE_LIMIT_DISABLED;
    } else {
      process.env.CMS_RATE_LIMIT_DISABLED = originalEnv;
    }
  });

  it("can be disabled via CMS_RATE_LIMIT_DISABLED=1", () => {
    process.env.CMS_RATE_LIMIT_DISABLED = "1";
    expect(isCmsRateLimitEnabled()).toBe(false);
    for (let i = 0; i < 50; i++) {
      expect(checkCmsRateLimit("login", "ip-disabled").allowed).toBe(true);
    }
  });

  it("allows normal login volume", () => {
    process.env.CMS_RATE_LIMIT_DISABLED = "0";
    for (let i = 0; i < 10; i++) {
      expect(checkCmsRateLimit("login", "ip-normal").allowed).toBe(true);
    }
    clearCmsRateLimit("login", "ip-normal");
  });

  it("blocks excessive login attempts", () => {
    process.env.CMS_RATE_LIMIT_DISABLED = "0";
    let blocked = false;
    for (let i = 0; i < 25; i++) {
      const result = checkCmsRateLimit("login", "ip-brute");
      // `=== false` narrows the union; `!result.allowed` does not with strict off.
      if (result.allowed === false) {
        blocked = true;
        expect(result.retryAfterSec).toBeGreaterThan(0);
        break;
      }
    }
    expect(blocked).toBe(true);
  });

  it("allows high preview volume for authenticated editor", () => {
    process.env.CMS_RATE_LIMIT_DISABLED = "0";
    for (let i = 0; i < 100; i++) {
      expect(
        checkCmsRateLimit("preview", "ip-preview", "editor@test.com").allowed,
      ).toBe(true);
    }
  });
});
