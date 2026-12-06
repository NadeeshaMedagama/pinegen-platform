/**
 * Integration-style tests for exported tryGeoRegionRedirect from proxy.ts.
 */
import { NextRequest } from "next/server";
import { tryGeoRegionRedirect } from "@/proxy";

describe("tryGeoRegionRedirect", () => {
  const originalGeo = process.env.GEO_REDIRECT_ENABLED;

  afterEach(() => {
    process.env.GEO_REDIRECT_ENABLED = originalGeo;
  });

  it("returns cookieSync on regional URL pass-through", () => {
    process.env.GEO_REDIRECT_ENABLED = "true";
    const request = new NextRequest(
      "http://localhost:3000/uk/pricing?cf_country=US",
      { headers: { "cf-ray": "test-ray" } },
    );

    const result = tryGeoRegionRedirect(request);
    expect(result.response).toBeNull();
    expect(result.cookieSync).toEqual({
      action: "set_cookie",
      region: "uk",
    });
  });

  it("redirects GB global / with dev country override", () => {
    process.env.GEO_REDIRECT_ENABLED = "true";
    const request = new NextRequest("http://localhost:3000/?cf_country=GB");

    const result = tryGeoRegionRedirect(request);
    expect(result.response?.status).toBe(302);
    expect(result.response?.headers.get("location")).toMatch(/\/uk$/);
    expect(result.cookieSync).toBeNull();
  });

  it("redirects unavailable regional pages to the matching regional landing page", () => {
    process.env.GEO_REDIRECT_ENABLED = "true";
    const request = new NextRequest(
      "http://localhost:3000/uk/manual?utm=nav",
    );

    const result = tryGeoRegionRedirect(request);

    expect(result.response?.status).toBe(302);
    expect(result.response?.headers.get("location")).toBe(
      "http://localhost:3000/uk?utm=nav",
    );
    expect(result.response?.headers.get("set-cookie")).toContain(
      "pinegen_region=uk",
    );
    expect(result.cookieSync).toBeNull();
  });

  it("redirects unavailable GCC prefixed pages to the Arabic landing page", () => {
    process.env.GEO_REDIRECT_ENABLED = "true";
    const request = new NextRequest("http://localhost:3000/ar/pricing");

    const result = tryGeoRegionRedirect(request);

    expect(result.response?.status).toBe(302);
    expect(result.response?.headers.get("location")).toBe(
      "http://localhost:3000/ar",
    );
    expect(result.response?.headers.get("set-cookie")).toContain(
      "pinegen_region=ar",
    );
  });
});
