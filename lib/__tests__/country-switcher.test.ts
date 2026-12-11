import {
  GCC_LANDING_PATH,
  getCountrySwitcherUrl,
  getRegionUrl,
} from "../../app/lib/regionUtils";
import { getCurrentLanguageFromPath } from "../../app/lib/languageUtils";
import { getRegionFromPath } from "../../config/regions";

describe("getCountrySwitcherUrl", () => {
  it("always navigates GCC to the Arabic landing slug regardless of current path", () => {
    expect(getCountrySwitcherUrl("ar", "/us/pricing")).toBe(
      "/ar",
    );
    expect(getCountrySwitcherUrl("ar", "/uk/faq")).toBe(
      "/ar",
    );
    expect(getCountrySwitcherUrl("ar", "/")).toBe("/ar");
    expect(getCountrySwitcherUrl("ar", "/pricing", "?utm=1")).toBe(
      "/ar?utm=1",
    );
  });

  it("preserves sub-path for non-GCC regions", () => {
    expect(getCountrySwitcherUrl("uk", "/us/pricing")).toBe("/uk/pricing");
    expect(getCountrySwitcherUrl("global", "/us/pricing")).toBe("/pricing");
  });

  it("falls back to regional landing when the target region lacks the current page", () => {
    expect(getCountrySwitcherUrl("uk", "/us/manual")).toBe("/uk");
    expect(getCountrySwitcherUrl("us", "/resources")).toBe("/us");
    expect(getCountrySwitcherUrl("au", "/support")).toBe("/au");
  });

  it("keeps /trial on the trial page when switching non-GCC regions", () => {
    expect(getCountrySwitcherUrl("uk", "/trial")).toBe("/trial");
    expect(getCountrySwitcherUrl("us", "/trial", "?utm=1")).toBe("/trial?utm=1");
    expect(getCountrySwitcherUrl("ar", "/trial")).toBe("/ar");
  });

  it("matches getRegionUrl for non-GCC regions", () => {
    expect(getCountrySwitcherUrl("us", "/pricing")).toBe(
      getRegionUrl("us", "/pricing"),
    );
  });

  it("keeps GCC landing-only when building region URLs", () => {
    expect(getRegionUrl("ar", "/us/pricing")).toBe("/ar");
    expect(getRegionUrl("global", "/ar")).toBe("/");
  });

  it("exposes GCC landing path constant", () => {
    expect(GCC_LANDING_PATH).toBe("/ar");
  });

  it("treats the GCC landing slug as the Arabic region and locale", () => {
    expect(getRegionFromPath("/ar")).toBe("ar");
    expect(getCurrentLanguageFromPath("/ar")).toBe("ar");
    expect(getRegionFromPath("/ar/pricing")).toBe("ar");
    expect(getCurrentLanguageFromPath("/ar/pricing")).toBe(
      "ar",
    );
  });
});
