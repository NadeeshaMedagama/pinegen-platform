/** @jest-environment node */
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import { AboutPageNode } from "@/lib/schema/nodes/level1-page/AboutPageNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/about-us";
const ORGANIZATION = { "@id": "https://www.pinegen.ai/#organization" };

describeNode<PageNodeInput>({
  title: "AboutPageNode (spec: WebPage rows · S18 · A6.4: about and mainEntity → #organization)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new AboutPageNode(ctx, input),
  input: { name: "About PineGen AI", description: "Who we are.", inLanguage: "en", hasBreadcrumb: true },
  expected: {
    "@type": "AboutPage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "About PineGen AI",
    description: "Who we are.",
    inLanguage: "en",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    about: ORGANIZATION,
    mainEntity: ORGANIZATION,
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage"],
  required: [{ field: "name", bad: "" }],
});
