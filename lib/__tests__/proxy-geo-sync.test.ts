import { applyGeoCookieSyncToResponse } from "@/lib/geo/apply-geo-cookie-sync";
import { REGION_MANUAL_COOKIE, REGION_COOKIE_NAME } from "@/lib/geo/geo-constants";

function mockResponse() {
  const headers: string[] = [];
  return {
    headers: {
      append(name: string, value: string) {
        if (name.toLowerCase() === "set-cookie") headers.push(value);
      },
    },
    getSetCookies() {
      return headers;
    },
  };
}

describe("applyGeoCookieSyncToResponse", () => {
  it("appends region and HttpOnly manual cookies on set_cookie sync", () => {
    const res = mockResponse();
    applyGeoCookieSyncToResponse(res, {
      action: "set_cookie",
      region: "uk",
      setManualCookie: true,
      clearOptOutCookie: true,
    });

    const cookies = res.getSetCookies();
    expect(cookies.some((c) => c.startsWith(`${REGION_COOKIE_NAME}=uk`))).toBe(
      true,
    );
    expect(
      cookies.some(
        (c) => c.startsWith(`${REGION_MANUAL_COOKIE}=1`) && c.includes("HttpOnly"),
      ),
    ).toBe(true);
    expect(cookies.some((c) => c.includes("pinegen_geo_optout=;"))).toBe(true);
  });

  it("syncs passive regional URL cookie without manual flag", () => {
    const res = mockResponse();
    applyGeoCookieSyncToResponse(res, {
      action: "set_cookie",
      region: "au",
    });

    const cookies = res.getSetCookies();
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(/^pinegen_region=au/);
  });
});
