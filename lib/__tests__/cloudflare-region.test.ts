import {
  isExplicitGlobalOptOut,
  readCfCountry,
  regionalEquivalentPath,
  regionalUnavailablePathFallback,
  resolveGeoRouting,
  sanitizeGeoRedirectSearch,
  shouldSkipGeoRouting,
} from "../geo/cloudflare-region";

const base = {
  pathname: "/",
  search: "",
  cookieHeader: "",
  cfCountry: "GB",
  geoEnabled: true,
};

describe("resolveGeoRouting", () => {
  it("redirects first-time GB visitors to /uk", () => {
    const result = resolveGeoRouting({ ...base, cfCountry: "GB" });
    expect(result).toEqual({
      action: "redirect",
      url: "/uk",
      setCookie: "uk",
    });
  });

  it("uses Cloudflare country when region cookie is passive (no manual flag)", () => {
    const result = resolveGeoRouting({
      ...base,
      cookieHeader: "pinegen_region=us",
      cfCountry: "GB",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/uk",
      setCookie: "uk",
    });
  });

  it("honours sticky manual region cookie over Cloudflare country", () => {
    const result = resolveGeoRouting({
      ...base,
      cookieHeader: "pinegen_region=uk; pinegen_region_manual=1",
      cfCountry: "US",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/uk",
      setCookie: "uk",
    });
  });

  it("preserves sticky manual region on deep-link to another regional URL", () => {
    const result = resolveGeoRouting({
      pathname: "/us/pricing",
      search: "",
      cookieHeader: "pinegen_region=uk; pinegen_region_manual=1",
      cfCountry: "US",
      geoEnabled: true,
    });
    expect(result).toEqual({ action: "set_cookie", region: "uk" });
  });

  it("sets manual cookie on ?region= override", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/",
      search: "?region=au",
      cfCountry: "GB",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/au",
      setCookie: "au",
      setManualCookie: true,
      clearOptOutCookie: true,
    });
  });

  it("passes when geo opt-out cookie is set", () => {
    const result = resolveGeoRouting({
      ...base,
      cookieHeader: "pinegen_geo_optout=1",
      cfCountry: "US",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("passes when pinegen_region=global cookie is set (country switcher)", () => {
    const result = resolveGeoRouting({
      ...base,
      cookieHeader: "pinegen_region=global",
      cfCountry: "US",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("does not false-positive opt-out on similarly named cookies", () => {
    expect(isExplicitGlobalOptOut("", "other_pinegen_geo_optout=1")).toBe(
      false,
    );
  });

  it("strips cf_country from redirect URLs", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/pricing",
      search: "?cf_country=GB&utm=1",
      cfCountry: "SG",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/sg/pricing?utm=1",
      setCookie: "sg",
    });
  });

  it("does not redirect unmapped global paths to regional home", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/about-us",
      cfCountry: "GB",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("syncs cookie when already on a regional URL", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/au/pricing",
      cfCountry: "US",
    });
    expect(result).toEqual({ action: "set_cookie", region: "au" });
  });

  it("set_cookie result can carry manual/opt-out flags for proxy sync", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/",
      search: "?region=global",
      cfCountry: "GB",
    });
    expect(result).toEqual({ action: "pass" });

    const manualSync = resolveGeoRouting({
      pathname: "/uk",
      search: "?region=uk",
      cookieHeader: "",
      cfCountry: "US",
      geoEnabled: true,
    });
    expect(manualSync).toEqual({ action: "set_cookie", region: "uk" });
  });

  it("redirects global /pricing using Cloudflare-detected region", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/pricing",
      cookieHeader: "",
      cfCountry: "SG",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/sg/pricing",
      setCookie: "sg",
    });
  });

  it("keeps global /trial unchanged for all regions", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/trial",
      cfCountry: "US",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("keeps global /support unchanged for all regions", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/support",
      cfCountry: "GB",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("passes global /support for GCC visitors", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/support",
      cfCountry: "AE",
    });
    expect(result).toEqual({ action: "pass" });
  });

  it("sanitizeGeoRedirectSearch removes cf_country and region params", () => {
    expect(sanitizeGeoRedirectSearch("?cf_country=US&region=uk&utm=1")).toBe(
      "?utm=1",
    );
    expect(sanitizeGeoRedirectSearch("")).toBe("");
  });

  it("honours manual ?region=uk override on global paths", () => {
    const result = resolveGeoRouting({
      ...base,
      pathname: "/frequently-asked-questions",
      search: "?region=uk",
      cfCountry: "US",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/uk/frequently-asked-questions",
      setCookie: "uk",
      setManualCookie: true,
      clearOptOutCookie: true,
    });
  });

  it("routes GCC shared pages directly to the Arabic landing slug", () => {
    expect(regionalEquivalentPath("ar", "/pricing")).toBe(
      "/ar",
    );
    expect(regionalEquivalentPath("ar", "/frequently-asked-questions")).toBe("/ar");
    const result = resolveGeoRouting({
      ...base,
      pathname: "/pricing",
      cfCountry: "AE",
    });
    expect(result).toEqual({
      action: "redirect",
      url: "/ar",
      setCookie: "ar",
    });
  });
});

describe("readCfCountry", () => {
  it("returns null without cf-ray (prevents origin header spoofing)", () => {
    expect(
      readCfCountry({
        get: (name) => (name.toLowerCase() === "cf-ipcountry" ? "US" : null),
      }),
    ).toBeNull();
  });

  it("reads country when cf-ray is present", () => {
    expect(
      readCfCountry({
        get: (name) => {
          const n = name.toLowerCase();
          if (n === "cf-ray") return "abc123";
          if (n === "cf-ipcountry") return "gb";
          return null;
        },
      }),
    ).toBe("GB");
  });

  it("honours dev override without cf-ray", () => {
    expect(readCfCountry({ get: () => null }, "AU")).toBe("AU");
  });

  it("maps Ireland and New Zealand to uk and au", () => {
    expect(resolveGeoRouting({ ...base, cfCountry: "IE" })).toEqual({
      action: "redirect",
      url: "/uk",
      setCookie: "uk",
    });
    expect(resolveGeoRouting({ ...base, cfCountry: "NZ" })).toEqual({
      action: "redirect",
      url: "/au",
      setCookie: "au",
    });
  });

  it("filters Tor (T1) and unknown (XX)", () => {
    expect(
      readCfCountry({
        get: (name) => {
          const n = name.toLowerCase();
          if (n === "cf-ray") return "x";
          if (n === "cf-ipcountry") return "T1";
          return null;
        },
      }),
    ).toBeNull();
  });
});

describe("shouldSkipGeoRouting", () => {
  it("skips app, api, trial, and global resources hub", () => {
    expect(shouldSkipGeoRouting("/app")).toBe(true);
    expect(shouldSkipGeoRouting("/api/faq")).toBe(true);
    expect(shouldSkipGeoRouting("/trial")).toBe(true);
    expect(shouldSkipGeoRouting("/resources")).toBe(true);
    expect(shouldSkipGeoRouting("/resources/pinegen-ai-blogs/foo")).toBe(true);
  });

  it("does not skip marketing paths", () => {
    expect(shouldSkipGeoRouting("/pricing")).toBe(false);
    expect(shouldSkipGeoRouting("/uk/pricing")).toBe(false);
  });
});

describe("regionalUnavailablePathFallback", () => {
  it("redirects unavailable regional pages to the selected region landing page", () => {
    expect(regionalUnavailablePathFallback("/uk/manual")).toEqual({
      region: "uk",
      target: "/uk",
    });
    expect(regionalUnavailablePathFallback("/au/resources")).toEqual({
      region: "au",
      target: "/au",
    });
    expect(regionalUnavailablePathFallback("/sg/unknown-page")).toEqual({
      region: "sg",
      target: "/sg",
    });
  });

  it("redirects legacy GCC prefixed subpaths to the Arabic landing page", () => {
    expect(regionalUnavailablePathFallback("/ar/pricing")).toEqual({
      region: "ar",
      target: "/ar",
    });
  });

  it("passes through live regional pages", () => {
    expect(regionalUnavailablePathFallback("/uk/pricing")).toBeNull();
    expect(regionalUnavailablePathFallback("/us/user-manual")).toBeNull();
    expect(
      regionalUnavailablePathFallback("/us/user-manual/getting-started"),
    ).toBeNull();
    expect(regionalUnavailablePathFallback("/ar")).toBeNull();
  });
});
