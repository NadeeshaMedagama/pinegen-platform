/** @jest-environment node */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { SOCIAL_LINKS, SUPPORT_EMAIL, getSameAsLinks } from "@/config/social-links";

describe("config/social-links.ts (spec: Organization.sameAs · D7)", () => {
  it("lists the footer's profiles in the footer's order, Discord included", () => {
    expect(SOCIAL_LINKS.map((link) => link.id)).toEqual(["youtube", "telegram", "discord", "instagram", "x", "facebook", "tiktok", "linkedin"]);
  });

  it("gives every link an https URL and a label", () => {
    for (const link of SOCIAL_LINKS) {
      expect(link.href).toMatch(/^https:\/\//);
      expect(link.label.length).toBeGreaterThan(0);
    }
  });

  it("keeps Discord out of sameAs and everything else in", () => {
    expect(getSameAsLinks()).toEqual([
      "https://www.youtube.com/@pinegenai",
      "https://t.me/PineGenAI",
      "https://www.instagram.com/pinegenai",
      "https://x.com/PineGenAI",
      "https://www.facebook.com/PineGenAi/",
      "https://www.tiktok.com/@pinegenai",
      "https://www.linkedin.com/showcase/pinegen-ai",
    ]);
    expect(SOCIAL_LINKS.filter((link) => !link.inSameAs).map((link) => link.id)).toEqual(["discord"]);
  });

  it("has the support address the footer shows", () => {
    expect(SUPPORT_EMAIL).toBe("info@pinegen.ai");
  });

  it("drives app/components/Footer.tsx social links and support email from this single list (Phase 5)", () => {
    const footer = readFileSync(resolve("app/components/Footer.tsx"), "utf8");
    expect(footer).toContain('from "@/config/social-links"');
    expect(footer).toContain("SOCIAL_LINKS.map");
    expect(footer).toContain("SUPPORT_EMAIL");

    // Every SOCIAL_LINKS id has an icon entry in the footer
    for (const link of SOCIAL_LINKS) {
      expect(footer).toMatch(new RegExp(`\\b${link.id}\\s*:`));
      // No hardcoded duplicate social URLs remain inline in Footer.tsx
      expect(footer).not.toContain(`href="${link.href}"`);
    }

    expect(footer).not.toContain(`mailto:${SUPPORT_EMAIL}`);
    expect(footer).not.toContain("@/lib/schema");
  });
});
