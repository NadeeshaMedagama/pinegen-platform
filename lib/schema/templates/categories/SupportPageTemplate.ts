/**
 * Category base T1 for support templates (`FaqHub`, `Contact`, `UserManual`) (spec: A6.4 · A6.6).
 */
import { BasePageTemplate } from "@/lib/schema/templates/BasePageTemplate";
import type {
  ContactPageSchemaInput,
  FaqHubPageSchemaInput,
  UserManualPageSchemaInput,
} from "@/lib/schema/templates/PageSchemaInput";

export type SupportTemplateInput =
  | FaqHubPageSchemaInput
  | ContactPageSchemaInput
  | UserManualPageSchemaInput;

export abstract class SupportPageTemplate<
  TInput extends SupportTemplateInput,
> extends BasePageTemplate<TInput> {
  readonly category = "support" as const;
}
