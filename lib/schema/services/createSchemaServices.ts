/**
 * `createSchemaServices()`: wires every real service implementation together with shared `SchemaIds`,
 * `SchemaLogger`, `GraphLinker`, and `SchemaValidator` (spec: A6.5 Services).
 */
import getConfig from "@/app/utils/config";
import {
  ServerSchemaLogger,
  type SchemaLogger,
} from "@/lib/schema/core/logger";
import { SchemaIds } from "@/lib/schema/ids";
import { GraphLinker } from "@/lib/schema/pipeline/GraphLinker";
import { SchemaValidator } from "@/lib/schema/pipeline/SchemaValidator";
import { AuthorService } from "@/lib/schema/services/AuthorService";
import { CanonicalUrlService } from "@/lib/schema/services/CanonicalUrlService";
import { ContentService } from "@/lib/schema/services/ContentService";
import { CurrencyContextService } from "@/lib/schema/services/CurrencyContextService";
import { ExchangeRateService } from "@/lib/schema/services/ExchangeRateService";
import { FaqService } from "@/lib/schema/services/FaqService";
import { FeaturesService } from "@/lib/schema/services/FeaturesService";
import { ImageService } from "@/lib/schema/services/ImageService";
import type { SchemaServices } from "@/lib/schema/services/interfaces";
import { LanguageService } from "@/lib/schema/services/LanguageService";
import { ManualService } from "@/lib/schema/services/ManualService";
import { PlanCatalogService } from "@/lib/schema/services/PlanCatalogService";
import { PriceCalculator } from "@/lib/schema/services/PriceCalculator";
import { PricingDataService } from "@/lib/schema/services/PricingDataService";

export interface CreateSchemaServicesOptions {
  readonly siteOrigin?: string;
  readonly strapiBaseUrl?: string;
  readonly logger?: SchemaLogger;
  readonly overrides?: Partial<SchemaServices>;
}

/**
 * Instantiate the default server-side service container for the schema platform
 * (spec: A6.5 `createSchemaServices()`).
 */
export function createSchemaServices(
  options: CreateSchemaServicesOptions = {},
): SchemaServices {
  const config = getConfig();
  const siteOrigin = options.siteOrigin ?? config.MAIN_DOMAIN;
  const strapiBaseUrl = options.strapiBaseUrl ?? config.STRAPI_URL;
  const logger = options.logger ?? new ServerSchemaLogger();
  const ids = options.overrides?.ids ?? new SchemaIds(siteOrigin);

  const canonicalUrl =
    options.overrides?.canonicalUrl ??
    new CanonicalUrlService({ siteOrigin, logger });
  const language = options.overrides?.language ?? new LanguageService();
  const image =
    options.overrides?.image ??
    new ImageService({ ids, logger, strapiBaseUrl });
  const pricingData =
    options.overrides?.pricingData ?? new PricingDataService();
  const planCatalog =
    options.overrides?.planCatalog ?? new PlanCatalogService();
  const exchangeRate =
    options.overrides?.exchangeRate ?? new ExchangeRateService({ logger });
  const currencyContext =
    options.overrides?.currencyContext ??
    new CurrencyContextService(exchangeRate);
  const priceCalculator =
    options.overrides?.priceCalculator ?? new PriceCalculator();
  const faq = options.overrides?.faq ?? new FaqService();
  const features = options.overrides?.features ?? new FeaturesService();
  const manual = options.overrides?.manual ?? new ManualService();
  const author =
    options.overrides?.author ??
    new AuthorService({ ids, logger, imageService: image, strapiBaseUrl });
  const content =
    options.overrides?.content ??
    new ContentService({
      ids,
      logger,
      imageService: image,
      authorService: author,
      faqService: faq,
      strapiBaseUrl,
    });
  const linker = options.overrides?.linker ?? new GraphLinker(logger);
  const validator =
    options.overrides?.validator ?? new SchemaValidator(logger, ids);

  return {
    ids,
    logger,
    canonicalUrl,
    language,
    image,
    pricingData,
    planCatalog,
    exchangeRate,
    currencyContext,
    priceCalculator,
    faq,
    features,
    manual,
    content,
    author,
    linker,
    validator,
  };
}
