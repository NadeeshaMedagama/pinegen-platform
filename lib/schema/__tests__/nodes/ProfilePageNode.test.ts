/** @jest-environment node */
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import { ProfilePageNode } from "@/lib/schema/nodes/level1-page/ProfilePageNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/resources/authors/jane-doe";

describeNode<PageNodeInput>({
  title: "ProfilePageNode (spec: WebPage rows · D8 · D15: mainEntity → #person)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new ProfilePageNode(ctx, input),
  input: {
    name: "Jane Doe",
    description: "Articles by Jane Doe.",
    inLanguage: "en",
    hasBreadcrumb: true,
    mainEntity: { "@id": `${PAGE}#person` },
  },
  expected: {
    "@type": "ProfilePage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "Jane Doe",
    description: "Articles by Jane Doe.",
    inLanguage: "en",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    mainEntity: { "@id": `${PAGE}#person` },
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage"],
  required: [{ field: "name", bad: "" }],
});
