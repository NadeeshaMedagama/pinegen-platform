/** @jest-environment node */
import { buildWebSiteInput } from "@/lib/schema/config/brand";
import { WebSiteNode, type WebSiteInput } from "@/lib/schema/nodes/level0-site/WebSiteNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<WebSiteInput>({
  title: "WebSiteNode (spec: WebSite rows · D7 · D4)",
  make: (ctx, input) => new WebSiteNode(ctx, input),
  input: ({ ids }) => buildWebSiteInput(ids),
  expected: {
    "@type": "WebSite",
    "@id": "https://www.pinegen.ai/#website",
    name: "PineGen AI",
    url: "https://www.pinegen.ai/",
    publisher: { "@id": "https://www.pinegen.ai/#organization" },
    inLanguage: "en",
  },
  id: "https://www.pinegen.ai/#website",
  never: ["potentialAction", "alternateName"],
  required: [
    { field: "name", bad: "" },
    { field: "url", bad: "/" },
    { field: "inLanguage", bad: "e" },
  ],
});

describe("WebSiteNode alternateName (D7: stays off)", () => {
  it("is not passed by the builder while the constant is off", () => {
    const { ids } = createTestContext();
    expect(buildWebSiteInput(ids).alternateName).toBeUndefined();
  });

  it("prints it only when it is turned on", () => {
    const { ctx, ids } = createTestContext();
    const json = new WebSiteNode(ctx, { ...buildWebSiteInput(ids), alternateName: "PineGen" }).toJsonLd();
    expect(json).toMatchObject({ alternateName: "PineGen" });
  });
});
