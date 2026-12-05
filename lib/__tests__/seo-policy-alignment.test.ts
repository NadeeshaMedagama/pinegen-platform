import { REGION_PAGES } from "@/config/regions";
import {
  REGION_SHARED_PAGES,
  GEO_SKIP_EXACT_HUBS,
} from "@/lib/geo/geo-constants";
import {
  SEO_GLOBAL_ONLY_PATHS,
  SEO_REGION_SHARED_PAGES,
} from "@/config/seoConfig";

describe("geo + SEO policy alignment", () => {
  it("keeps REGION_SHARED_PAGES in sync with REGION_PAGES", () => {
    expect([...REGION_SHARED_PAGES].sort()).toEqual([...REGION_PAGES].sort());
  });

  it("keeps SEO_REGION_SHARED_PAGES aligned with REGION_PAGES", () => {
    expect([...SEO_REGION_SHARED_PAGES].sort()).toEqual(
      [...REGION_PAGES].sort(),
    );
  });

  it("does not geo-redirect global-only SEO hubs", () => {
    for (const path of SEO_GLOBAL_ONLY_PATHS) {
      if (path === "/resources") {
        expect(GEO_SKIP_EXACT_HUBS.has(path)).toBe(true);
      }
    }
  });

  it("does not list resources as a regional shared page", () => {
    expect(REGION_SHARED_PAGES).not.toContain("resources");
    expect(REGION_PAGES).not.toContain("resources");
  });
});
