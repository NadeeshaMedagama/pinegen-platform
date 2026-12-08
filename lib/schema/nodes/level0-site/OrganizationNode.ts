import { z } from "zod";
import { absoluteUrl, emailAddress, nonEmptyText } from "@/lib/schema/core/fields";
import { SiteNode } from "@/lib/schema/core/level-nodes/SiteNode";
import type { JsonLd } from "@/lib/schema/core/types";
import { ContactPointValue, contactPointSchema } from "@/lib/schema/nodes/inline/ContactPointValue";
import { ImageObjectValue, imageObjectSchema } from "@/lib/schema/nodes/inline/ImageObjectValue";
import { ParentOrganizationValue, parentOrganizationSchema } from "@/lib/schema/nodes/inline/ParentOrganizationValue";

const organizationSchema = z.object({
  name: nonEmptyText,
  url: absoluteUrl,
  logo: imageObjectSchema.optional(),
  /** One sentence the SEO owner provides (D7, P0-12). Left out until then. */
  description: nonEmptyText.optional(),
  email: emailAddress.optional(),
  sameAs: z.array(absoluteUrl).min(1).optional(),
  contactPoint: contactPointSchema.optional(),
  parentOrganization: parentOrganizationSchema.optional(),
});

export type OrganizationInput = z.infer<typeof organizationSchema>;

/**
 * The site Organization, printed once by the root layout. Page graphs only reference it.
 * spec: Organization rows · D7 · S15 · @id {site}/#organization (A5: root layout, S14 to S16). Never inLanguage.
 */
export class OrganizationNode extends SiteNode<OrganizationInput> {
  protected schemaType(): string {
    return "Organization";
  }

  id(): string {
    return this.ctx.ids.organization();
  }

  protected inputSchema() {
    return organizationSchema;
  }

  protected properties(input: OrganizationInput): JsonLd {
    return {
      name: input.name,
      url: input.url,
      logo: input.logo ? new ImageObjectValue(this.ctx, input.logo) : undefined,
      description: input.description,
      email: input.email,
      sameAs: input.sameAs,
      contactPoint: input.contactPoint ? new ContactPointValue(this.ctx, input.contactPoint) : undefined,
      parentOrganization: input.parentOrganization
        ? new ParentOrganizationValue(this.ctx, input.parentOrganization)
        : undefined,
    };
  }
}
