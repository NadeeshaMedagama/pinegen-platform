import { z } from "zod";
import { absoluteUrl, languageTag, nonEmptyText } from "@/lib/schema/core/fields";
import { SiteNode } from "@/lib/schema/core/level-nodes/SiteNode";
import type { JsonLd } from "@/lib/schema/core/types";

const webSiteSchema = z.object({
  name: nonEmptyText,
  url: absoluteUrl,
  inLanguage: languageTag,
  /** Off by default (D7): the builder only passes it when WEBSITE_ALTERNATE_NAME_ENABLED is true. */
  alternateName: nonEmptyText.optional(),
});

export type WebSiteInput = z.infer<typeof webSiteSchema>;

/**
 * The WebSite, printed once by the root layout.
 * spec: WebSite rows · D7 · D4 · @id https://www.pinegen.ai/#website. Never potentialAction (the search box is gone).
 */
export class WebSiteNode extends SiteNode<WebSiteInput> {
  protected schemaType(): string {
    return "WebSite";
  }

  id(): string {
    return this.ctx.ids.website();
  }

  protected inputSchema() {
    return webSiteSchema;
  }

  protected properties(input: WebSiteInput): JsonLd {
    return {
      name: input.name,
      alternateName: input.alternateName,
      url: input.url,
      publisher: { "@id": this.ctx.ids.organization() },
      inLanguage: input.inLanguage,
    };
  }
}
