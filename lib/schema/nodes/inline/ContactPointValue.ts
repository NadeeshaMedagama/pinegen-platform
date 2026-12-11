import { z } from "zod";
import { absoluteUrl, emailAddress, nonEmptyText } from "@/lib/schema/core/fields";
import { InlineValue } from "@/lib/schema/core/level-nodes/InlineValue";
import type { JsonLd } from "@/lib/schema/core/types";

export const contactPointSchema = z.object({
  contactType: nonEmptyText,
  url: absoluteUrl,
  email: emailAddress.optional(),
  availableLanguage: nonEmptyText.optional(),
});

export type ContactPointInput = z.infer<typeof contactPointSchema>;

/** spec: Organization.contactPoint · D7 (customer support, url, email, availableLanguage "en") */
export class ContactPointValue extends InlineValue<ContactPointInput> {
  protected schemaType(): string {
    return "ContactPoint";
  }

  protected inputSchema() {
    return contactPointSchema;
  }

  protected properties(input: ContactPointInput): JsonLd {
    return {
      contactType: input.contactType,
      url: input.url,
      email: input.email,
      availableLanguage: input.availableLanguage,
    };
  }
}
