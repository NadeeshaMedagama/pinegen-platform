/**
 * SchemaPlatform facade (spec: A6.1 · A6.6 · A12).
 *
 * Single entry point used by `app/layout.tsx` (`buildSiteGraph`) and `PageSchema`
 * (`buildPageGraph`). Coordinates `TemplateRegistry`, `GraphLinker`, and `SchemaValidator`
 * using dependency-injected `SchemaServices`.
 */
import { buildWebSiteInput } from "@/lib/schema/config/brand";
import { buildOrganizationInput } from "@/lib/schema/config/organization";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import { isRecord, type JsonLdDocument } from "@/lib/schema/core/types";
import { OrganizationNode } from "@/lib/schema/nodes/level0-site/OrganizationNode";
import { WebSiteNode } from "@/lib/schema/nodes/level0-site/WebSiteNode";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import { createSchemaServices } from "@/lib/schema/services/createSchemaServices";
import type { SchemaServices } from "@/lib/schema/services/interfaces";
import { TemplateRegistry } from "@/lib/schema/templates/TemplateRegistry";

export class SchemaPlatform {
  readonly registry: TemplateRegistry;

  constructor(readonly services: SchemaServices) {
    this.registry = new TemplateRegistry(services);
  }

  /** Build, link and validate the root-layout `@graph` (`Organization` + `WebSite`) (spec: A6.2 · A13). */
  buildSiteGraph(): JsonLdDocument | null {
    try {
      const ctx: NodeContext = {
        ids: this.services.ids,
        logger: this.services.logger,
        template: "site",
      };

      const org = new OrganizationNode(ctx, buildOrganizationInput(this.services.ids));
      const website = new WebSiteNode(ctx, buildWebSiteInput(this.services.ids));

      const linked = new GraphLinker(this.services.logger).link([org, website], {
        template: "site",
      });

      return new SchemaValidator(this.services.logger, this.services.ids).check(linked, {
        kind: "site",
      });
    } catch (error: unknown) {
      this.services.logger.warn("unexpected error while building site graph; dropped cleanly", {
        template: "site",
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }

  /** Build, link and validate the page-specific `@graph` document for any template input (spec: A6.7). */
  async buildPageGraph(input: unknown): Promise<JsonLdDocument | null> {
    try {
      const template = this.registry.resolve(input);
      if (!template) {
        const templateName =
          isRecord(input) && typeof input.template === "string" ? input.template : "unknown";
        const canonicalUrl =
          isRecord(input) && isRecord(input.page) && typeof input.page.canonicalUrl === "string"
            ? input.page.canonicalUrl
            : undefined;
        this.services.logger.warn("unknown or malformed template input; page graph dropped", {
          template: templateName,
          canonicalUrl,
        });
        return null;
      }

      return await template.build(input);
    } catch (error: unknown) {
      const templateName =
        isRecord(input) && typeof input.template === "string" ? input.template : "unknown";
      this.services.logger.warn("unexpected error while building page graph; dropped cleanly", {
        template: templateName,
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
  }
}

/** Construct a `SchemaPlatform` instance wired to live services (or test doubles when passed). */
export function getSchemaPlatform(services: SchemaServices = createSchemaServices()): SchemaPlatform {
  return new SchemaPlatform(services);
}
