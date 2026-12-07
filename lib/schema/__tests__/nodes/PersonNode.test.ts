/** @jest-environment node */
import { PersonNode, type PersonInput } from "@/lib/schema/nodes/level2-parts/PersonNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const AUTHOR_PAGE = "https://www.pinegen.ai/resources/authors/jane-doe";

describeNode<PersonInput>({
  title: "PersonNode (spec: Person rows · D8 · S21)",
  canonicalUrl: AUTHOR_PAGE,
  make: (ctx, input) => new PersonNode(ctx, input),
  input: {
    pageUrl: AUTHOR_PAGE,
    name: "Jane Doe",
    description: "<p>Quant trader and Pine Script developer.</p>",
    image: "https://cms.pinegen.ai/uploads/jane.jpg",
    sameAs: ["https://x.com/janedoe", "https://www.linkedin.com/in/janedoe"],
    jobTitle: "Quant Developer",
  },
  expected: {
    "@type": "Person",
    "@id": `${AUTHOR_PAGE}#person`,
    name: "Jane Doe",
    url: AUTHOR_PAGE,
    description: "Quant trader and Pine Script developer.",
    image: "https://cms.pinegen.ai/uploads/jane.jpg",
    sameAs: ["https://x.com/janedoe", "https://www.linkedin.com/in/janedoe"],
    jobTitle: "Quant Developer",
    worksFor: { "@id": "https://www.pinegen.ai/#organization" },
  },
  id: `${AUTHOR_PAGE}#person`,
  droppable: [
    { field: "image", bad: "/uploads/jane.jpg" },
    { field: "sameAs", bad: [] },
    { field: "jobTitle", bad: "" },
  ],
  required: [
    { field: "pageUrl", bad: "/resources/authors/jane-doe" },
    { field: "name", bad: "PineGen AI" },
  ],
});

describe("PersonNode D8 fields", () => {
  it("prints only the fields the Strapi author has", () => {
    const { ctx } = createTestContext({ canonicalUrl: AUTHOR_PAGE });
    const json = new PersonNode(ctx, { pageUrl: AUTHOR_PAGE, name: "Jane Doe" }).toJsonLd();
    expect(json).toEqual({
      "@type": "Person",
      "@id": `${AUTHOR_PAGE}#person`,
      name: "Jane Doe",
      url: AUTHOR_PAGE,
      worksFor: { "@id": "https://www.pinegen.ai/#organization" },
    });
  });

  it("never prints the fallback Person, in any letter case", () => {
    const { ctx } = createTestContext({ canonicalUrl: AUTHOR_PAGE });
    expect(new PersonNode(ctx, { pageUrl: AUTHOR_PAGE, name: "pinegen ai" }).toJsonLd()).toBeNull();
  });
});
