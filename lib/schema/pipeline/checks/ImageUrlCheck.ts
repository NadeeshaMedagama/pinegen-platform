import { absoluteUrl } from "@/lib/schema/core/fields";
import { typesOf, walkObjects } from "@/lib/schema/core/graphWalk";
import type { JsonLd } from "@/lib/schema/core/types";
import type { CheckFinding, SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";

const ARTICLE_TYPES: readonly string[] = ["BlogPosting", "Article"];

/**
 * Every image URL is absolute: an ImageObject's url, and an article's image.
 * spec: A10 "Posts: headline = H1; image is absolute or absent" (runtime: absolute) · S8 · N15.
 */
export class ImageUrlCheck implements SchemaCheck {
  readonly name = "image-url";

  run(graph: readonly JsonLd[]): CheckFinding[] {
    const findings: CheckFinding[] = [];
    graph.forEach((node, nodeIndex) => {
      walkObjects(node, (object, path) => {
        const types = typesOf(object);
        if (types.includes("ImageObject") && !isAbsolute(object.url)) {
          findings.push({
            check: this.name,
            action: path.length === 0 ? "dropNode" : "dropField",
            nodeIndex,
            path,
            message: "an ImageObject needs an absolute url",
          });
        }
        if (types.some((type) => ARTICLE_TYPES.includes(type)) && typeof object.image === "string" && !isAbsolute(object.image)) {
          findings.push({
            check: this.name,
            action: "dropField",
            nodeIndex,
            path: [...path, "image"],
            message: `the article image "${object.image}" is not an absolute URL`,
          });
        }
      });
    });
    return findings;
  }
}

function isAbsolute(value: unknown): boolean {
  return typeof value === "string" && absoluteUrl.safeParse(value).success;
}
