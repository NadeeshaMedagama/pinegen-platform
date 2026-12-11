import { createInMemoryLogger, type InMemorySchemaLogger } from "@/lib/schema/core/logger";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import { SchemaIds } from "@/lib/schema/ids";

export const TEST_ORIGIN = "https://www.pinegen.ai";
export const TEST_CANONICAL = "https://www.pinegen.ai/pricing";

export interface TestContext {
  readonly ctx: NodeContext;
  readonly ids: SchemaIds;
  readonly logger: InMemorySchemaLogger;
}

/** A node context for tests: real ids, an in-memory logger, and a canonical URL (null = none). */
export function createTestContext(options: { canonicalUrl?: string | null; template?: string } = {}): TestContext {
  const logger = createInMemoryLogger();
  const ids = new SchemaIds(TEST_ORIGIN);
  const canonicalUrl = options.canonicalUrl === null ? undefined : (options.canonicalUrl ?? TEST_CANONICAL);
  return { ids, logger, ctx: { ids, logger, canonicalUrl, template: options.template ?? "test" } };
}
