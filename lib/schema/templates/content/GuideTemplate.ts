/**
 * Deep guide template (`/learn-in-depth/{guide}`) (spec: A6.4 · A6.6 · D4 · D16 · R3).
 *
 * Emits `Article` (`isPartOf -> #website`, never `/resources`), 2-level breadcrumb (`Home > Guide`),
 * and optional guide FAQ.
 */
import type { BreadcrumbCrumb } from "@/lib/schema/templates/BasePageTemplate";
import type { ArticlePageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";
import { ArticleTemplate } from "@/lib/schema/templates/content/ArticleTemplate";

export class GuideTemplate extends ArticleTemplate {
  readonly variant = "guide" as const;

  protected override buildArticleBreadcrumbs(
    input: ArticlePageSchemaInput,
    canonicalUrl: string,
  ): readonly BreadcrumbCrumb[] {
    return [{ name: input.headline, url: canonicalUrl }];
  }

  protected override resolveCategoryPageUrl(): string | undefined {
    return undefined;
  }
}
