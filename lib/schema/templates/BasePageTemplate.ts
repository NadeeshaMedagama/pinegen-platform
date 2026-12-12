/**
 * Root abstract template T0 for every page graph in the schema platform (spec: A6.4 · A6.6 · A12).
 *
 * Implements the template-method pipeline:
 * 1. Validate raw input with Zod `safeParse` (never throws in render paths).
 * 2. Validate & normalize the page's canonical URL.
 * 3. Resolve consistent `inLanguage` (D5 / A9).
 * 4. Ask the subclass for its level 1–5 nodes (`buildNodes`).
 * 5. Link nodes into an `@graph` (`GraphLinker`) and validate (`SchemaValidator`).
 */
import { getRegionPath, type RegionCode } from "@/config/regions";
import { resolveBreadcrumbLabels } from "@/lib/schema/config/breadcrumbs";
import { isNoIndexRobots, isNonSelfCanonical } from "@/lib/schema/core/robots";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { PageNodeInput } from "@/lib/schema/core/level-nodes/PageNode";
import type { IdRef, JsonLdDocument, NodeLike, TemplateCategory, TemplateId } from "@/lib/schema/core/types";
import { buildUniqueQuestionIdKeys } from "@/lib/schema/ids";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { BreadcrumbListNode } from "@/lib/schema/nodes/level2-parts/BreadcrumbListNode";
import { FaqSectionNode } from "@/lib/schema/nodes/level2-parts/FaqSectionNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import type { TemplateRules } from "@/lib/schema/pipeline/rules";
import type { SchemaServices } from "@/lib/schema/services/interfaces";
import {
  type PageFaqInput,
  type PageSchemaInput,
  parseTemplateInput,
} from "@/lib/schema/templates/PageSchemaInput";

export interface BreadcrumbCrumb {
  readonly name: string;
  readonly url: string;
}

export interface TemplateBuildContext {
  readonly canonicalUrl: string;
  readonly inLanguage: string;
  readonly nodeContext: NodeContext;
}

export abstract class BasePageTemplate<TInput extends PageSchemaInput> {
  abstract readonly templateId: TemplateId;
  abstract readonly category: TemplateCategory;

  constructor(protected readonly services: SchemaServices) {}

  /** Build, link and validate the `@graph` document for a page input, returning `null` on invalid data. */
  async build(rawInput: unknown): Promise<JsonLdDocument | null> {
    const parsed = parseTemplateInput<TInput>(this.templateId, rawInput);
    if (!parsed.success) {
      this.services.logger.warn("template input failed schema validation; page graph dropped", {
        template: this.templateId,
        issues: "issues" in parsed ? parsed.issues : [],
      });
      return null;
    }

    if (!("data" in parsed)) {
      return null;
    }

    const input = parsed.data;
    if (isNoIndexRobots(input.page.robots)) {
      this.services.logger.warn("page robots is noindex; page graph suppressed", {
        template: input.template,
        canonicalUrl: input.page.canonicalUrl,
      });
      return null;
    }

    const canonicalUrl = this.services.canonicalUrl.validate(input.page.canonicalUrl, {
      template: input.template,
    });
    if (!canonicalUrl) {
      return null;
    }

    if (
      isNonSelfCanonical(
        canonicalUrl,
        input.page.pageUrl,
        this.services.ids.root,
      )
    ) {
      this.services.logger.warn(
        "canonicalUrl points to another URL; page graph suppressed",
        {
          template: input.template,
          canonicalUrl,
        },
      );
      return null;
    }

    const inLanguage = this.services.language.contentLanguage(
      input.page.region,
      input.template,
      input.page.servedLocale,
    );

    const nodeContext: NodeContext = {
      ids: this.services.ids,
      logger: this.services.logger,
      canonicalUrl,
      template: input.template,
    };

    const nodes = await this.buildNodes(input, {
      canonicalUrl,
      inLanguage,
      nodeContext,
    });
    const presentNodes = nodes.filter((node): node is NodeLike => node !== null);

    const linked = new GraphLinker(this.services.logger).link(presentNodes, {
      canonicalUrl,
      template: input.template,
    });

    const rules = this.buildValidatorRules(canonicalUrl);
    return new SchemaValidator(this.services.logger, this.services.ids).check(linked, rules);
  }

  /** Build the page's level 1–5 schema nodes in desired `@graph` order. */
  protected abstract buildNodes(
    input: TInput,
    buildContext: TemplateBuildContext,
  ): Promise<readonly (NodeLike | null)[]>;

  /** Allowed L1 page `@type` values for `AllowedTypesCheck`. */
  protected abstract allowedPageTypes(): readonly string[];

  /** Allowed L2 part `@type` values (excluding `SoftwareApplication`) for `AllowedTypesCheck`. */
  protected abstract allowedPartTypes(): readonly string[];

  /** Whether this template is allowed to emit `SoftwareApplication` (`Home`, `Features`, `Pricing`). */
  protected allowsProduct(): boolean {
    return false;
  }

  /** Whether this template is allowed to emit `offers` on `SoftwareApplication` (`Home`, `Pricing`). */
  protected allowsOffers(): boolean {
    return false;
  }

  /** Regional or global home breadcrumb anchor (spec: A6.4 · S2 · regional pages start at /{region}). */
  protected homeBreadcrumb(region: RegionCode, label = "Home"): BreadcrumbCrumb {
    const homePath = region === "global" ? "/" : getRegionPath(region, "/");
    return {
      name: label,
      url: this.services.ids.absolute(homePath),
    };
  }

  /** Build the `{canonical}#breadcrumb` node starting from the region's home crumb (spec: A6.4 · S22 · v8). */
  protected buildBreadcrumbList(
    nodeContext: NodeContext,
    region: RegionCode,
    trail: readonly BreadcrumbCrumb[],
    homeLabel?: string,
    inLanguage?: string,
  ): BreadcrumbListNode | null {
    const resolvedHomeLabel =
      homeLabel ?? resolveBreadcrumbLabels(region, inLanguage).home;
    const fullTrail = [this.homeBreadcrumb(region, resolvedHomeLabel), ...trail];
    const items = fullTrail.map(
      (crumb, index) =>
        new BreadcrumbItemNode(nodeContext, {
          position: index + 1,
          name: crumb.name,
          item: crumb.url,
        }),
    );
    return new BreadcrumbListNode(nodeContext, { items });
  }

  /** Build the `{canonical}#faq` node when the page owns and renders FAQ items (spec: D3 · S25 · v8). */
  protected buildFaqSection(
    nodeContext: NodeContext,
    canonicalUrl: string,
    inLanguage: string,
    faq?: PageFaqInput,
  ): FaqSectionNode | null {
    if (!faq) {
      return null;
    }
    if ("ownsFaq" in faq && faq.ownsFaq === false) {
      return null;
    }

    const normalized = this.services.faq.normalizeItems(faq.items);
    if (normalized.length === 0) {
      return null;
    }

    const idKeys = buildUniqueQuestionIdKeys(normalized);
    const questions = normalized.map(
      (item, index) =>
        new QuestionNode(nodeContext, {
          n: idKeys[index],
          name: item.question,
          acceptedAnswer: new AnswerNode(nodeContext, { text: item.answer }),
        }),
    );

    return new FaqSectionNode(nodeContext, {
      inLanguage,
      questions,
    });
  }

  /** Common L1 `PageNodeInput` fields shared across every template (spec: A6.4 · PageNode). */
  protected buildPageShellInput(
    input: TInput,
    options: {
      readonly inLanguage: string;
      readonly hasBreadcrumb: boolean;
      readonly about?: IdRef;
      readonly mainEntity?: IdRef;
      readonly hasPart?: IdRef;
    },
  ): PageNodeInput {
    return {
      name: input.page.title,
      description: input.page.description,
      inLanguage: options.inLanguage,
      hasBreadcrumb: options.hasBreadcrumb,
      primaryImage: this.services.image.ogImage(input.page.ogImage),
      dateModified: input.page.dateModified,
      about: options.about,
      mainEntity: options.mainEntity,
      hasPart: options.hasPart,
    };
  }

  private buildValidatorRules(canonicalUrl: string): TemplateRules {
    return {
      kind: "page",
      templateId: this.templateId,
      canonicalUrl,
      pageTypes: this.allowedPageTypes(),
      partTypes: this.allowedPartTypes(),
      allowsProduct: this.allowsProduct(),
      allowsOffers: this.allowsOffers(),
    };
  }
}
