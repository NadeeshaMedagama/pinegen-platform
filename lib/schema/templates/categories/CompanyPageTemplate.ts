/**
 * Category base T1 for company and policy templates (`About`, `Info`) (spec: A6.4 · A6.6).
 */
import { BasePageTemplate } from "@/lib/schema/templates/BasePageTemplate";
import type { AboutPageSchemaInput, InfoPageSchemaInput } from "@/lib/schema/templates/PageSchemaInput";

export type CompanyTemplateInput = AboutPageSchemaInput | InfoPageSchemaInput;

export abstract class CompanyPageTemplate<
  TInput extends CompanyTemplateInput,
> extends BasePageTemplate<TInput> {
  readonly category = "company" as const;
}
