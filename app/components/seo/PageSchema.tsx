/**
 * Async Server Component that builds and renders the page `@graph` JSON-LD script
 * (`id="schema-page"`) for any page template (spec: A6.1 · A6.7 · A13).
 *
 * Returns `null` without throwing when the platform drops an invalid or empty graph.
 */
import type { ReactElement } from "react";
import AeoJsonLd from "@/app/components/seo/AeoJsonLd";
import { getSchemaPlatform, type PageSchemaInput } from "@/lib/schema";

export interface PageSchemaProps {
  readonly input: PageSchemaInput;
}

export default async function PageSchema({ input }: PageSchemaProps): Promise<ReactElement | null> {
  const graph = await getSchemaPlatform().buildPageGraph(input);
  if (!graph) {
    return null;
  }

  return <AeoJsonLd id="schema-page" data={graph} />;
}
