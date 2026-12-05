/** @jest-environment node */
import { createInMemoryLogger } from "@/lib/schema/core/logger";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import { PAGE_URL, SITE_RULES, breadcrumbNode, checkIds, pageNode, pageRules, productNode } from "@/lib/schema/testing/checkKit";

function setup(checks?: readonly SchemaCheck[]) {
  const logger = createInMemoryLogger();
  return { logger, validator: new SchemaValidator(logger, checkIds, checks) };
}

const organization = { "@type": "Organization", "@id": checkIds.organization(), name: "PineGen AI" };
const webSite = { "@type": "WebSite", "@id": checkIds.website(), name: "PineGen AI", publisher: { "@id": checkIds.organization() } };

describe("SchemaValidator (A6.6 step 4)", () => {
  it("wraps a valid page graph with @context and changes nothing", () => {
    const { validator, logger } = setup();
    const graph = [pageNode({ breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` }, mainEntity: { "@id": checkIds.product() } }), breadcrumbNode(), productNode()];
    expect(validator.check(graph, pageRules())).toEqual({ "@context": "https://schema.org", "@graph": graph });
    expect(logger.entries).toEqual([]);
  });

  it("does not change the graph it is given", () => {
    const { validator } = setup();
    const graph: JsonLd[] = [pageNode({ inLanguage: "ca" }), organization];
    const before = JSON.stringify(graph);
    validator.check(graph, pageRules());
    expect(JSON.stringify(graph)).toBe(before);
  });

  it("drops a failing node, keeps the rest, and logs the template, the canonical URL and the check", () => {
    const { validator, logger } = setup();
    const result = validator.check([pageNode(), organization], pageRules());
    expect(result?.["@graph"]).toEqual([pageNode()]);
    const entry = logger.find("error", "node dropped");
    expect(entry?.context).toMatchObject({ template: "pricing", canonicalUrl: PAGE_URL, check: "site-nodes" });
  });

  it("drops a failing field and keeps its node", () => {
    const { validator, logger } = setup();
    const result = validator.check([pageNode({ inLanguage: "ca" })], pageRules());
    expect(result?.["@graph"]).toEqual([pageNode()]);
    expect(logger.find("warn", "field dropped")?.context).toMatchObject({ field: "inLanguage", check: "language-tag" });
  });

  it("removes a reference that is left dangling after a node is dropped (second pass)", () => {
    const { validator } = setup();
    const wrongTrail = breadcrumbNode({
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: "https://www.pinegen.ai/uk" }],
    });
    const page = pageNode({ breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` } });
    expect(validator.check([page, wrongTrail], pageRules())?.["@graph"]).toEqual([pageNode()]);
  });

  it("drops an array item by its path and keeps the other items", () => {
    const { validator } = setup();
    const page = pageNode({ mainEntity: [{ "@id": `${PAGE_URL}#missing` }, { "@id": checkIds.product() }] });
    expect(validator.check([page], pageRules())?.["@graph"]).toEqual([pageNode({ mainEntity: [{ "@id": checkIds.product() }] })]);
  });

  it("removes a property that is empty after its content was dropped", () => {
    const { validator } = setup();
    const offers = { "@type": "AggregateOffer", priceCurrency: "GBP", lowPrice: "0", highPrice: "30", offerCount: 1, offers: [{ "@type": "Offer", name: "Pro", price: "£30", priceCurrency: "GBP" }] };
    const result = validator.check([pageNode(), productNode({ offers })], pageRules());
    expect((result?.["@graph"][1] as JsonLd).offers).toMatchObject({ offerCount: 1 });
    expect(((result?.["@graph"][1] as JsonLd).offers as JsonLd).offers).toBeUndefined();
  });

  it("returns null when the page node fails: there is no page graph at all", () => {
    const { validator, logger } = setup();
    const wrongRegion = pageNode({ "@id": "https://www.pinegen.ai/pricing#webpage", url: "https://www.pinegen.ai/pricing" });
    expect(validator.check([wrongRegion, breadcrumbNode()], pageRules())).toBeNull();
    expect(logger.find("error", "no page graph")).toBeDefined();
  });

  it("returns null when the graph has no page node", () => {
    const { validator } = setup();
    expect(validator.check([breadcrumbNode()], pageRules())).toBeNull();
    expect(validator.check([], pageRules())).toBeNull();
  });

  it("keeps a partial root script and says what is missing", () => {
    const { validator, logger } = setup();
    const result = validator.check([webSite], SITE_RULES);
    expect(result?.["@graph"]).toEqual([{ "@type": "WebSite", "@id": checkIds.website(), name: "PineGen AI" }]);
    expect(logger.find("error", "no Organization")).toBeDefined();
  });

  it("passes a complete root script", () => {
    const { validator, logger } = setup();
    expect(validator.check([organization, webSite], SITE_RULES)?.["@graph"]).toEqual([organization, webSite]);
    expect(logger.entries).toEqual([]);
  });

  it("logs a report-only finding once, and does not loop on it", () => {
    let calls = 0;
    const report: SchemaCheck = {
      name: "report-only",
      run: (): CheckFinding[] => {
        calls += 1;
        return [{ check: "report-only", action: "report", nodeIndex: -1, path: [], message: "just a note" }];
      },
    };
    const { validator, logger } = setup([report]);
    validator.check([pageNode()], pageRules());
    expect(calls).toBe(1);
    expect(logger.entries.filter((entry) => entry.message.includes("just a note"))).toHaveLength(1);
  });

  it("never throws, even for a graph that is not made of objects", () => {
    const { validator, logger } = setup();
    expect(() => validator.check([null as unknown as JsonLd], pageRules())).not.toThrow();
    expect(validator.check([null as unknown as JsonLd], pageRules())).toBeNull();
    expect(logger.entries.length).toBeGreaterThan(0);
  });

  it("is idempotent: checking a checked graph changes nothing", () => {
    const { validator } = setup();
    const first = validator.check([pageNode({ inLanguage: "ca" }), organization, breadcrumbNode()], pageRules());
    expect(first).not.toBeNull();
    expect(validator.check(first?.["@graph"] ?? [], pageRules())).toEqual(first);
  });
});
