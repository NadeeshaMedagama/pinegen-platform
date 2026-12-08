/**
 * @jest-environment node
 */

// next.config.js turns off Next's private-IP check for /_next/image under `next dev`
// only. On DNS64/NAT64 networks the CMS host can resolve to 64:ff9b::/96, which
// Next 16 treats as private, so every CMS image failed locally. Builds must keep
// the check on: remotePatterns allow every host, so it is the SSRF guard.

type LoadedNextConfig = {
  images: { dangerouslyAllowLocalIP?: boolean; remotePatterns?: unknown[] };
};

const env = process.env as Record<string, string | undefined>;
const originalNodeEnv = env.NODE_ENV;

function loadNextConfig(nodeEnv: string): LoadedNextConfig {
  env.NODE_ENV = nodeEnv;
  let config: LoadedNextConfig | undefined;
  jest.isolateModules(() => {
    config = require("../../next.config.js");
  });
  if (!config) throw new Error("next.config.js did not load");
  return config;
}

describe("next.config.js images.dangerouslyAllowLocalIP", () => {
  afterEach(() => {
    env.NODE_ENV = originalNodeEnv;
  });

  // Next.js treats a missing value as false, so "not true" means the check stays on.
  it("keeps the private-IP check on for production builds", () => {
    expect(
      loadNextConfig("production").images.dangerouslyAllowLocalIP,
    ).not.toBe(true);
  });

  it("keeps the private-IP check on outside next dev", () => {
    expect(loadNextConfig("test").images.dangerouslyAllowLocalIP).not.toBe(
      true,
    );
  });

  it("allows NAT64-resolved CMS images only under next dev", () => {
    expect(loadNextConfig("development").images.dangerouslyAllowLocalIP).toBe(
      true,
    );
  });
});
