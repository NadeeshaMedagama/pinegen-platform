import { AllowedTypesCheck } from "@/lib/schema/pipeline/checks/AllowedTypesCheck";
import { BannedCheck } from "@/lib/schema/pipeline/checks/BannedCheck";
import { BreadcrumbLastItemCheck } from "@/lib/schema/pipeline/checks/BreadcrumbLastItemCheck";
import { CanonicalPrefixCheck } from "@/lib/schema/pipeline/checks/CanonicalPrefixCheck";
import { ImageUrlCheck } from "@/lib/schema/pipeline/checks/ImageUrlCheck";
import { LanguageTagCheck } from "@/lib/schema/pipeline/checks/LanguageTagCheck";
import { NumberFormatCheck } from "@/lib/schema/pipeline/checks/NumberFormatCheck";
import { ProductNodeCheck } from "@/lib/schema/pipeline/checks/ProductNodeCheck";
import { ReferenceCheck } from "@/lib/schema/pipeline/checks/ReferenceCheck";
import type { SchemaCheck } from "@/lib/schema/pipeline/checks/SchemaCheck";
import { SiteNodesCheck } from "@/lib/schema/pipeline/checks/SiteNodesCheck";
import { UniqueIdCheck } from "@/lib/schema/pipeline/checks/UniqueIdCheck";

/** The runtime checks of step 4 (spec: A10, "Runtime" column): one class per check. */
export function createRuntimeChecks(): SchemaCheck[] {
  return [
    new BannedCheck(),
    new SiteNodesCheck(),
    new AllowedTypesCheck(),
    new ProductNodeCheck(),
    new CanonicalPrefixCheck(),
    new UniqueIdCheck(),
    new LanguageTagCheck(),
    new ImageUrlCheck(),
    new NumberFormatCheck(),
    new BreadcrumbLastItemCheck(),
    new ReferenceCheck(),
  ];
}
