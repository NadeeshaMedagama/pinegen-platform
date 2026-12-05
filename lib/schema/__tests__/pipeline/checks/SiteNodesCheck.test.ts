/** @jest-environment node */
import { SiteNodesCheck } from "@/lib/schema/pipeline/checks/SiteNodesCheck";
import { PAGE_URL, SITE_RULES, checkIds, pageNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new SiteNodesCheck();
const organization = { "@type": "Organization", "@id": checkIds.organization(), name: "PineGen AI" };
const webSite = { "@type": "WebSite", "@id": checkIds.website(), name: "PineGen AI" };

describe("SiteNodesCheck (A10: no Organization or WebSite in page graphs; one of each in the root script)", () => {
  describe("in a page graph", () => {
    it("passes a graph without them", () => {
      expect(runCheck(check, [pageNode()])).toEqual([]);
    });

    it("drops a copy of the Organization", () => {
      expect(runCheck(check, [pageNode(), organization])).toEqual([expect.objectContaining({ action: "dropNode", nodeIndex: 1 })]);
    });

    it("drops a copy of the WebSite", () => {
      expect(runCheck(check, [webSite, pageNode()])).toEqual([expect.objectContaining({ action: "dropNode", nodeIndex: 0 })]);
    });

    it("allows the Organization of an author page (another @id)", () => {
      const authorOrganization = { "@type": "Organization", "@id": `${PAGE_URL}#organization`, name: "Ranga Technologies" };
      expect(runCheck(check, [pageNode(), authorOrganization])).toEqual([]);
    });
  });

  describe("in the root script", () => {
    it("passes exactly one Organization and one WebSite", () => {
      expect(runCheck(check, [organization, webSite], SITE_RULES)).toEqual([]);
    });

    it("reports a missing Organization", () => {
      expect(runCheck(check, [webSite], SITE_RULES)).toEqual([
        expect.objectContaining({ action: "report", nodeIndex: -1, message: expect.stringContaining("no Organization") }),
      ]);
    });

    it("reports a missing WebSite", () => {
      expect(runCheck(check, [organization], SITE_RULES)).toEqual([
        expect.objectContaining({ action: "report", message: expect.stringContaining("no WebSite") }),
      ]);
    });

    it("drops a second WebSite and keeps the first", () => {
      expect(runCheck(check, [organization, webSite, webSite], SITE_RULES)).toEqual([
        expect.objectContaining({ action: "dropNode", nodeIndex: 2 }),
      ]);
    });
  });
});
