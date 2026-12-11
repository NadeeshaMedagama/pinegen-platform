import { z } from "zod";
import { absoluteUrl, nonEmptyText, positiveInt } from "@/lib/schema/core/fields";
import { toPlainText } from "@/lib/schema/core/plainText";
import type { JsonLd } from "@/lib/schema/core/types";
import { ListItemNode } from "@/lib/schema/nodes/level3-children/ListItemNode";

const featureListItemSchema = z.object({
  position: positiveInt,
  name: nonEmptyText,
  url: absoluteUrl,
  description: z.string().transform((value) => toPlainText(value)).optional(),
});

export type FeatureListItemInput = z.infer<typeof featureListItemSchema>;

/**
 * One visible feature section in the features ItemList.
 * spec: ListItem rows (features) · D10 · N2. name is the section title, url is {canonical}#{section id},
 * description the first sentence of the section body (FeaturesService decides which text it is).
 */
export class FeatureListItemNode extends ListItemNode<FeatureListItemInput> {
  protected inputSchema() {
    return featureListItemSchema;
  }

  protected properties(input: FeatureListItemInput): JsonLd {
    return { position: input.position, name: input.name, url: input.url, description: input.description };
  }
}
