const {
  buildLocaleGlobalRedirects,
  LOCALE_REDIRECT_PREFIXES,
} = require("../redirects/locale-global-redirects.js");

function normalizePath(path: string): string {
  if (!path) return "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

function resolveExact(
  rules: { source: string; destination: string }[],
  path: string,
) {
  return rules.find((r) => normalizePath(r.source) === normalizePath(path));
}

function resolvePrefix(rules: { source: string; destination: string }[], path: string) {
  const normalized = normalizePath(path);
  for (const rule of rules) {
    const isOptionalCatchAll = rule.source.endsWith("/:path*");
    const isRequiredCatchAll = rule.source.endsWith("/:path+");
    if (!isOptionalCatchAll && !isRequiredCatchAll) continue;

    const prefix = rule.source.slice(0, -7);
    const destinationPreservesPath = rule.destination.includes(":path");
    const destPrefix = destinationPreservesPath
      ? rule.destination.slice(0, -7)
      : rule.destination;
    const hasSubpath = normalized.startsWith(`${prefix}/`);

    if (isRequiredCatchAll) {
      if (!hasSubpath) continue;
    } else if (normalized !== prefix && !hasSubpath) {
      continue;
    }

    const suffix = normalized.slice(prefix.length);
    const result = destinationPreservesPath ? `${destPrefix}${suffix}` : destPrefix;
    return result || "/";
  }
  return null;
}

describe("locale-global-redirects", () => {
  const rules = buildLocaleGlobalRedirects();

  it("covers all active and legacy locale prefixes", () => {
    for (const locale of LOCALE_REDIRECT_PREFIXES) {
      expect(resolveExact(rules, `/${locale}/signup`)).toMatchObject({
        destination: "/signup",
      });
    }
  });

  it("redirects locale signup paths to global /signup", () => {
    expect(resolveExact(rules, "/ar/signup")?.destination).toBe(
      "/signup",
    );
    for (const locale of ["de", "fr", "hi", "it", "zh"] as const) {
      expect(resolveExact(rules, `/${locale}/signup`)?.destination).toBe(
        "/signup",
      );
    }
  });

  it("redirects locale app subpaths to global /app", () => {
    expect(resolvePrefix(rules, "/ar/app/referrals")).toBe(
      "/ar",
    );
    expect(resolvePrefix(rules, "/de/app")).toBe("/app");
  });
});

describe("redirects.json critical 404 fixes", () => {
  const redirects = require("../../config/redirects.json");
  const other = redirects.otherRedirects.filter(
    (r: { source?: string; destination?: string }) => r.source && r.destination,
  );

  it("redirects /manual1 typo to manual getting started", () => {
    const rule = resolveExact(other, "/manual1");
    expect(rule?.destination).toBe("/help-center/user-manual");
  });

  it("redirects legacy resource slug without category segment", () => {
    const rule = resolveExact(
      other,
      "/resources/building-reliable-multi-timeframe-trading-strategies-with-the-pine-script-v6-standard",
    );
    expect(rule?.destination).toBe(
      "/resources/pine-script-strategies/how-to-use-multi-timeframe-analysis-in-pine-script",
    );
  });

  it("redirects old /pine-scripts-ai-ar while keeping explicit /ar sub-page rules redirecting to /ar", () => {
    const oldHome = resolveExact(other, "/pine-scripts-ai-ar");
    expect(oldHome?.destination).toBe("/ar");

    const arCatchAll = other.find(
      (r: { source: string }) => r.source === "/ar/:path+",
    );
    expect(arCatchAll?.destination).toBe("/ar");
    const arPricing = resolveExact(other, "/ar/pricing");
    expect(arPricing?.destination).toBe("/ar");
    expect(resolvePrefix(other, "/ar/unknown-page")).toBe(
      "/ar",
    );
  });

  it("redirects retired /it, /hi, /de, and /zh homepages to global with 301 permanent status code", () => {
    for (const locale of ["it", "hi", "zh", "de"] as const) {
      const rule = resolveExact(other, `/${locale}`);
      expect(rule).toMatchObject({
        destination: "/",
        statusCode: 301,
      });

      const trailingRule = resolveExact(other, `/${locale}/`);
      expect(trailingRule).toMatchObject({
        destination: "/",
        statusCode: 301,
      });

      expect(resolvePrefix(other, `/${locale}/pricing`)).toBe("/pricing");
    }
  });
});
