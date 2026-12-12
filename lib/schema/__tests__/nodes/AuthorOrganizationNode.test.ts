/** @jest-environment node */
import {
  AuthorOrganizationNode,
  type AuthorOrganizationInput,
} from "@/lib/schema/nodes/level2-parts/AuthorOrganizationNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

const AUTHOR_PAGE = "https://www.pinegen.ai/resources/authors/ranga-technologies";

describeNode<AuthorOrganizationInput>({
  title: "AuthorOrganizationNode (spec: Article.author rule · D8)",
  canonicalUrl: AUTHOR_PAGE,
  make: (ctx, input) => new AuthorOrganizationNode(ctx, input),
  input: { pageUrl: AUTHOR_PAGE, name: "Ranga Technologies" },
  expected: {
    "@type": "Organization",
    "@id": `${AUTHOR_PAGE}#organization`,
    name: "Ranga Technologies",
    url: AUTHOR_PAGE,
  },
  id: `${AUTHOR_PAGE}#organization`,
  never: ["inLanguage"],
  required: [
    { field: "pageUrl", bad: "/resources/authors/ranga-technologies" },
    { field: "name", bad: "" },
  ],
});
