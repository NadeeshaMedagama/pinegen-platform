import { z } from "zod";
import { absoluteUrl, positiveInt } from "@/lib/schema/core/fields";
import { InlineValue } from "@/lib/schema/core/level-nodes/InlineValue";
import type { JsonLd } from "@/lib/schema/core/types";

export const imageObjectSchema = z.object({
  url: absoluteUrl,
  width: positiveInt.optional(),
  height: positiveInt.optional(),
});

export type ImageObjectInput = z.infer<typeof imageObjectSchema>;

/**
 * An ImageObject with an absolute url and, when known, its size.
 * spec: Organization.logo · WebPage.primaryImageOfPage · SoftwareApplication.screenshot · D7 · E4
 */
export class ImageObjectValue extends InlineValue<ImageObjectInput> {
  protected schemaType(): string {
    return "ImageObject";
  }

  protected inputSchema() {
    return imageObjectSchema;
  }

  protected properties(input: ImageObjectInput): JsonLd {
    return { url: input.url, width: input.width, height: input.height };
  }
}
