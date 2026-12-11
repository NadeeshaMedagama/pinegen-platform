/// <reference types="jest" />

import { marketingOriginForCmsHost, resolvePublicSiteOrigin } from "../cms/public-site-origin";

describe("resolvePublicSiteOrigin", () => {
  const previousPublicSiteOrigin = process.env.PUBLIC_SITE_ORIGIN;

  afterEach(() => {
    if (previousPublicSiteOrigin === undefined) {
      delete process.env.PUBLIC_SITE_ORIGIN;
    } else {
      process.env.PUBLIC_SITE_ORIGIN = previousPublicSiteOrigin;
    }
  });

  it("maps the hosted CMS editor to the marketing preview site", () => {
    expect(marketingOriginForCmsHost("content.qa.pinegen.ai")).toBe(
      "https://qa.pinegen.ai",
    );
    delete process.env.PUBLIC_SITE_ORIGIN;
    expect(resolvePublicSiteOrigin("content.qa.pinegen.ai")).toBe(
      "https://qa.pinegen.ai",
    );
  });

  it("prefers PUBLIC_SITE_ORIGIN when set", () => {
    process.env.PUBLIC_SITE_ORIGIN = "http://localhost:3000";
    expect(resolvePublicSiteOrigin("content.qa.pinegen.ai")).toBe(
      "http://localhost:3000",
    );
  });
});
