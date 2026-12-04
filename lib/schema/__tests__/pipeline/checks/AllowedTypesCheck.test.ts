/** @jest-environment node */
import { AllowedTypesCheck } from "@/lib/schema/pipeline/checks/AllowedTypesCheck";
import { PAGE_URL, SITE_RULES, breadcrumbNode, checkIds, pageNode, pageRules, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new AllowedTypesCheck();

describe("AllowedTypesCheck (A10: only the template's allowed L1 and L2 types · A6.4)", () => {
  it("passes the allowed page node and page parts", () => {
    const faq = { "@type": "FAQPage", "@id": `${PAGE_URL}#faq` };
    expect(runCheck(check, [pageNode(), breadcrumbNode(), faq])).toEqual([]);
  });

  it("leaves the product node to ProductNodeCheck", () => {
    expect(runCheck(check, [pageNode(), productNode()])).toEqual([]);
  });

  it("drops a type the template does not allow as a page part", () => {
    const howTo = { "@type": "HowTo", "@id": `${PAGE_URL}#howto` };
    expect(runCheck(check, [pageNode(), howTo])).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 1, message: expect.stringContaining("HowTo") }),
    ]);
  });

  it("drops a page node of a type the template does not allow", () => {
    expect(runCheck(check, [pageNode({ "@type": "AboutPage" })])).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 0, message: expect.stringContaining("page node") }),
    ]);
  });

  it("allows an FAQPage as the page node only where the template says so (the FAQ hub)", () => {
    const hub = pageNode({ "@type": "FAQPage" });
    expect(runCheck(check, [hub], pageRules({ templateId: "faqHub", pageTypes: ["FAQPage", "WebPage"] }))).toEqual([]);
    expect(runCheck(check, [hub], pageRules({ templateId: "pricing", pageTypes: ["WebPage"] }))).toHaveLength(1);
  });

  it("drops a node without a type", () => {
    expect(runCheck(check, [pageNode(), { "@id": `${PAGE_URL}#x` }])).toHaveLength(1);
  });

  it("in the root script allows only Organization and WebSite", () => {
    const graph = [
      { "@type": "Organization", "@id": checkIds.organization() },
      { "@type": "WebSite", "@id": checkIds.website() },
      pageNode(),
    ];
    expect(runCheck(check, graph, SITE_RULES)).toEqual([expect.objectContaining({ action: "dropNode", nodeIndex: 2 })]);
  });
});
