/** @jest-environment node */
import { ProductNodeCheck } from "@/lib/schema/pipeline/checks/ProductNodeCheck";
import { SITE_RULES, pageNode, pageRules, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new ProductNodeCheck();
const offers = { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: "0", highPrice: "39", offerCount: 2, offers: [] };

describe("ProductNodeCheck (A10: the product node only on home, features and pricing · D2)", () => {
  it("passes the product node with its offers where both are allowed", () => {
    expect(runCheck(check, [pageNode(), productNode({ offers })])).toEqual([]);
  });

  it("drops the product node on a template that may not carry it", () => {
    const rules = pageRules({ templateId: "faqHub", allowsProduct: false, allowsOffers: false });
    expect(runCheck(check, [pageNode(), productNode()], rules)).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 1, message: expect.stringContaining("home, features and pricing") }),
    ]);
  });

  it("drops a second product id (nisal's /#software, /pricing#application)", () => {
    const wrongId = productNode({ "@id": "https://www.pinegen.ai/#software" });
    expect(runCheck(check, [pageNode(), wrongId])).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 1, message: expect.stringContaining("#softwareapplication") }),
    ]);
  });

  it("drops a second product node and keeps the first", () => {
    expect(runCheck(check, [pageNode(), productNode(), productNode()])).toEqual([
      expect.objectContaining({ action: "dropNode", nodeIndex: 2, message: expect.stringContaining("one product node") }),
    ]);
  });

  it("drops only the offers on Features, where the product has none (spec: Features prints the node without offers)", () => {
    const rules = pageRules({ templateId: "features", allowsOffers: false });
    expect(runCheck(check, [pageNode(), productNode({ offers })], rules)).toEqual([
      expect.objectContaining({ action: "dropField", nodeIndex: 1, path: ["offers"] }),
    ]);
  });

  it("drops the product node from the root script (the root-layout copy is gone)", () => {
    expect(runCheck(check, [productNode()], SITE_RULES)).toEqual([expect.objectContaining({ action: "dropNode", nodeIndex: 0 })]);
  });
});
