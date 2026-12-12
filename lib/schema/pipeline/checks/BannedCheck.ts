import { BANNED_TYPES, FALLBACK_PERSON_NAME, bannedPropertiesFor } from "@/lib/schema/config/banned";
import { typesOf, walkObjects } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

/**
 * No banned types or properties anywhere in the graph, and no fallback Person.
 * spec: A10 "No banned types or properties" · A2 rule 14 · D4 · "Removed or not planned".
 */
export class BannedCheck implements SchemaCheck {
  readonly name = "banned";

  run(graph: readonly JsonLd[]): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        const removeObject = (message: string) =>
          findings.push({ check: this.name, action: path.length === 0 ? "dropNode" : "dropField", nodeIndex, path, message });
        const types = typesOf(object);
        const bannedType = types.find((type) => BANNED_TYPES.includes(type));
        if (bannedType !== undefined) return removeObject(`the type ${bannedType} is banned`);
        if (types.includes("Person") && isFallbackPerson(object)) return removeObject("the fallback Person is banned");
        for (const property of bannedPropertiesFor(object)) {
          if (property in object) {
            findings.push({
              check: this.name,
              action: "dropField",
              nodeIndex,
              path: [...path, property],
              message: `the property ${property} is banned on ${types[0] ?? "this node"}`,
            });
          }
        }
      });
    });
    return findings;
  }
}

function isFallbackPerson(object: JsonLd): boolean {
  return typeof object.name === "string" && object.name.trim().toLowerCase() === FALLBACK_PERSON_NAME.toLowerCase();
}
