import { NextRequest } from "next/server";
import { isSameOriginGeoPreferenceRequest } from "@/lib/geo/geo-preference-guard";

describe("isSameOriginGeoPreferenceRequest", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    (process.env as any).NODE_ENV = originalEnv;
  });

  it("allows matching Origin header", () => {
    const request = new NextRequest("http://localhost:3000/api/geo/preference", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(isSameOriginGeoPreferenceRequest(request)).toBe(true);
  });

  it("rejects cross-origin POST", () => {
    (process.env as any).NODE_ENV = "production";
    const request = new NextRequest("http://localhost:3000/api/geo/preference", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example",
      },
    });
    expect(isSameOriginGeoPreferenceRequest(request)).toBe(false);
  });

  it("falls back to Referer when Origin is absent", () => {
    const request = new NextRequest("http://localhost:3000/api/geo/preference", {
      method: "POST",
      headers: {
        host: "pinegen.ai",
        referer: "https://pinegen.ai/pricing",
      },
    });
    expect(isSameOriginGeoPreferenceRequest(request)).toBe(true);
  });
});
