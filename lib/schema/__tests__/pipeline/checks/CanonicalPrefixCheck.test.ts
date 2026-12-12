/** @jest-environment node */
import { CanonicalPrefixCheck } from "@/lib/schema/pipeline/checks/CanonicalPrefixCheck";
import { PAGE_URL, SITE_RULES, breadcrumbNode, checkIds, pageNode, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new CanonicalPrefixCheck();

describe("CanonicalPrefixCheck (A10: every page url and @id starts with the canonical URL · R1 · S2)", () => {
  it("passes a page graph whose ids start with the canonical URL", () => {
    expect(runCheck(check, [pageNode(), breadcrumbNode(), productNode()])).toEqual([]);
  });

  it("exempts the three site-wide ids", () => {
    const graph = [pageNode(), productNode(), { "@type": "Organization", "@id": checkIds.organization() }];
    expect(runCheck(check, graph)).toEqual([]);
  });

  it("drops a node whose @id lost the region (the R1 regression: /uk printed as /)", () => {
    const wrong = pageNode({ "@id": "https://www.pinegen.ai/pricing#webpage", url: "https://www.pinegen.ai/pricing" });
    expect(runCheck(check, [wrong])).toEqual([
      expect.objectContaining({ check: "canonical-prefix", action: "dropNode", nodeIndex: 0, path: [] }),
    ]);
  });

  it("drops a page node whose url is not exactly the canonical URL", () => {
    const findings = runCheck(check, [pageNode({ url: `${PAGE_URL}/` })]);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ action: "dropNode", message: expect.stringContaining("exactly the canonical URL") });
  });

  it("reports the index of the failing node", () => {
    const findings = runCheck(check, [pageNode(), { "@type": "FAQPage", "@id": "https://www.pinegen.ai/faq#faq" }]);
    expect(findings.map((finding) => finding.nodeIndex)).toEqual([1]);
  });

  it("does not apply to the root script", () => {
    expect(runCheck(check, [{ "@type": "Organization", "@id": "https://elsewhere.example/#x" }], SITE_RULES)).toEqual([]);
  });
});
