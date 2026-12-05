/** @jest-environment node */
import { UniqueIdCheck } from "@/lib/schema/pipeline/checks/UniqueIdCheck";
import { PAGE_URL, breadcrumbNode, pageNode, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new UniqueIdCheck();
const question = (text: string) => ({
  "@type": "Question",
  "@id": `${PAGE_URL}#faq-question-1`,
  name: "Q?",
  acceptedAnswer: { "@type": "Answer", text },
});

describe("UniqueIdCheck (A10: no two nodes share an @id with different content · S24)", () => {
  it("passes a graph with distinct ids", () => {
    expect(runCheck(check, [pageNode(), breadcrumbNode(), productNode()])).toEqual([]);
  });

  it("drops the later top-level node that reuses an @id with different content", () => {
    expect(runCheck(check, [productNode(), productNode({ name: "Another name" })])).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 1, path: [] }),
    ]);
  });

  it("allows identical copies of one node", () => {
    expect(runCheck(check, [productNode(), productNode()])).toEqual([]);
  });

  it("finds a clash between an embedded node and a top-level one, and drops the embedded one", () => {
    const faq = { "@type": "FAQPage", "@id": `${PAGE_URL}#faq`, mainEntity: [question("One answer."), question("Another answer.")] };
    expect(runCheck(check, [pageNode(), faq])).toEqual([
      expect.objectContaining({ action: "dropField", nodeIndex: 1, path: ["mainEntity", 1] }),
    ]);
  });

  it("does not count a reference as a definition", () => {
    const reference = { "@id": `${PAGE_URL}#webpage` };
    expect(runCheck(check, [pageNode(), { "@type": "FAQPage", "@id": `${PAGE_URL}#faq`, isPartOf: reference }])).toEqual([]);
  });
});
