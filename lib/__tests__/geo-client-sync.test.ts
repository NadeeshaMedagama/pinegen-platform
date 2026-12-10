import type { GeoHintResponse } from "@/app/lib/geoClientSync";
import {
  GEO_DETECTED_SESSION_KEY,
  adaptToNetworkRegionChange,
} from "@/app/lib/geoClientSync";

const mockPush = jest.fn();

describe("adaptToNetworkRegionChange", () => {
  beforeEach(() => {
    mockPush.mockClear();
    sessionStorage.clear();
  });

  const baseHint = (
    overrides: Partial<GeoHintResponse> = {},
  ): GeoHintResponse => ({
    detectedRegion: "global",
    savedRegion: null,
    manual: false,
    optOut: false,
    country: null,
    ...overrides,
  });

  it("redirects global path when detected region changes (network switch)", () => {
    sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, "uk");

    adaptToNetworkRegionChange(
      "/",
      baseHint({ detectedRegion: "us", country: "US" }),
      { push: mockPush } as never,
    );

    expect(mockPush).toHaveBeenCalledWith("/us");
  });

  it("does not redirect when sticky manual is set", () => {
    sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, "uk");

    adaptToNetworkRegionChange(
      "/",
      baseHint({ detectedRegion: "us", manual: true, savedRegion: "uk" }),
      { push: mockPush } as never,
    );

    expect(mockPush).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(GEO_DETECTED_SESSION_KEY)).toBe("us");
  });

  it("moves regional auto-routed path when network region changes", () => {
    sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, "uk");

    adaptToNetworkRegionChange(
      "/uk/pricing",
      baseHint({ detectedRegion: "us", country: "US" }),
      { push: mockPush } as never,
    );

    expect(mockPush).toHaveBeenCalledWith("/us/pricing");
  });

  it("skips geo-skipped paths", () => {
    sessionStorage.setItem(GEO_DETECTED_SESSION_KEY, "uk");

    adaptToNetworkRegionChange(
      "/trial",
      baseHint({ detectedRegion: "us" }),
      { push: mockPush } as never,
    );

    expect(mockPush).not.toHaveBeenCalled();
  });
});
