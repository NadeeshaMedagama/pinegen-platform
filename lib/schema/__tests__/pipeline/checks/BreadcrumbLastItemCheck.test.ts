/** @jest-environment node */
import { BreadcrumbLastItemCheck } from "@/lib/schema/pipeline/checks/BreadcrumbLastItemCheck";
import { PAGE_URL, SITE_RULES, breadcrumbNode, pageNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new BreadcrumbLastItemCheck();

describe("BreadcrumbLastItemCheck (A10: the last breadcrumb item is this page · S22)", () => {
  it("passes a trail that ends with the page", () => {
    expect(runCheck(check, [pageNode(), breadcrumbNode()])).toEqual([]);
  });

  it("drops a trail that ends with another page", () => {
    const wrong = breadcrumbNode({
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/uk" }],
    });
    expect(runCheck(check, [pageNode(), wrong])).toEqual([expect.objectContaining({ action: "dropNode", nodeIndex: 1 })]);
  });

  it("drops a trail without items", () => {
    expect(runCheck(check, [breadcrumbNode({ itemListElement: [] })])).toHaveLength(1);
  });

  it("drops a trail whose last item has no item URL", () => {
    expect(runCheck(check, [breadcrumbNode({ itemListElement: [{ "@type": "ListItem", position: 1, name: "Pricing" }] })])).toHaveLength(1);
  });

  it("compares the page without its #fragment", () => {
    const withHash = breadcrumbNode({
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Pricing", item: `${PAGE_URL}#top` }],
    });
    expect(runCheck(check, [withHash])).toEqual([]);
  });

  it("does not apply to the root script", () => {
    expect(runCheck(check, [breadcrumbNode()], SITE_RULES)).toEqual([]);
  });
});
