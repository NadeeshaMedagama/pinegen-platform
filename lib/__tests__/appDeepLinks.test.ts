import {
  APP_MODAL_PARAM,
  MARKETING_UPGRADE_CTA_PATH,
  buildAppUpgradeModalPath,
  buildUpgradeAuthEntryPath,
  shouldOpenPricingPlansModal,
} from "../appDeepLinks";
import { isAllowedPostLoginReturnUrl } from "../postLoginReturnUrl";

describe("appDeepLinks", () => {
  it("defines canonical marketing CTA path", () => {
    expect(MARKETING_UPGRADE_CTA_PATH).toBe("/go/upgrade");
    expect(buildAppUpgradeModalPath()).toBe("/app?modal=upgrade");
  });

  it("detects pricing plans modal trigger params", () => {
    expect(
      shouldOpenPricingPlansModal(
        new URLSearchParams(`${APP_MODAL_PARAM}=upgrade`),
      ),
    ).toBe(true);
    expect(
      shouldOpenPricingPlansModal(new URLSearchParams("upgrade=true")),
    ).toBe(true);
    expect(shouldOpenPricingPlansModal(new URLSearchParams())).toBe(false);
  });

  it("builds signup redirect with upgrade return path", () => {
    const path = buildUpgradeAuthEntryPath(true);
    expect(path).toContain("/signup?returnUrl=");
    expect(decodeURIComponent(path)).toContain("/app?modal=upgrade");
  });

  it("allows /app?modal=upgrade as post-login returnUrl", () => {
    expect(isAllowedPostLoginReturnUrl("/app?modal=upgrade")).toBe(true);
    expect(isAllowedPostLoginReturnUrl("/app?upgrade=true")).toBe(true);
  });

  it("allows referral dashboard as post-login returnUrl", () => {
    expect(isAllowedPostLoginReturnUrl("/referrals/dashboard")).toBe(true);
  });
});
