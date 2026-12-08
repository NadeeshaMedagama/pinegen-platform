/** @jest-environment node */
import { NumberFormatCheck } from "@/lib/schema/pipeline/checks/NumberFormatCheck";
import { PAGE_URL, pageNode, productNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new NumberFormatCheck();

const offer = (extra: Record<string, unknown> = {}) => ({ "@type": "Offer", name: "Pro", price: "30", priceCurrency: "GBP", ...extra });
const aggregate = (extra: Record<string, unknown> = {}) => ({
  "@type": "AggregateOffer",
  priceCurrency: "GBP",
  lowPrice: "0",
  highPrice: "75",
  offerCount: 2,
  offers: [offer()],
  ...extra,
});

describe("NumberFormatCheck (A10: price is a plain number string; priceCurrency is ISO 4217 · A8 formats · N16)", () => {
  it("passes a well-formed offer tree", () => {
    const spec = { "@type": "UnitPriceSpecification", price: "285", priceCurrency: "GBP", billingDuration: "P1Y", unitCode: "ANN" };
    expect(runCheck(check, [productNode({ offers: aggregate({ offers: [offer({ priceSpecification: [spec] })] }) })])).toEqual([]);
  });

  it.each(["€30", "30,5", "1,965", "30 GBP", "", "-5", ".5"])("drops an offer whose price is %p", (price) => {
    expect(runCheck(check, [productNode({ offers: aggregate({ offers: [offer({ price })] }) })])).toEqual([
      expect.objectContaining({ action: "dropField", path: ["offers", "offers", 0] }),
    ]);
  });

  it("drops a price that is a number instead of a string", () => {
    expect(runCheck(check, [productNode({ offers: aggregate({ offers: [offer({ price: 30 })] }) })])).toHaveLength(1);
  });

  it("drops the whole AggregateOffer when lowPrice or highPrice is badly formed", () => {
    expect(runCheck(check, [productNode({ offers: aggregate({ highPrice: "75.00 GBP" }) })])).toEqual([
      expect.objectContaining({ action: "dropField", path: ["offers"] }),
    ]);
  });

  it.each(["gbp", "£", "GB", "POUND", "ZZZ"])("drops an offer whose currency is %p", (currency) => {
    expect(runCheck(check, [productNode({ offers: aggregate({ offers: [offer({ priceCurrency: currency })] }) })])).toEqual([
      expect.objectContaining({ path: ["offers", "offers", 0] }),
    ]);
  });

  it.each(["USD", "GBP", "AED", "SAR", "TRY", "EUR"])("accepts the currency %s", (currency) => {
    expect(runCheck(check, [productNode({ offers: aggregate({ priceCurrency: currency, offers: [offer({ priceCurrency: currency })] }) })])).toEqual([]);
  });

  it("drops a UnitPriceSpecification with a bad price", () => {
    const spec = { "@type": "UnitPriceSpecification", price: "$285", priceCurrency: "GBP" };
    expect(runCheck(check, [productNode({ offers: aggregate({ offers: [offer({ priceSpecification: [spec] })] }) })])).toEqual([
      expect.objectContaining({ path: ["offers", "offers", 0, "priceSpecification", 0] }),
    ]);
  });

  it("drops an offerCount or numberOfItems that is not an integer", () => {
    expect(runCheck(check, [productNode({ offers: aggregate({ offerCount: 2.5 }) })])).toEqual([
      expect.objectContaining({ action: "dropField", path: ["offers", "offerCount"] }),
    ]);
    expect(runCheck(check, [{ "@type": "ItemList", "@id": `${PAGE_URL}#itemlist`, numberOfItems: "10" }])).toEqual([
      expect.objectContaining({ path: ["numberOfItems"] }),
    ]);
  });

  it("drops a ListItem position that is not a whole number from 1", () => {
    const list = { "@type": "BreadcrumbList", "@id": `${PAGE_URL}#breadcrumb`, itemListElement: [{ "@type": "ListItem", position: 0 }, { "@type": "ListItem", position: 2 }] };
    expect(runCheck(check, [list])).toEqual([expect.objectContaining({ path: ["itemListElement", 0, "position"] })]);
  });

  it("ignores a graph without prices", () => {
    expect(runCheck(check, [pageNode()])).toEqual([]);
  });
});
