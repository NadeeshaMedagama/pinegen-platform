import { z } from "zod";
import { absoluteUrl, nonEmptyText } from "@/lib/schema/core/fields";
import { PagePartNode } from "@/lib/schema/core/level-nodes/PagePartNode";
import type { JsonLd } from "@/lib/schema/core/types";

const authorOrganizationSchema = z.object({
  /** The author page's URL. */
  pageUrl: absoluteUrl,
  name: nonEmptyText,
});

export type AuthorOrganizationInput = z.infer<typeof authorOrganizationSchema>;

/**
 * An author page whose Strapi author is an Organization (D8). Never guessed from the name.
 * spec: Article.author rule · @id {author page}#organization, name, url
 */
export class AuthorOrganizationNode extends PagePartNode<AuthorOrganizationInput> {
  protected requiresCanonical(): boolean {
    return false;
  }

  protected schemaType(): string {
    return "Organization";
  }

  id(): string | undefined {
    const pageUrl = (this.input as { pageUrl?: unknown }).pageUrl;
    return typeof pageUrl === "string" && absoluteUrl.safeParse(pageUrl).success
      ? this.ctx.ids.authorOrganization(pageUrl)
      : undefined;
  }

  protected inputSchema() {
    return authorOrganizationSchema;
  }

  protected properties(input: AuthorOrganizationInput): JsonLd {
    return { name: input.name, url: input.pageUrl };
  }
}
