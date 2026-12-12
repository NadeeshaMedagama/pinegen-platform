/** @jest-environment node */
import {
  BANNED_PROPERTIES_EVERYWHERE,
  BANNED_TYPES,
  BARE_COUNTRY_CODES,
  FALLBACK_PERSON_NAME,
  bannedPropertiesFor,
} from "@/lib/schema/config/banned";

describe("lib/schema/config/banned.ts (spec: Removed or not planned · A2 rule 14)", () => {
  it("bans the types of D4 and the Service and WebApplication nodes", () => {
    expect([...BANNED_TYPES].sort()).toEqual(["HowTo", "HowToStep", "SearchAction", "Service", "SpeakableSpecification", "WebApplication"]);
  });

  it("bans the properties that need a genuine source we do not have", () => {
    expect([...BANNED_PROPERTIES_EVERYWHERE].sort()).toEqual(["aggregateRating", "areaServed", "eligibleRegion", "review", "subjectOf", "unitText"]);
  });

  it("knows the country codes that are not languages here (S3)", () => {
    expect([...BARE_COUNTRY_CODES].sort()).toEqual(["ae", "ca", "ph", "sa", "za"]);
  });

  it("knows the fallback Person", () => {
    expect(FALLBACK_PERSON_NAME).toBe("PineGen AI");
  });

  describe("bannedPropertiesFor", () => {
    const extra = (node: Record<string, unknown>) => bannedPropertiesFor(node).filter((property) => !BANNED_PROPERTIES_EVERYWHERE.includes(property));

    it.each([
      ["an Organization", { "@type": "Organization" }, ["inLanguage"]],
      ["a SoftwareApplication", { "@type": "SoftwareApplication" }, ["inLanguage"]],
      ["a WebSite", { "@type": "WebSite" }, ["potentialAction"]],
      ["a WebPage", { "@type": "WebPage", "@id": "https://x/p#webpage" }, ["publisher", "mainEntityOfPage"]],
      ["an AboutPage", { "@type": "AboutPage" }, ["publisher", "mainEntityOfPage"]],
      ["the FAQ hub page node", { "@type": "FAQPage", "@id": "https://x/p#webpage" }, ["publisher", "mainEntityOfPage"]],
      ["an FAQ section", { "@type": "FAQPage", "@id": "https://x/p#faq" }, ["url", "name", "about", "publisher"]],
      ["an Article", { "@type": "Article", "@id": "https://x/p#article" }, []],
      ["a BlogPosting", { "@type": "BlogPosting" }, []],
      ["a Person", { "@type": "Person" }, []],
    ])("%s", (_label, node, expected) => {
      expect(extra(node)).toEqual(expected);
    });

    it("always includes the properties banned everywhere", () => {
      expect(bannedPropertiesFor({ "@type": "Offer" })).toEqual(expect.arrayContaining([...BANNED_PROPERTIES_EVERYWHERE]));
    });
  });
});
