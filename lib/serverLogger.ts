/**
 * Server-side logging utility for Next.js
 * Handles logging in API routes, Server Components, middleware, and server actions
 * All logs are displayed in terminal with colors
 */

import winston from "winston";
import callsites from "callsites";

type LogLevel = "log" | "warn" | "error" | "info" | "debug";

interface LogContext {
  [key: string]: any;
}

interface LogEntry {
  level: LogLevel;
  message: string;
  context?: LogContext;
  timestamp: Date;
  source?: string;
  userId?: string;
  email?: string;
  ip?: string;
  userAgent?: string;
  url?: string;
  stack?: string;
  fileName?: string;
  className?: string;
}

/**
 * Extract filename from file path
 */
function getFileName(filePath?: string): string {
  if (!filePath) return "unknown";
  const parts = filePath.split(/[/\\]/);
  const fileName = parts[parts.length - 1];
  return fileName;
}

/**
 * Extract class/component name from stack trace
 */
function getCallingClass(stackLine: string): string | undefined {
  try {
    // Match patterns like: at ClassName.methodName, at new ClassName, ClassName.functionName
    const classMatch = stackLine.match(
      /at\s+(?:new\s+)?([A-Z][a-zA-Z0-9_$]*)\s*[\.\(]|at\s+([A-Z][a-zA-Z0-9_$]*)\.[a-zA-Z]/
    );
    if (classMatch) {
      return classMatch[1] || classMatch[2];
    }

    // Match React component patterns: ComponentName.render, ComponentName.useEffect
    const reactMatch = stackLine.match(/([A-Z][a-zA-Z0-9_$]*)\.[a-z]/);
    if (reactMatch) {
      return reactMatch[1];
    }

    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Extract route name from file path (for Next.js API routes)
 */
function extractRouteName(filePath: string): string | null {
  try {
    // Handle Next.js API routes: app/api/auth/user/route.ts -> auth/user/route.ts
    if (filePath.includes("app/api") || filePath.includes("app\\api")) {
      const apiMatch = filePath.match(
        /app[\/\\]api[\/\\](.+?)(?:[\/\\]route)?\.(ts|tsx|js|jsx)/
      );
      if (apiMatch) {
        const routePath = apiMatch[1].replace(/[\/\\]/g, "/");
        if (!routePath.endsWith("/route")) {
          return `${routePath}/route.ts`;
        }
        return `${routePath}.ts`;
      }

      // Try alternative pattern
      const pathParts = filePath.split(/[\/\\]/);
      const apiIndex = pathParts.findIndex((part) => part === "api");
      if (apiIndex !== -1 && apiIndex < pathParts.length - 1) {
        const routeParts = pathParts.slice(apiIndex + 1);
        const routeIndex = routeParts.findIndex((part) =>
          part.includes("route")
        );
        if (routeIndex !== -1) {
          const routePath = routeParts.slice(0, routeIndex + 1).join("/");
          return routePath.replace(/\.(ts|tsx|js|jsx)$/, ".ts");
        }
        // If no route found, use the directory name
        if (routeParts.length > 0) {
          return `${routeParts[0]}/route.ts`;
        }
      }
    }

    // Handle .next compiled paths
    if (filePath.includes(".next")) {
      const apiMatch = filePath.match(
        /[\/\\]api[\/\\](.+?)(?:[\/\\]route)?\.(ts|tsx|js|jsx)/
      );
      if (apiMatch) {
        const routePath = apiMatch[1].replace(/[\/\\]/g, "/");
        if (!routePath.endsWith("/route")) {
          return `${routePath}/route.ts`;
        }
        return `${routePath}.ts`;
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get calling file and class using callsites library (more reliable)
 */
function getCallingInfo(): { fileName: string; className?: string } {
  try {
    const sites = callsites();
    const skipPatterns = [
      "node_modules",
      "serverLogger",
      "dbLogger",
      "winston",
      "callsites",
    ];

    // Skip the first few frames (callsites itself, getCallingInfo, logger methods)
    for (let i = 2; i < sites.length; i++) {
      const site = sites[i];
      const filePath = site.getFileName();

      if (!filePath) continue;

      // Skip if it's a logger file or node_modules
      const shouldSkip = skipPatterns.some((pattern) =>
        filePath.includes(pattern)
      );
      if (shouldSkip) continue;

      // Try to extract route name first (for Next.js API routes)
      const routeName = extractRouteName(filePath);
      if (routeName) {
        const functionName = site.getFunctionName();
        const className = functionName
          ? getCallingClass(`at ${functionName}`)
          : undefined;
        return { fileName: routeName, className };
      }

      // Fallback to regular file name
      const fileName = getFileName(filePath);
      const functionName = site.getFunctionName();
      const className = functionName
        ? getCallingClass(`at ${functionName}`)
        : undefined;

      return { fileName, className };
    }

    return { fileName: "unknown" };
  } catch (error) {
    // Fallback to Error.stack method
    try {
      const stack = new Error().stack;
      if (stack) {
        const stackLines = stack.split("\n");
        for (let i = 3; i < stackLines.length; i++) {
          const line = stackLines[i];
          const match = line.match(/\(([^)]+):\d+:\d+\)|at ([^:]+):\d+:\d+/);
          if (match) {
            const filePath = match[1] || match[2];
            if (
              filePath &&
              !filePath.includes("node_modules") &&
              !filePath.includes("serverLogger")
            ) {
              const routeName = extractRouteName(filePath);
              if (routeName) {
                return { fileName: routeName };
              }
              return { fileName: getFileName(filePath) };
            }
          }
        }
      }
    } catch {
      // Ignore
    }
    return { fileName: "unknown" };
  }
}

class ServerLogger {
  private isDevelopment = process.env.NODE_ENV === "development";
  private isProduction = process.env.NODE_ENV === "production";
  private logger: winston.Logger;

  constructor() {

    // Unified format for all logs with comprehensive details
    // Format: YYYY-MM-DD HH:MM:SS | [CATEGORY] | Step N | Status | Route: METHOD /path | Function | Description | Duration | Metadata
    const backendFormat = winston.format.printf((info: any) => {
      const {
        timestamp,
        level,
        message,
        module,
        fileName,
        className,
        flowId,
        stepNumber,
        status,
        category,
        route,
        method,
        functionName,
        duration,
        ...meta
      } = info;

      // Ensure timestamp is always in YYYY-MM-DD HH:MM:SS format
      let ts: string;
      if (timestamp) {
        if (typeof timestamp === "string") {
          ts = timestamp;
        } else {
          const date = new Date(timestamp as string | number | Date);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          const hours = String(date.getHours()).padStart(2, "0");
          const minutes = String(date.getMinutes()).padStart(2, "0");
          const seconds = String(date.getSeconds()).padStart(2, "0");
          ts = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
        }
      } else {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        const hours = String(now.getHours()).padStart(2, "0");
        const minutes = String(now.getMinutes()).padStart(2, "0");
        const seconds = String(now.getSeconds()).padStart(2, "0");
        ts = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }

      // Get file name from metadata or context
      let file =
        fileName ||
        (meta as any)?.fileName ||
        (meta as any)?.context?.fileName ||
        ((meta as any)?.context?.filePath
          ? getFileName((meta as any).context.filePath)
          : undefined);

      // NEVER show "unknown" or empty - use module name as fallback
      if (!file || file === "unknown") {
        const moduleName = module || (meta as any)?.module || "app";
        file = `${moduleName}.ts`;
      }

      // Get class name from metadata or context
      const cls =
        className ||
        (meta as any)?.className ||
        (meta as any)?.context?.className;

      // Build unified log format with all details
      const parts: string[] = [ts];

      // Category
      const logCategory = category || level.toUpperCase();
      parts.push(`[${logCategory}]`);

      // Step number (if available)
      if (stepNumber !== undefined) {
        parts.push(`Step ${stepNumber}`);
      }

      // Status with icon
      const statusValue = status || (level === "error" ? "failure" : level === "warn" ? "warning" : "success");
      const statusIcon =
        statusValue === "success"
          ? "✓"
          : statusValue === "failure" || statusValue === "error"
            ? "✗"
            : statusValue === "pending"
              ? "⏳"
              : "⊘";
      parts.push(`${statusIcon} ${statusValue.toUpperCase()}`);

      // Route and Method
      if (route && method) {
        parts.push(`${method} ${route}`);
      } else if (route) {
        parts.push(route);
      }

      // File name
      parts.push(`[${file}]`);

      // Class name (if available)
      if (cls) {
        parts.push(`[${cls}]`);
      }

      // Function name
      if (functionName && functionName !== "anonymous") {
        parts.push(`${functionName}`);
      }

      // Message/Description
      parts.push(`| ${message}`);

      // Duration (if available)
      if (duration !== undefined) {
        parts.push(`(${duration}ms)`);
      }

      // Metadata (if available and not too large)
      const metadataKeys = Object.keys(meta).filter(
        (key) =>
          ![
            "service",
            "context",
            "filePath",
            "calledFrom",
            "error",
            "stack",
          ].includes(key) && meta[key] !== undefined
      );
      if (metadataKeys.length > 0) {
        const metadata: Record<string, any> = {};
        for (const key of metadataKeys.slice(0, 5)) {
          // Limit to 5 metadata fields to avoid clutter
          const value = meta[key];
          if (typeof value === "string" && value.length > 50) {
            metadata[key] = value.substring(0, 50) + "...";
          } else {
            metadata[key] = value;
          }
        }
        if (Object.keys(metadata).length > 0) {
          parts.push(`| ${JSON.stringify(metadata)}`);
        }
      }

      // Flow ID (if available, show shortened version)
      if (flowId) {
        const shortFlowId = flowId.split("_").slice(-1)[0] || flowId.substring(flowId.length - 8);
        parts.push(`| Flow: ${shortFlowId}`);
      }

      return parts.join(" ");
    });

    const enrichConsoleMeta = winston.format((info: any) => {
      info.module = info.module || info.context?.module || info.service || "app";

      if (info.route && !info.fileName) {
        const routePath = info.route.replace("/api/", "").replace(/^\/+/, "");
        if (routePath) {
          info.fileName = `${routePath}/route.ts`;
        }
      }

      if (!this.isDevelopment && !info.fileName && !info.className) {
        const callingInfo = getCallingInfo();
        info.fileName =
          info.fileName ||
          info.context?.fileName ||
          (info.context?.filePath
            ? getFileName(info.context.filePath)
            : callingInfo.fileName);
        info.className =
          info.className || info.context?.className || callingInfo.className;
      } else {
        info.fileName =
          info.fileName ||
          info.context?.fileName ||
          (info.context?.filePath
            ? getFileName(info.context.filePath)
            : info.module);
        info.className = info.className || info.context?.className;
      }

      if (
        info.fileName &&
        (info.fileName.includes("__") || info.fileName.includes(".next"))
      ) {
        if (info.route) {
          const routePath = info.route.replace("/api/", "").replace(/^\/+/, "");
          if (routePath) {
            info.fileName = `${routePath}/route.ts`;
          }
        }
      }

      if (!info.timestamp) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        const hours = String(now.getHours()).padStart(2, "0");
        const minutes = String(now.getMinutes()).padStart(2, "0");
        const seconds = String(now.getSeconds()).padStart(2, "0");
        info.timestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }
      return info;
    });

    const consoleTransport = new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        enrichConsoleMeta(),
        backendFormat,
        winston.format.colorize({ all: true }),
      ),
    });

    this.logger = winston.createLogger({
      level: this.isDevelopment ? "info" : "info",
      format: winston.format.combine(
        winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json(),
      ),
      defaultMeta: { service: "pinescript-ai" },
      transports: [consoleTransport],
    });

    // Winston's exception handlers call process.exit(1) after logging. In dev,
    // aborted iframe/preview requests are benign and must not kill the server.
    if (!this.isDevelopment) {
      this.logger.exceptions.handle(new winston.transports.Console());
      this.logger.rejections.handle(new winston.transports.Console());
    }
  }

  /**
   * Get module name from source/context
   */
  private getModuleName(source?: string, context?: LogContext): string {
    // Priority: context.module > context.service > source mapping > default
    if (context?.module) return context.module;
    if (context?.service) return context.service;

    if (source) {
      // Map source to module names
      const moduleMap: { [key: string]: string } = {
        "business-logic": "business",
        security: "security",
        "server-health": "server",
        "security-threat": "security",
        "system-metrics": "system",
        "integration-": "integration",
      };

      // Check if source starts with any mapped prefix
      for (const [key, value] of Object.entries(moduleMap)) {
        if (source.startsWith(key)) return value;
      }

      return source;
    }

    return "app";
  }

  /**
   * Save log entry using Winston (file + console automatically)
   */
  private async saveLog(entry: LogEntry): Promise<void> {
    try {
      const module = this.getModuleName(entry.source, entry.context);

      // Extract file and class info if not already in entry
      // Priority: entry.fileName > entry.context.fileName > entry.context.filePath > getCallingInfo() > module name
      // Note: entry.fileName might be set by extractRequestContext() from URL
      let fileName = entry.fileName;
      let className = entry.className;

      // If fileName was set from URL (in extractRequestContext), use it
      if (fileName && fileName !== "unknown") {
        // Already have a good fileName, just get className if missing
        if (!className) {
          className = entry.context?.className;
          if (!className && !this.isDevelopment) {
            const callingInfo = getCallingInfo();
            className = callingInfo.className;
          }
        }
      } else {
        // Try context first
        if (!fileName) {
          fileName =
            entry.context?.fileName ||
            (entry.context?.filePath
              ? getFileName(entry.context.filePath)
              : undefined);
        }

        // If still no fileName, use callsites (skip in dev - expensive on hot paths)
        if (!fileName || fileName === "unknown") {
          if (!this.isDevelopment) {
            const callingInfo = getCallingInfo();
            fileName = callingInfo.fileName;
            if (!className) {
              className = entry.context?.className || callingInfo.className;
            }
          }
        } else if (!className) {
          className = entry.context?.className;
          if (!className && !this.isDevelopment) {
            const callingInfo = getCallingInfo();
            className = callingInfo.className;
          }
        }
      }

      // NEVER show "unknown" - use module name or a meaningful default
      if (!fileName || fileName === "unknown") {
        // Try to extract from URL if available
        if (entry.url) {
          try {
            const url = new URL(entry.url);
            const pathname = url.pathname;
            if (pathname.startsWith("/api/")) {
              const routePath = pathname.replace("/api/", "").trim();
              if (routePath && routePath.length > 0) {
                fileName = `${routePath}/route.ts`;
              }
            }
          } catch {
            // Try simple string match
            const urlStr = String(entry.url);
            const apiMatch = urlStr.match(/\/api\/([^?]+)/);
            if (apiMatch && apiMatch[1]) {
              fileName = `${apiMatch[1]}/route.ts`;
            }
          }
        }

        // If still no fileName, use module name as fallback
        if (!fileName || fileName === "unknown") {
          fileName = `${module}.ts`;
        }
      }

      const logData: any = {
        level: entry.level === "log" ? "info" : entry.level, // Winston uses 'info' instead of 'log'
        message: entry.message,
        module,
        timestamp: entry.timestamp.toISOString(),
        ...(fileName && { fileName }),
        ...(className && { className }),
        ...(entry.source && { source: entry.source }),
        ...(entry.userId && { userId: entry.userId }),
        ...(entry.email && { email: entry.email }),
        ...(entry.ip && { ip: entry.ip }),
        ...(entry.userAgent && { userAgent: entry.userAgent }),
        ...(entry.url && { url: entry.url }),
        ...(entry.stack && { stack: entry.stack }),
        ...(entry.context && { context: entry.context }),
      };

      // Use Winston's appropriate log level method
      // Winston automatically writes to both console (with colors) and files
      switch (entry.level) {
        case "error":
          this.logger.error(logData);
          break;
        case "warn":
          this.logger.warn(logData);
          break;
        case "info":
          this.logger.info(logData);
          break;
        case "debug":
          if (this.isDevelopment) {
            this.logger.debug(logData);
          }
          break;
        case "log":
        default:
          this.logger.info(logData);
          break;
      }

      // Real-time only: no database persistence (Winston file + console above)
    } catch (error) {
      // CRITICAL: Use process.stderr so we don't depend on logger (avoid recursion)
      const errorDetails = {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        originalLogEntry: {
          level: entry.level,
          message: entry.message,
          timestamp: entry.timestamp.toISOString(),
        },
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
      };
      process.stderr.write(
        `[CRITICAL LOGGING FAILURE] Failed to save log: ${JSON.stringify(errorDetails, null, 2)}\n`
      );
    }
  }

  /**
   * No-op: applicationLogs are not persisted (real-time logs only).
   * Kept as method so any existing call sites do nothing.
   */
  private async saveLogToMongo(_entry: LogEntry, _logData: any): Promise<void> {
    // Intentionally empty - no database persistence
  }

  /**
   * Extract context from request (for API routes)
   */
  private extractRequestContext(request?: Request): Partial<LogEntry> {
    if (!request) return {};

    const headers = request.headers;
    let fileName: string | undefined;

    // Try to extract route name from URL (PRIMARY METHOD for API routes)
    if (request.url) {
      try {
        // Handle both absolute URLs and relative paths
        let pathname: string;
        try {
          const url = new URL(request.url);
          pathname = url.pathname;
        } catch {
          // If it's not a full URL, treat it as a pathname
          pathname = request.url.split("?")[0]; // Remove query params
        }

        // Extract API route path: /api/auth/user -> auth/user/route.ts
        // Also handle: /api/auth/user?query -> auth/user/route.ts
        if (pathname.startsWith("/api/")) {
          const routePath = pathname.replace("/api/", "").trim();
          if (routePath && routePath.length > 0) {
            // Handle nested routes: auth/user -> auth/user/route.ts
            // Remove trailing slashes
            const cleanPath = routePath.replace(/\/+$/, "");
            fileName = `${cleanPath}/route.ts`;
          } else {
            // Root API route: /api -> api/route.ts (though this is rare)
            fileName = "api/route.ts";
          }
        }
      } catch (error) {
        // If URL parsing fails, try simple string matching
        try {
          const urlStr = String(request.url);
          // Match /api/... pattern
          const apiMatch = urlStr.match(/\/api\/([^?\/\s]+(?:\/[^?\/\s]+)*)/);
          if (apiMatch && apiMatch[1]) {
            fileName = `${apiMatch[1]}/route.ts`;
          } else {
            // Try simpler pattern
            const simpleMatch = urlStr.match(/\/api\/([^?]+)/);
            if (simpleMatch && simpleMatch[1]) {
              const routePath = simpleMatch[1].trim();
              if (routePath) {
                fileName = `${routePath}/route.ts`;
              }
            }
          }
        } catch {
          // Ignore all URL parsing errors
        }
      }
    }

    // Also try to get from NextRequest nextUrl if available (Next.js specific)
    if (!fileName && (request as any).nextUrl) {
      try {
        const nextUrl = (request as any).nextUrl;
        const pathname = nextUrl.pathname || nextUrl.pathname;
        if (pathname && pathname.startsWith("/api/")) {
          const routePath = pathname.replace("/api/", "").trim();
          if (routePath && routePath.length > 0) {
            fileName = `${routePath.replace(/\/+$/, "")}/route.ts`;
          }
        }
      } catch {
        // Ignore
      }
    }

    return {
      ip:
        headers.get("x-forwarded-for") || headers.get("x-real-ip") || undefined,
      userAgent: headers.get("user-agent") || undefined,
      url: request.url || undefined,
      ...(fileName && { fileName }),
    };
  }

  /**
   * Log message (info level)
   */
  async log(
    message: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      // Extract request context FIRST (includes fileName from URL)
      const requestContext = this.extractRequestContext(request);
      const callingInfo = getCallingInfo();

      const entry: LogEntry = {
        level: "log",
        message,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        // Priority: requestContext.fileName (from URL) > context.fileName > context.filePath > callingInfo
        fileName:
          requestContext.fileName ||
          context?.fileName ||
          (context?.filePath
            ? getFileName(context.filePath)
            : callingInfo.fileName),
        className: context?.className || callingInfo.className,
        ...requestContext,
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.log() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Info message
   */
  async info(
    message: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      // Extract request context FIRST (includes fileName from URL)
      const requestContext = this.extractRequestContext(request);
      const callingInfo = getCallingInfo();

      const entry: LogEntry = {
        level: "info",
        message,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        // Priority: requestContext.fileName (from URL) > context.fileName > context.filePath > callingInfo
        fileName:
          requestContext.fileName ||
          context?.fileName ||
          (context?.filePath
            ? getFileName(context.filePath)
            : callingInfo.fileName),
        className: context?.className || callingInfo.className,
        ...requestContext,
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.info() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Debug message (only in development)
   */
  async debug(
    message: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      // Extract request context FIRST (includes fileName from URL)
      const requestContext = this.extractRequestContext(request);
      const callingInfo = getCallingInfo();

      const entry: LogEntry = {
        level: "debug",
        message,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        // Priority: requestContext.fileName (from URL) > context.fileName > context.filePath > callingInfo
        fileName:
          requestContext.fileName ||
          context?.fileName ||
          (context?.filePath
            ? getFileName(context.filePath)
            : callingInfo.fileName),
        className: context?.className || callingInfo.className,
        ...requestContext,
      };

      if (this.isDevelopment) {
        await this.saveLog(entry);
      }
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.debug() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Warning message
   */
  async warn(
    message: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      // Extract request context FIRST (includes fileName from URL)
      const requestContext = this.extractRequestContext(request);
      const callingInfo = getCallingInfo();

      const entry: LogEntry = {
        level: "warn",
        message,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        // Priority: requestContext.fileName (from URL) > context.fileName > context.filePath > callingInfo
        fileName:
          requestContext.fileName ||
          context?.fileName ||
          (context?.filePath
            ? getFileName(context.filePath)
            : callingInfo.fileName),
        className: context?.className || callingInfo.className,
        ...requestContext,
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.warn() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Error message (always logged and saved)
   */
  async error(
    message: string,
    error?: Error | unknown,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const errorObj =
        error instanceof Error
          ? error
          : error
            ? new Error(String(error))
            : new Error(message);

      const timestamp = new Date();
      // Extract request context FIRST (includes fileName from URL)
      const requestContext = this.extractRequestContext(request);

      // Extract file and class from error stack if available
      let fileName: string | undefined;
      let className: string | undefined;

      if (errorObj.stack) {
        const stackLines = errorObj.stack.split("\n");
        for (const line of stackLines) {
          const stackMatch = line.match(/\((.+):\d+:\d+\)|at (.+):\d+:\d+/);
          if (stackMatch) {
            const matchedPath = stackMatch[1] || stackMatch[2];
            if (matchedPath && !matchedPath.includes("node_modules")) {
              const routeName = extractRouteName(matchedPath);
              fileName = routeName || getFileName(matchedPath);
              className = getCallingClass(line);
              break;
            }
          }
        }
      }

      // Priority: requestContext.fileName (from URL) > error stack > callingInfo
      if (!fileName) {
        fileName = requestContext.fileName;
      }

      if (!fileName) {
        const callingInfo = getCallingInfo();
        fileName = callingInfo.fileName;
        if (!className) {
          className = callingInfo.className;
        }
      }

      const entry: LogEntry = {
        level: "error",
        message,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
          error: {
            message: errorObj.message,
            stack: errorObj.stack,
            name: errorObj.name,
          },
        },
        timestamp,
        stack: errorObj.stack,
        fileName,
        className,
        ...requestContext,
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.error() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log business logic event (e.g., user actions, API interactions)
   */
  async businessEvent(
    event: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const entry: LogEntry = {
        level: "info",
        message: `[BUSINESS] ${event}`,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: "business-logic",
        ...this.extractRequestContext(request),
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.businessEvent() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log security event (e.g., auth failures, suspicious activity)
   */
  async securityEvent(
    event: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const entry: LogEntry = {
        level: "warn",
        message: `[SECURITY] ${event}`,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: "security",
        ...this.extractRequestContext(request),
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.securityEvent() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log third-party integration event
   */
  async integrationEvent(
    service: string,
    event: string,
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const entry: LogEntry = {
        level: "info",
        message: `[INTEGRATION:${service}] ${event}`,
        context: {
          ...context,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: `integration-${service}`,
        ...this.extractRequestContext(request),
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.integrationEvent() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log server health event (startup, shutdown, health checks)
   */
  async serverHealth(
    event: string,
    status: "healthy" | "degraded" | "unhealthy" | "starting" | "stopping",
    context?: LogContext
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const level: LogLevel =
        status === "unhealthy"
          ? "error"
          : status === "degraded"
            ? "warn"
            : "info";

      const entry: LogEntry = {
        level,
        message: `[SERVER HEALTH] ${event}`,
        context: {
          ...context,
          status,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: "server-health",
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.serverHealth() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log security threat detection
   */
  async threatDetected(
    threatType: string,
    severity: "low" | "medium" | "high" | "critical",
    context?: LogContext,
    request?: Request
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const level: LogLevel =
        severity === "critical" || severity === "high"
          ? "error"
          : severity === "medium"
            ? "warn"
            : "info";

      const entry: LogEntry = {
        level,
        message: `[THREAT] ${threatType}`,
        context: {
          ...context,
          threatType,
          severity,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: "security-threat",
        ...this.extractRequestContext(request),
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.threatDetected() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }

  /**
   * Log system resource/performance metrics
   */
  async systemMetrics(
    metric: string,
    value: number | string,
    unit?: string,
    context?: LogContext
  ): Promise<void> {
    try {
      const timestamp = new Date();
      const entry: LogEntry = {
        level: "info",
        message: `[SYSTEM METRICS] ${metric}`,
        context: {
          ...context,
          metric,
          value,
          unit,
          timestamp: timestamp.toISOString(),
          timestampUnix: timestamp.getTime(),
        },
        timestamp,
        source: "system-metrics",
      };

      await this.saveLog(entry);
    } catch (error) {
      process.stderr.write(
        `[CRITICAL] Logger.systemMetrics() failed: ${error instanceof Error ? error.message : String(error)}\n`
      );
    }
  }
}

// Export singleton instance
export const serverLogger = new ServerLogger();

// Export for direct use
export default serverLogger;
