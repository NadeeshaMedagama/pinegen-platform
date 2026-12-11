/** @jest-environment node */
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import { ContactPageNode } from "@/lib/schema/nodes/level1-page/ContactPageNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const PAGE = "https://www.pinegen.ai/help-center/contact-us";

describeNode<PageNodeInput>({
  title: "ContactPageNode (spec: WebPage rows · S27 · N26: name and description are the meta title and description)",
  canonicalUrl: PAGE,
  make: (ctx, input) => new ContactPageNode(ctx, input),
  input: {
    name: "Contact PineGen AI",
    description: "Get in touch with our team.",
    inLanguage: "en",
    hasBreadcrumb: true,
    hasPart: { "@id": `${PAGE}#faq` },
  },
  expected: {
    "@type": "ContactPage",
    "@id": `${PAGE}#webpage`,
    url: PAGE,
    name: "Contact PineGen AI",
    description: "Get in touch with our team.",
    inLanguage: "en",
    isPartOf: { "@id": "https://www.pinegen.ai/#website" },
    breadcrumb: { "@id": `${PAGE}#breadcrumb` },
    about: { "@id": "https://www.pinegen.ai/#organization" },
    hasPart: { "@id": `${PAGE}#faq` },
  },
  id: `${PAGE}#webpage`,
  never: ["publisher", "mainEntityOfPage", "mainEntity"],
  required: [{ field: "description", bad: "" }],
});
