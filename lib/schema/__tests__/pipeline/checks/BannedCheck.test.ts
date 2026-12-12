/** @jest-environment node */
import { BannedCheck } from "@/lib/schema/pipeline/checks/BannedCheck";
import { PAGE_URL, checkIds, pageNode, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new BannedCheck();
const findingsFor = (node: Record<string, unknown>) => runCheck(check, [node]);

describe("BannedCheck (A10: no banned types or properties · A2 rule 14 · D4)", () => {
  it("passes a clean graph", () => {
    expect(runCheck(check, [pageNode(), productNode()])).toEqual([]);
  });

  it.each(["SpeakableSpecification", "HowTo", "HowToStep", "SearchAction", "Service", "WebApplication"])(
    "drops a top-level %s node",
    (type) => {
      expect(findingsFor({ "@type": type, "@id": `${PAGE_URL}#x` })).toEqual([
        expect.objectContaining({ action: "dropNode", message: expect.stringContaining(type) }),
      ]);
    },
  );

  it("drops an embedded banned type from its parent", () => {
    const article = { "@type": "BlogPosting", "@id": `${PAGE_URL}#article`, speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1"] } };
    expect(findingsFor(article)).toEqual([expect.objectContaining({ action: "dropField", path: ["speakable"] })]);
  });

  it.each(["aggregateRating", "review", "eligibleRegion", "areaServed", "unitText", "subjectOf"])("drops the property %s anywhere", (property) => {
    const offer = { "@type": "Offer", name: "Pro", [property]: "x" };
    expect(findingsFor(productNode({ offers: offer }))).toEqual([expect.objectContaining({ action: "dropField", path: ["offers", property] })]);
  });

  it("drops inLanguage from the Organization and from the product", () => {
    expect(findingsFor({ "@type": "Organization", "@id": checkIds.organization(), inLanguage: "en" })).toEqual([
      expect.objectContaining({ path: ["inLanguage"] }),
    ]);
    expect(findingsFor(productNode({ inLanguage: "en" }))).toEqual([expect.objectContaining({ path: ["inLanguage"] })]);
  });

  it("drops potentialAction from the WebSite, and the SearchAction inside it", () => {
    const site = { "@type": "WebSite", "@id": checkIds.website(), potentialAction: { "@type": "SearchAction", target: "x" } };
    expect(findingsFor(site).map((finding) => finding.path)).toEqual([["potentialAction"], ["potentialAction"]]);
  });

  it("drops publisher and mainEntityOfPage from a page node", () => {
    const findings = findingsFor(pageNode({ publisher: { "@id": checkIds.organization() }, mainEntityOfPage: { "@id": PAGE_URL } }));
    expect(findings.map((finding) => finding.path)).toEqual([["publisher"], ["mainEntityOfPage"]]);
  });

  it("allows publisher and mainEntityOfPage on an Article", () => {
    const article = {
      "@type": "BlogPosting",
      "@id": `${PAGE_URL}#article`,
      publisher: { "@id": checkIds.organization() },
      mainEntityOfPage: { "@id": `${PAGE_URL}#webpage` },
    };
    expect(findingsFor(article)).toEqual([]);
  });

  it("drops url, name, about and publisher from an FAQ section, but not from the FAQ hub page node", () => {
    const section = { "@type": "FAQPage", "@id": `${PAGE_URL}#faq`, url: PAGE_URL, name: "FAQ", about: {}, publisher: {} };
    expect(findingsFor(section).map((finding) => finding.path[0])).toEqual(["url", "name", "about", "publisher"]);
    const hub = { "@type": "FAQPage", "@id": `${PAGE_URL}#webpage`, url: PAGE_URL, name: "FAQ" };
    expect(findingsFor(hub)).toEqual([]);
  });

  it("drops the fallback Person named PineGen AI, top-level or embedded", () => {
    const person = { "@type": "Person", "@id": `${PAGE_URL}#person`, name: "PineGen AI" };
    expect(findingsFor(person)).toEqual([expect.objectContaining({ action: "dropNode" })]);
    expect(findingsFor({ "@type": "BlogPosting", "@id": `${PAGE_URL}#article`, author: { "@type": "Person", name: "pinegen ai" } })).toEqual([
      expect.objectContaining({ action: "dropField", path: ["author"] }),
    ]);
  });

  it("allows a real author Person", () => {
    expect(findingsFor({ "@type": "Person", "@id": `${PAGE_URL}#person`, name: "Jane Doe" })).toEqual([]);
  });
});
