import { renderHook, act } from "@testing-library/react";
import {
  getTrialRegionPreference,
  setTrialRegionPreference,
  setUserLanguagePreference,
} from "../../app/lib/languageUtils";

const mockUsePathname = jest.fn(() => "/trial");

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

import { useLocale } from "../../app/lib/useLocale";

describe("useLocale on trial page with regional preference", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/trial");
    localStorage.clear();
  });

  it("persists and reads the trial region preference using getters/setters", () => {
    expect(getTrialRegionPreference()).toBeNull();

    setTrialRegionPreference("uk");
    expect(getTrialRegionPreference()).toBe("uk");

    setTrialRegionPreference("gcc");
    expect(getTrialRegionPreference()).toBe("gcc");
  });

  it("always resolves the translation locale to 'en' on the trial page, regardless of regional preference", () => {
    // 1. Initially, with no region set, it defaults to en
    const { result } = renderHook(() => useLocale());
    expect(result.current).toBe("en");

    // 2. Set region preference to gcc (Arabic)
    act(() => {
      setTrialRegionPreference("gcc");
      // Simulate language preference change event to trigger re-sync in useLocale
      setUserLanguagePreference("ar");
    });
    // Now we expect "en" for all regions on the trial page
    expect(result.current).toBe("en");

    // 3. Set region preference to us (US English)
    act(() => {
      setTrialRegionPreference("us");
      setUserLanguagePreference("us");
    });
    expect(result.current).toBe("en");

    // 4. Set region preference to uk (English)
    act(() => {
      setTrialRegionPreference("uk");
      setUserLanguagePreference("en");
    });
    expect(result.current).toBe("en");
  });

  it("ignores stale legacy language preferences (e.g. de, fr) on the trial path", () => {
    act(() => {
      setUserLanguagePreference("de");
    });

    const { result } = renderHook(() => useLocale());
    expect(result.current).toBe("en");
  });
});
