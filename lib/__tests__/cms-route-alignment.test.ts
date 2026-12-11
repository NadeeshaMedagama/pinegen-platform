import fs from "node:fs";
import path from "node:path";
import { cmsPagesForLocale } from "@/lib/cms/region-page-config";
import { GEO_REGION_CODES } from "@/config/regions";

const APP_ROOT = path.join(process.cwd(), "app");

describe("CMS locale pages vs live app routes", () => {
  for (const region of GEO_REGION_CODES) {
    if (region === "ar") continue;

    it(`${region}: CMS includes manual when app/${region}/manual exists`, () => {
      const manualDir = path.join(APP_ROOT, region, "manual");
      if (!fs.existsSync(manualDir)) return;

      expect(cmsPagesForLocale(region)).toContain("manual");
    });

    it(`${region}: CMS excludes resources (global-only hub)`, () => {
      expect(cmsPagesForLocale(region)).not.toContain("resources");
    });
  }

  it("global (en) locale includes resources", () => {
    expect(cmsPagesForLocale("en")).toContain("resources");
  });
});
