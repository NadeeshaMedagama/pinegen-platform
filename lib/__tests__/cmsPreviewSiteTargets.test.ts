/// <reference types="jest" />

import {
  CMS_PREVIEW_SITE_LABELS,
  defaultCmsPreviewSiteTarget,
  isCmsPreviewSiteTarget,
  resolveCmsPreviewSiteOrigins,
} from "../cms/preview-site-targets";

describe("preview-site-targets", () => {
  const previousQa = process.env.CMS_QA_SITE_ORIGIN;
  const previousProd = process.env.CMS_PRODUCTION_SITE_ORIGIN;

  afterEach(() => {
    if (previousQa === undefined) delete process.env.CMS_QA_SITE_ORIGIN;
    else process.env.CMS_QA_SITE_ORIGIN = previousQa;
    if (previousProd === undefined) delete process.env.CMS_PRODUCTION_SITE_ORIGIN;
    else process.env.CMS_PRODUCTION_SITE_ORIGIN = previousProd;
  });

  it("resolves QA and production marketing origins", () => {
    process.env.CMS_QA_SITE_ORIGIN = "https://qa.pinegen.ai";
    process.env.CMS_PRODUCTION_SITE_ORIGIN = "https://www.pinegen.ai";
    expect(resolveCmsPreviewSiteOrigins()).toEqual({
      qa: "https://qa.pinegen.ai",
      production: "https://www.pinegen.ai",
    });
  });

  it("validates preview site target ids", () => {
    expect(isCmsPreviewSiteTarget("qa")).toBe(true);
    expect(isCmsPreviewSiteTarget("production")).toBe(true);
    expect(isCmsPreviewSiteTarget("staging")).toBe(false);
  });

  it("defaults to QA preview target", () => {
    expect(defaultCmsPreviewSiteTarget()).toBe("qa");
    expect(CMS_PREVIEW_SITE_LABELS.qa).toBe("QA site");
    expect(CMS_PREVIEW_SITE_LABELS.production).toBe("Production site");
  });
});
