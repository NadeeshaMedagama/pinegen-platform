import { typesOf, walkObjects } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

const PRICED_TYPES: readonly string[] = ["Offer", "AggregateOffer", "UnitPriceSpecification"];
const PRICE_PROPERTIES: readonly string[] = ["price", "lowPrice", "highPrice"];
const PLAIN_NUMBER = /^\d+(?:\.\d+)?$/;

/** The ISO 4217 codes this runtime knows; without Intl.supportedValuesOf only the shape is checked. */
const KNOWN_CURRENCIES: ReadonlySet<string> | undefined =
  typeof Intl.supportedValuesOf === "function" ? new Set(Intl.supportedValuesOf("currency")) : undefined;

function isCurrencyCode(value: unknown): boolean {
  if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value)) return false;
  return KNOWN_CURRENCIES === undefined || KNOWN_CURRENCIES.has(value);
}

function isCount(value: unknown, minimum: number): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= minimum;
}

/**
 * Prices are plain number strings, currencies are ISO 4217 codes, and counts and positions are integers.
 * spec: A10 "price is a plain number string; priceCurrency is ISO 4217" and "Offers: … offerCount, highPrice" (format)
 * · A8 formats · N16. A bad price or currency removes the whole Offer, AggregateOffer or UnitPriceSpecification.
 */
export class NumberFormatCheck implements SchemaCheck {
  readonly name = "number-format";

  run(graph: readonly JsonLd[]): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        const types = typesOf(object);
        const add = (action: "dropNode" | "dropField", at: typeof path, message: string) =>
          findings.push({ check: this.name, action, nodeIndex, path: at, message });
        if (types.some((type) => PRICED_TYPES.includes(type))) {
          const badPrice = PRICE_PROPERTIES.find((key) => object[key] !== undefined && !(typeof object[key] === "string" && PLAIN_NUMBER.test(object[key])));
          if (badPrice !== undefined) {
            add(path.length === 0 ? "dropNode" : "dropField", path, `${badPrice} must be a plain number string like "30" or "9.5"`);
          } else if (object.priceCurrency !== undefined && !isCurrencyCode(object.priceCurrency)) {
            add(path.length === 0 ? "dropNode" : "dropField", path, `priceCurrency "${String(object.priceCurrency)}" is not an ISO 4217 code`);
          }
        }
        for (const key of ["offerCount", "numberOfItems"]) {
          if (object[key] !== undefined && !isCount(object[key], 0)) add("dropField", [...path, key], `${key} must be an integer`);
        }
        if (types.includes("ListItem") && object.position !== undefined && !isCount(object.position, 1)) {
          add("dropField", [...path, "position"], "position must be an integer from 1");
        }
      });
    });
    return findings;
  }
}
