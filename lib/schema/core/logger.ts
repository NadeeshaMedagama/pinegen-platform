/**
 * Where the schema platform reports what it drops or falls back on (spec: A12 Logging).
 * Every message starts with "[schema]" and carries the template, the canonical URL and the dropped field.
 * Never put secrets or whole CMS payloads in a log context.
 */
export type SchemaLogLevel = "info" | "warn" | "error";

export interface SchemaLogContext {
  template?: string;
  canonicalUrl?: string;
  node?: string;
  field?: string;
  check?: string;
  [key: string]: unknown;
}

export interface SchemaLogger {
  info(message: string, context?: SchemaLogContext): void;
  warn(message: string, context?: SchemaLogContext): void;
  error(message: string, context?: SchemaLogContext): void;
}

export const SCHEMA_LOG_PREFIX = "[schema]";

/** A logger that ignores everything. */
export const silentLogger: SchemaLogger = {
  info() {},
  warn() {},
  error() {},
};

interface ServerLoggerLike {
  info(message: string, context?: Record<string, unknown>): Promise<void>;
  warn(message: string, context?: Record<string, unknown>): Promise<void>;
  error(message: string, error?: unknown, context?: Record<string, unknown>): Promise<void>;
}

export type ServerLoggerLoader = () => Promise<{ serverLogger: ServerLoggerLike }>;

/**
 * Adapter to lib/serverLogger.ts. serverLogger is async, and outside development it registers Winston handlers
 * that call process.exit(1) on uncaught errors, so it is loaded lazily on the first message and never awaited.
 * A failing logger can never break a render. Tests use createInMemoryLogger() instead.
 */
export class ServerSchemaLogger implements SchemaLogger {
  constructor(private readonly load: ServerLoggerLoader = () => import("@/lib/serverLogger")) {}

  info(message: string, context?: SchemaLogContext): void {
    this.send("info", message, context);
  }

  warn(message: string, context?: SchemaLogContext): void {
    this.send("warn", message, context);
  }

  error(message: string, context?: SchemaLogContext): void {
    this.send("error", message, context);
  }

  private send(level: SchemaLogLevel, message: string, context?: SchemaLogContext): void {
    const text = `${SCHEMA_LOG_PREFIX} ${message}`;
    try {
      void this.load()
        .then(({ serverLogger }) =>
          level === "error" ? serverLogger.error(text, undefined, context) : serverLogger[level](text, context),
        )
        .catch(() => undefined);
    } catch {
      // logging must never break a render
    }
  }
}

export interface LoggedEntry {
  readonly level: SchemaLogLevel;
  readonly message: string;
  readonly context: SchemaLogContext;
}

export interface InMemorySchemaLogger extends SchemaLogger {
  readonly entries: LoggedEntry[];
  /** The first entry of this level whose message contains the text. */
  find(level: SchemaLogLevel, text: string): LoggedEntry | undefined;
  clear(): void;
}

/** A logger that keeps what it is told, for tests. */
export function createInMemoryLogger(): InMemorySchemaLogger {
  const entries: LoggedEntry[] = [];
  const add = (level: SchemaLogLevel) => (message: string, context: SchemaLogContext = {}) => {
    entries.push({ level, message, context });
  };
  return {
    entries,
    info: add("info"),
    warn: add("warn"),
    error: add("error"),
    find: (level, text) => entries.find((entry) => entry.level === level && entry.message.includes(text)),
    clear: () => {
      entries.length = 0;
    },
  };
}
