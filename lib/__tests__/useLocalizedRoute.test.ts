import { renderHook } from "@testing-library/react";
import { ROUTES } from "@/lib/routes";

const mockUsePathname = jest.fn(() => "/");

jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

import { useLocalizedRoute } from "@/app/lib/useLocalizedRoute";

describe("useLocalizedRoute home link", () => {
  beforeEach(() => {
    mockUsePathname.mockReturnValue("/");
    localStorage.clear();
  });

  it("does not stack region prefix when building logo href on a geo home path", () => {
    mockUsePathname.mockReturnValue("/us");

    const { result } = renderHook(() => useLocalizedRoute());

    expect(result.current.getLocalizedRoute(ROUTES.HOME)).toBe("/us");
    expect(result.current.getLocalizedRoute(ROUTES.HOME)).toBe("/us");
  });

  it("returns the correct geo home path for other regions", () => {
    mockUsePathname.mockReturnValue("/uk");

    const { result } = renderHook(() => useLocalizedRoute());

    expect(result.current.getLocalizedRoute("/")).toBe("/uk");
  });

  it("does not prefix the GCC landing slug with the current geo region", () => {
    mockUsePathname.mockReturnValue("/us");

    const { result } = renderHook(() => useLocalizedRoute());

    expect(result.current.getLocalizedRoute(ROUTES.REGION.GCC)).toBe(
      "/ar",
    );
  });

  it("keeps the GCC landing page home link on the public GCC slug", () => {
    mockUsePathname.mockReturnValue("/ar");

    const { result } = renderHook(() => useLocalizedRoute());

    expect(result.current.getLocalizedRoute(ROUTES.HOME)).toBe(
      "/ar",
    );
  });

  it("does not build unavailable regional page links while browsing a region", () => {
    mockUsePathname.mockReturnValue("/uk");

    const { result } = renderHook(() => useLocalizedRoute());

    expect(result.current.getLocalizedRoute("/manual")).toBe("/uk");
    expect(result.current.getLocalizedRoute("/pricing")).toBe("/uk/pricing");
  });
});
