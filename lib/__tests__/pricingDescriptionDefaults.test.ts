import fs from "fs";
import path from "path";
import { resolveMessagesFilePath } from "../cms/resolve-messages-path";
import { seedCmsPageFromMessages } from "../cms/seed-from-messages";
import { mergePricingCmsPayload } from "../cms/pricing-plan-merge";

describe("resolveMessagesFilePath", () => {
  it("finds messages when cwd is the monorepo CMS app directory", () => {
    const repoRoot = path.join(__dirname, "..", "..");
    const cmsDir = path.join(repoRoot, "apps", "cms");
    const previous = process.cwd();

    try {
      process.chdir(cmsDir);
      const resolved = resolveMessagesFilePath("en.json");
      expect(resolved).toBe(path.join(repoRoot, "messages", "en.json"));
      expect(fs.existsSync(resolved!)).toBe(true);
    } finally {
      process.chdir(previous);
    }
  });
});

describe("pricing CMS defaults from apps/cms cwd", () => {
  it("seeds plan descriptions when the CMS app runs outside repo root", () => {
    const repoRoot = path.join(__dirname, "..", "..");
    const cmsDir = path.join(repoRoot, "apps", "cms");
    const previous = process.cwd();

    try {
      process.chdir(cmsDir);
      const pricing = seedCmsPageFromMessages("pricing", "en");
      const hobby = (
        pricing.planOverrides as Array<{ id: string; descriptionLabel?: string }>
      )?.find((row) => row.id === "hobby");

      expect(hobby?.descriptionLabel).toBe(
        "For users getting started with AI Pine Script generation.",
      );
    } finally {
      process.chdir(previous);
    }
  });
});

describe("mergePricingCmsPayload without seeded defaults", () => {
  it("fills plan descriptions from built-in defaults when defaults are missing", () => {
    const merged = mergePricingCmsPayload(
      {},
      {
        planOverrides: [
          {
            id: "pro",
            displayName: "Pro",
            subtitleLabel: "For Active Traders",
          },
        ],
      },
    );

    expect(merged.planOverrides?.[0]).toEqual(
      expect.objectContaining({
        id: "pro",
        displayName: "Pro",
        subtitleLabel: "For Active Traders",
        descriptionLabel:
          "For traders and developers who want more Pine Script generations.",
      }),
    );
  });
});
