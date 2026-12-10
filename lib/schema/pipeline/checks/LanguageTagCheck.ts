import { BARE_COUNTRY_CODES } from "@/lib/schema/config/banned";
import { walkObjects } from "@/lib/schema/core/graphWalk";
import { languageTag } from "@/lib/schema/core/fields";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * inLanguage is a valid language tag, never a bare country code (ca, sa, ae, za, ph).
 * spec: A10 "inLanguage is a valid tag from the map" (runtime: the tag is valid) · S3 · A9.
 */
export class LanguageTagCheck implements SchemaCheck {
  readonly name = "language-tag";

  run(graph: readonly JsonLd[]): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        const tag = object.inLanguage;
        if (typeof tag !== "string") return;
        if (languageTag.safeParse(tag).success && !BARE_COUNTRY_CODES.includes(tag.toLowerCase())) return;
        findings.push({
          check: this.name,
          action: "dropField",
          nodeIndex,
          path: [...path, "inLanguage"],
          message: `"${tag}" is not a valid language tag`,
        });
      });
    });
    return findings;
  }
}
