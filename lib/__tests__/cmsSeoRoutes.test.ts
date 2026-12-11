/// <reference types="jest" />

import {
  discoverCmsSeoRoutesUncached,
  discoverSiteMapRoutesUncached,
  siteMapLocaleForPath,
} from "../../app/lib/sitemap/discoverAppRoutesCore";
import { resolveMarketingAppDir } from "../cms/resolve-marketing-app-dir";
import {
  cmsRouteBelongsToLocale,
  cmsSeoRouteBelongsToLocale,
} from "../cms/region-page-config";
import { defaultRouteSeoFromPathname } from "../cms/route-seo-defaults";

describe("resolveMarketingAppDir", () => {
  it("finds the monorepo marketing app from the repo root", () => {
    const dir = resolveMarketingAppDir();
    expect(dir).not.toBeNull();
    expect(dir!.replace(/\\/g, "/")).toMatch(/\/app$/);
  });
});

describe("discoverCmsSeoRoutesUncached", () => {
  it("discovers global marketing routes beyond the homepage", () => {
    const paths = discoverCmsSeoRoutesUncached().map((r) => r.path);
    expect(paths).toContain("/");
    expect(paths).toContain("/pricing");
    expect(paths).toContain("/help-center/frequently-asked-questions");
    expect(paths).toContain("/help-center/contact-us");
    expect(paths).toContain("/resources");
  });

  it("includes US regional sub-routes excluded from the HTML sitemap", () => {
    const paths = discoverCmsSeoRoutesUncached().map((r) => r.path);
    expect(paths).toContain("/us");
    expect(paths).toContain("/us/pricing");
    expect(paths).toContain("/us/frequently-asked-questions");
    expect(paths).toContain("/us/contact-us");
    expect(paths).toContain("/us/user-manual");
  });

  it("still excludes auth and payment funnel routes", () => {
    const paths = discoverCmsSeoRoutesUncached().map((r) => r.path);
    expect(paths).not.toContain("/auth/google");
    expect(paths).not.toContain("/payment-success");
    expect(paths).not.toContain("/payment/success");
  });
});

describe("discoverSiteMapRoutesUncached", () => {
  it("includes live US regional pages", () => {
    const paths = discoverSiteMapRoutesUncached().map((r) => r.path);
    expect(paths).toContain("/us");
    expect(paths).toContain("/us/pricing");
    expect(paths).toContain("/us/frequently-asked-questions");
    expect(paths).toContain("/us/contact-us");
    expect(paths).toContain("/us/user-manual");
  });

  it("includes the GCC landing route in the Arabic sitemap section", () => {
    const paths = discoverSiteMapRoutesUncached().map((r) => r.path);
    expect(paths).toContain("/ar");
    expect(siteMapLocaleForPath("/ar")).toBe("ar");
  });

  it("excludes payment funnel routes from the HTML sitemap", () => {
    const paths = discoverSiteMapRoutesUncached().map((r) => r.path);
    expect(paths).not.toContain("/payment-success");
    expect(paths).not.toContain("/payment/success");
    expect(paths).not.toContain("/payment-failed");
  });
});

describe("cmsSeoRouteBelongsToLocale", () => {
  it("shows all global marketing routes for English", () => {
    expect(cmsSeoRouteBelongsToLocale("/", "en")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/pricing", "en")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/privacy", "en")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/about-us", "en")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/us/pricing", "en")).toBe(false);
  });

  it("shows regional hub and sub-routes for USA", () => {
    expect(cmsSeoRouteBelongsToLocale("/us", "us")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/us/pricing", "us")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/pricing", "us")).toBe(false);
  });

  it("shows the live GCC landing route", () => {
    expect(cmsSeoRouteBelongsToLocale("/ar", "ar")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/pricing", "ar")).toBe(false);
  });
});

describe("cmsRouteBelongsToLocale", () => {
  it("includes global legal pages in the CMS locale filter", () => {
    expect(cmsRouteBelongsToLocale("/privacy", "en")).toBe(true);
    expect(cmsSeoRouteBelongsToLocale("/privacy", "en")).toBe(true);
  });
});

describe("defaultRouteSeoFromPathname", () => {
  it("provides complete SEO defaults for regional pricing, FAQ, and contact pages", () => {
    const paths = ["/us/pricing", "/au/contact-us", "/au/frequently-asked-questions", "/sg/frequently-asked-questions"];

    for (const path of paths) {
      const seo = defaultRouteSeoFromPathname(path);
      expect(seo.metaTitle).toEqual(expect.any(String));
      expect(seo.metaTitle).not.toHaveLength(0);
      expect(seo.metaDescription).toEqual(expect.any(String));
      expect(seo.metaDescription).not.toHaveLength(0);
    }
  });
});
