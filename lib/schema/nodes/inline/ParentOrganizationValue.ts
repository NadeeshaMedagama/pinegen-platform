import { z } from "zod";
import { absoluteUrl, nonEmptyText } from "@/lib/schema/core/fields";
import { InlineValue } from "@/lib/schema/core/level-nodes/InlineValue";
import type { JsonLd } from "@/lib/schema/core/types";

export const parentOrganizationSchema = z.object({
  name: nonEmptyText,
  sameAs: absoluteUrl.optional(),
});

export type ParentOrganizationInput = z.infer<typeof parentOrganizationSchema>;

/** spec: Organization.parentOrganization · D7 (Ranga Technologies (Pvt) Ltd and its LinkedIn page) */
export class ParentOrganizationValue extends InlineValue<ParentOrganizationInput> {
  protected schemaType(): string {
    return "Organization";
  }

  protected inputSchema() {
    return parentOrganizationSchema;
  }

  protected properties(input: ParentOrganizationInput): JsonLd {
    return { name: input.name, sameAs: input.sameAs };
  }
}
