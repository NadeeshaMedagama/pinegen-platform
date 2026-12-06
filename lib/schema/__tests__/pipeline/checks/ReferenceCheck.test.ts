/** @jest-environment node */
import { ReferenceCheck } from "@/lib/schema/pipeline/checks/ReferenceCheck";
import { PAGE_URL, SITE_RULES, breadcrumbNode, checkIds, pageNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new ReferenceCheck();

describe("ReferenceCheck (A10: every {@id} reference resolves on the page or to a site-wide id · S24)", () => {
  it("passes references to the page's own nodes", () => {
    const page = pageNode({ breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` } });
    expect(runCheck(check, [page, breadcrumbNode()])).toEqual([]);
  });

  it("passes references to the three site-wide ids without them being in the graph", () => {
    const page = pageNode({
      isPartOf: { "@id": checkIds.website() },
      about: { "@id": checkIds.organization() },
      mainEntity: { "@id": checkIds.product() },
    });
    expect(runCheck(check, [page])).toEqual([]);
  });

  it("drops a reference to a node that is not on the page", () => {
    const page = pageNode({ hasPart: { "@id": `${PAGE_URL}#faq` } });
    expect(runCheck(check, [page])).toEqual([expect.objectContaining({ action: "dropField", nodeIndex: 0, path: ["hasPart"] })]);
  });

  it("drops a reference inside an array by its index", () => {
    const page = pageNode({ mainEntity: [{ "@id": `${PAGE_URL}#a` }, { "@id": checkIds.product() }] });
    expect(runCheck(check, [page])).toEqual([expect.objectContaining({ path: ["mainEntity", 0] })]);
  });

  it("resolves a reference to a node embedded in another node", () => {
    const faq = {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: [{ "@type": "Question", "@id": `${PAGE_URL}#faq-question-1`, name: "Q?" }],
    };
    const page = pageNode({ hasPart: { "@id": `${PAGE_URL}#faq-question-1` } });
    expect(runCheck(check, [page, faq])).toEqual([]);
  });

  it("in the root script, a reference to the Organization needs the Organization in the script", () => {
    const webSite = { "@type": "WebSite", "@id": checkIds.website(), publisher: { "@id": checkIds.organization() } };
    const organization = { "@type": "Organization", "@id": checkIds.organization(), name: "PineGen AI" };
    expect(runCheck(check, [webSite], SITE_RULES)).toEqual([expect.objectContaining({ action: "dropField", path: ["publisher"] })]);
    expect(runCheck(check, [webSite, organization], SITE_RULES)).toEqual([]);
  });

  it("does not take a node that only has an @id at the top level for a dangling reference", () => {
    expect(runCheck(check, [{ "@id": `${PAGE_URL}#lonely` }])).toEqual([]);
  });

  it("allows BlogPosting.isPartOf to reference its same-origin category CollectionPage #webpage (R3)", () => {
    const blogPosting = {
      "@type": "BlogPosting",
      "@id": "https://www.pinegen.ai/resources/pine-script-strategies/p1#article",
      isPartOf: { "@id": "https://www.pinegen.ai/resources/pine-script-strategies#webpage" },
    };
    expect(runCheck(check, [pageNode(), blogPosting])).toEqual([]);
  });
});
