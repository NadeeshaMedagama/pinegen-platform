import {
  appendRegionOverrideQuery,
  areClientCookiesEnabled,
} from "@/app/lib/regionUtils";

describe("regionUtils geo helpers", () => {
  it("appendRegionOverrideQuery adds region param", () => {
    expect(appendRegionOverrideQuery("/pricing", "uk")).toBe(
      "/pricing?region=uk",
    );
    expect(appendRegionOverrideQuery("/pricing?utm=1", "global")).toBe(
      "/pricing?utm=1&region=global",
    );
  });

  it("areClientCookiesEnabled returns true in jsdom when cookie write works", () => {
    expect(areClientCookiesEnabled()).toBe(true);
  });
});
