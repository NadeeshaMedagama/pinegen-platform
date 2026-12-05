/**
 * Registry resolving each `TemplateId` (and `ArticleVariant`) to its concrete template class
 * (spec: A6.4 · A6.6 · D1 · D4).
 */
import { type ArticleVariant, isRecord, type TemplateId } from "@/lib/schema/core/types";
import type { SchemaServices } from "@/lib/schema/services/interfaces";
import type { BasePageTemplate } from "@/lib/schema/templates/BasePageTemplate";
import type { PageSchemaInput, TemplateDispatchKey } from "@/lib/schema/templates/PageSchemaInput";
import { AboutTemplate } from "@/lib/schema/templates/company/AboutTemplate";
import { InfoTemplate } from "@/lib/schema/templates/company/InfoTemplate";
import { AuthorTemplate } from "@/lib/schema/templates/content/AuthorTemplate";
import { BlogPostTemplate } from "@/lib/schema/templates/content/BlogPostTemplate";
import { CollectionTemplate } from "@/lib/schema/templates/content/CollectionTemplate";
import { GuideTemplate } from "@/lib/schema/templates/content/GuideTemplate";
import { FeaturesTemplate } from "@/lib/schema/templates/product/FeaturesTemplate";
import { HomeTemplate } from "@/lib/schema/templates/product/HomeTemplate";
import { PricingTemplate } from "@/lib/schema/templates/product/PricingTemplate";
import { ContactTemplate } from "@/lib/schema/templates/support/ContactTemplate";
import { FaqHubTemplate } from "@/lib/schema/templates/support/FaqHubTemplate";
import { UserManualTemplate } from "@/lib/schema/templates/support/UserManualTemplate";

export type AnyPageTemplate = BasePageTemplate<PageSchemaInput>;

export class TemplateRegistry {
  private readonly templates: Readonly<Record<TemplateDispatchKey, AnyPageTemplate>>;

  constructor(services: SchemaServices) {
    const blogPost = new BlogPostTemplate(services);
    this.templates = {
      home: new HomeTemplate(services) as unknown as AnyPageTemplate,
      features: new FeaturesTemplate(services) as unknown as AnyPageTemplate,
      pricing: new PricingTemplate(services) as unknown as AnyPageTemplate,
      faqHub: new FaqHubTemplate(services) as unknown as AnyPageTemplate,
      contact: new ContactTemplate(services) as unknown as AnyPageTemplate,
      userManual: new UserManualTemplate(services) as unknown as AnyPageTemplate,
      about: new AboutTemplate(services) as unknown as AnyPageTemplate,
      info: new InfoTemplate(services) as unknown as AnyPageTemplate,
      collection: new CollectionTemplate(services) as unknown as AnyPageTemplate,
      article: blogPost as unknown as AnyPageTemplate,
      "article:blogPost": blogPost as unknown as AnyPageTemplate,
      "article:guide": new GuideTemplate(services) as unknown as AnyPageTemplate,
      author: new AuthorTemplate(services) as unknown as AnyPageTemplate,
    };
  }

  /** Retrieve a template instance by `TemplateId` (and optional `ArticleVariant`). */
  get(templateId: TemplateId, variant?: ArticleVariant): AnyPageTemplate {
    if (templateId === "article" && variant) {
      return this.templates[`article:${variant}`];
    }
    return this.templates[templateId];
  }

  /** Inspect an unknown input value and return the matching template, or `null` if unknown. */
  resolve(rawInput: unknown): AnyPageTemplate | null {
    if (!isRecord(rawInput) || typeof rawInput.template !== "string") {
      return null;
    }

    if (rawInput.template === "article") {
      if (rawInput.variant === "blogPost" || rawInput.variant === "guide") {
        return this.templates[`article:${rawInput.variant}`];
      }
      return null;
    }

    const key = rawInput.template as TemplateDispatchKey;
    return Object.prototype.hasOwnProperty.call(this.templates, key)
      ? this.templates[key]
      : null;
  }

  /** Return all distinct concrete template instances registered in the platform. */
  all(): readonly AnyPageTemplate[] {
    return [
      this.templates.home,
      this.templates.features,
      this.templates.pricing,
      this.templates.faqHub,
      this.templates.contact,
      this.templates.userManual,
      this.templates.about,
      this.templates.info,
      this.templates.collection,
      this.templates["article:blogPost"],
      this.templates["article:guide"],
      this.templates.author,
    ];
  }
}
