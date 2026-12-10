/** @jest-environment node */
import { LanguageTagCheck } from "@/lib/schema/pipeline/checks/LanguageTagCheck";
import { PAGE_URL, pageNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new LanguageTagCheck();

describe("LanguageTagCheck (A10: inLanguage is a valid tag · S3 · A9)", () => {
  it.each(["en", "en-GB", "en-US", "ar", "ar-SA", "tr", "fr-FR"])("passes %s", (tag) => {
    expect(runCheck(check, [pageNode({ inLanguage: tag })])).toEqual([]);
  });

  it.each(["ca", "sa", "ae", "za", "ph", "CA", "Sa"])("drops the bare country code %s (S3)", (code) => {
    expect(runCheck(check, [pageNode({ inLanguage: code })])).toEqual([
      expect.objectContaining({ action: "dropField", nodeIndex: 0, path: ["inLanguage"] }),
    ]);
  });

  it.each(["english", "en_GB", "e", "en-", ""])("drops the invalid tag %p", (tag) => {
    expect(runCheck(check, [pageNode({ inLanguage: tag })])).toHaveLength(1);
  });

  it("finds an inLanguage deep inside a node, with its path", () => {
    const faq = { "@type": "FAQPage", "@id": `${PAGE_URL}#faq`, mainEntity: [{ "@type": "Question", inLanguage: "ae" }] };
    expect(runCheck(check, [faq])).toEqual([expect.objectContaining({ path: ["mainEntity", 0, "inLanguage"] })]);
  });

  it("ignores a node without inLanguage", () => {
    expect(runCheck(check, [pageNode()])).toEqual([]);
  });
});
