/**
 * Advanced database logger for saving logs to MongoDB
 * Includes process monitoring, performance tracking, and security detection
 * Also uses Winston for colored terminal output
 */

import winston from "winston";
import callsites from "callsites";

/**
 * Extract filename from file path
 */
function getFileName(filePath?: string): string {
  if (!filePath) return "unknown";

  // Extract just the filename from path
  const parts = filePath.split(/[/\\]/);
  const fileName = parts[parts.length - 1];

  // Remove extension for cleaner display (optional)
  // return fileName.replace(/\.[^/.]+$/, "");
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
function getCallingFile(): string;
function getCallingFile(includeClass: false): string;
function getCallingFile(includeClass: true): {
  fileName: string;
  className?: string;
};
function getCallingFile(
  includeClass: boolean = false
): string | { fileName: string; className?: string } {
  try {
    const sites = callsites();
    const skipPatterns = [
      "node_modules",
      "dbLogger",
      "serverLogger",
      "winston",
      "callsites",
    ];

    // Skip the first few frames (callsites itself, getCallingFile, logger methods)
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
        return includeClass ? { fileName: routeName, className } : routeName;
      }

      // Fallback to regular file name
      const fileName = getFileName(filePath);
      const functionName = site.getFunctionName();
      const className = functionName
        ? getCallingClass(`at ${functionName}`)
        : undefined;

      return includeClass ? { fileName, className } : fileName;
    }

    return includeClass ? { fileName: "unknown" } : "unknown";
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
              !filePath.includes("dbLogger")
            ) {
              const routeName = extractRouteName(filePath);
              if (routeName) {
                return includeClass ? { fileName: routeName } : routeName;
              }
              const fileName = getFileName(filePath);
              return includeClass ? { fileName } : fileName;
            }
          }
        }
      }
    } catch {
      // Ignore
    }
    return includeClass ? { fileName: "unknown" } : "unknown";
  }
}

// Shared Winston logger instance for colored terminal output
const winstonLogger = winston.createLogger({
  level: process.env.NODE_ENV === "development" ? "debug" : "info",
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.colorize({ all: true }),
    winston.format.printf((info: any) => {
      // Get file name from metadata
      const fileName =
        info.fileName ||
        (info.filePath ? getFileName(info.filePath) : "unknown");

      // Get class/component name from metadata
      const className = info.className || info.context?.className;

      // Format: YYYY-MM-DD HH:MM:SS [filename] [ClassName] LEVEL: message
      // Winston colorize will color the level automatically
      const classPart = className ? ` [${className}]` : "";
      return `${info.timestamp} [${fileName}]${classPart} ${info.level}: ${info.message}`;
    })
  ),
  transports: [new winston.transports.Console()],
});

interface LogContext {
  [key: string]: any;
}

interface ProcessMetrics {
  cpuUsage?: NodeJS.CpuUsage;
  memoryUsage?: NodeJS.MemoryUsage;
  uptime?: number;
  timestamp?: Date;
}

interface RequestMetrics {
  duration?: number;
  method?: string;
  path?: string;
  statusCode?: number;
  responseSize?: number;
}

interface SecurityFlags {
  suspiciousIP?: boolean;
  rateLimitExceeded?: boolean;
  unusualPattern?: boolean;
  potentialAttack?: boolean;
  authenticationFailure?: boolean;
  unauthorizedAccess?: boolean;
}

/**
 * Get current process metrics
 */
function getProcessMetrics(): ProcessMetrics {
  try {
    return {
      cpuUsage: process.cpuUsage(),
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      timestamp: new Date(),
    };
  } catch (error) {
    return { timestamp: new Date() };
  }
}

/**
 * Detect suspicious patterns in requests
 */
function detectSuspiciousActivity(
  ip: string | undefined,
  userAgent: string | undefined,
  url: string | undefined,
  method: string | undefined,
  context?: LogContext
): SecurityFlags {
  const flags: SecurityFlags = {};

  if (!ip || !userAgent) return flags;

  // Check for suspicious IP patterns
  if (ip) {
    // Localhost is fine, but check for other patterns
    const suspiciousIPPatterns = [
      /^0\.0\.0\.0/,
      /^255\.255\.255\.255/,
      /^127\.0\.0\.1$/,
      /^::1$/,
    ];

    // Check for IPs that look like scanning
    if (ip.split(".").length === 4) {
      const parts = ip.split(".").map(Number);
      if (parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
        flags.suspiciousIP = true;
      }
    }
  }

  // Check for suspicious user agents
  if (userAgent) {
    const suspiciousUserAgents = [
      /sqlmap/i,
      /nikto/i,
      /nmap/i,
      /masscan/i,
      /zap/i,
      /burp/i,
      /scanner/i,
      /bot/i,
      /crawler/i,
      /spider/i,
    ];

    if (suspiciousUserAgents.some((pattern) => pattern.test(userAgent))) {
      flags.suspiciousIP = true;
    }

    // Missing or empty user agent
    if (!userAgent || userAgent.trim().length === 0) {
      flags.suspiciousIP = true;
    }
  }

  // Check for suspicious URLs/patterns
  if (url) {
    const suspiciousPatterns = [
      /\.\./, // Path traversal
      /\/etc\/passwd/i,
      /\/proc\/self/i,
      /\/bin\/sh/i,
      /eval\(/i,
      /<script/i,
      /javascript:/i,
      /union.*select/i,
      /drop.*table/i,
      /insert.*into/i,
      /delete.*from/i,
      /exec\(/i,
      /xp_cmdshell/i,
    ];

    if (suspiciousPatterns.some((pattern) => pattern.test(url))) {
      flags.potentialAttack = true;
      flags.unusualPattern = true;
    }
  }

  // Check for authentication failures
  if (context?.authenticationFailure || context?.unauthorized) {
    flags.authenticationFailure = true;
  }

  // Check for rate limiting
  if (context?.rateLimitExceeded) {
    flags.rateLimitExceeded = true;
  }

  // Check for unusual request patterns
  if (context?.unusualPattern || context?.suspicious) {
    flags.unusualPattern = true;
  }

  return flags;
}

/**
 * Real-time log only (Winston console/file). No database persistence.
 */
export async function saveLogToDatabase(
  level: "info" | "warn" | "error" | "debug",
  message: string,
  context?: LogContext,
  request?: Request
): Promise<void> {
  try {
    // Extract request info if available
    let ip: string | undefined;
    let userAgent: string | undefined;
    let url: string | undefined;
    let method: string | undefined;

    if (request) {
      const headers = request.headers;
      ip =
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        headers.get("x-real-ip") ||
        undefined;
      userAgent = headers.get("user-agent") || undefined;
      url = request.url || undefined;
      method = (request as any).method || undefined;
    }

    // Get process metrics
    const processMetrics = getProcessMetrics();

    // Detect suspicious activity
    const securityFlags = detectSuspiciousActivity(
      ip,
      userAgent,
      url,
      method,
      context
    );

    // Check for performance issues
    const isSlowRequest = context?.duration && context.duration > 5000; // > 5 seconds
    const isFreezing =
      processMetrics.memoryUsage &&
      processMetrics.memoryUsage.heapUsed > 500 * 1024 * 1024; // > 500MB

    // Format timestamp
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const timestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;

    // Prepare log entry with advanced monitoring
    const logEntry = {
      level,
      message,
      module: context?.module || "app",
      timestamp: now,
      timestampFormatted: timestamp,

      // Request information
      ...(ip && { ip }),
      ...(userAgent && { userAgent }),
      ...(url && { url }),
      ...(method && { method }),

      // Process metrics
      processMetrics: {
        ...(processMetrics.cpuUsage && {
          cpuUser: processMetrics.cpuUsage.user,
          cpuSystem: processMetrics.cpuUsage.system,
        }),
        ...(processMetrics.memoryUsage && {
          memoryHeapUsed: processMetrics.memoryUsage.heapUsed,
          memoryHeapTotal: processMetrics.memoryUsage.heapTotal,
          memoryRss: processMetrics.memoryUsage.rss,
          memoryExternal: processMetrics.memoryUsage.external,
        }),
        ...(processMetrics.uptime && { uptime: processMetrics.uptime }),
      },

      // Performance metrics
      ...(context?.duration && { requestDuration: context.duration }),
      ...(context?.statusCode && { statusCode: context.statusCode }),
      ...(context?.responseSize && { responseSize: context.responseSize }),
      ...(isSlowRequest && { isSlowRequest: true }),
      ...(isFreezing && { isFreezing: true }),

      // Security flags
      security: {
        ...(securityFlags.suspiciousIP && { suspiciousIP: true }),
        ...(securityFlags.rateLimitExceeded && { rateLimitExceeded: true }),
        ...(securityFlags.unusualPattern && { unusualPattern: true }),
        ...(securityFlags.potentialAttack && { potentialAttack: true }),
        ...(securityFlags.authenticationFailure && {
          authenticationFailure: true,
        }),
        ...(securityFlags.unauthorizedAccess && { unauthorizedAccess: true }),
      },

      // Additional context
      ...context,

      createdAt: new Date(),
    };

    // If suspicious activity detected, elevate log level
    const hasSecurityIssue = Object.values(securityFlags).some(
      (flag) => flag === true
    );
    if (hasSecurityIssue && level === "info") {
      logEntry.level = "warn";
    }

    // Real-time only: no database persistence

    // Prepare message with prefixes for Winston
    let logMessage = message;
    if (hasSecurityIssue) {
      logMessage = `⚠️ [SECURITY] ${logMessage}`;
    }
    if (isSlowRequest) {
      logMessage = `🐌 [SLOW] ${logMessage}`;
    } else if (isFreezing) {
      logMessage = `❄️ [FREEZING] ${logMessage}`;
    }

    // Extract file path from context or request
    let filePath = context?.filePath || context?.calledFrom;
    if (!filePath && request) {
      // Try to get from request URL
      try {
        const url = new URL(request.url);
        filePath = url.pathname;
      } catch {
        // Ignore
      }
    }

    // Get filename and class name for display
    const callingInfo = getCallingFile(true);
    const fileName = filePath ? getFileName(filePath) : callingInfo.fileName;
    const className = context?.className || callingInfo.className;

    // Log to terminal with Winston (colored output)
    // Winston automatically colors: error=red, warn=yellow, info=green, debug=cyan
    // Format: YYYY-MM-DD HH:MM:SS [filename] [ClassName] LEVEL - message
    winstonLogger.log(level, logMessage, {
      module: context?.module || "app",
      filePath: filePath,
      fileName: fileName,
      className: className,
    });

    // Log process metrics if memory is high
    if (isFreezing && processMetrics.memoryUsage) {
      const memMB = (processMetrics.memoryUsage.heapUsed / 1024 / 1024).toFixed(
        2
      );
      winstonLogger.warn(`High memory usage: ${memMB}MB`, {
        module: context?.module || "app",
        filePath: filePath,
        fileName: fileName,
        className: className,
      });
    }
  } catch (error) {
    // Silently fail - don't break the application if logging fails; avoid recursion so use stderr
    process.stderr.write(
      `[DB Logger] Failed to save log: ${error instanceof Error ? error.message : String(error)}\n`
    );
  }
}

/**
 * Log info message
 */
export async function dbLogInfo(
  message: string,
  context?: LogContext,
  request?: Request
): Promise<void> {
  // Extract file and class info if not provided
  let enhancedContext = { ...context };
  if (!context?.filePath) {
    const callingInfo = getCallingFile(true);
    enhancedContext = {
      ...enhancedContext,
      filePath: callingInfo.fileName,
      className: callingInfo.className,
    };
  }
  await saveLogToDatabase("info", message, enhancedContext, request);
}

/**
 * Log warning message
 */
export async function dbLogWarn(
  message: string,
  context?: LogContext,
  request?: Request
): Promise<void> {
  // Add file path and class info to context if not present
  const callingInfo = getCallingFile(true);
  const enhancedContext = {
    ...context,
    filePath: context?.filePath || callingInfo.fileName,
    className: context?.className || callingInfo.className,
  };
  await saveLogToDatabase("warn", message, enhancedContext, request);
}

/**
 * Log error message
 */
export async function dbLogError(
  message: string,
  error?: Error | unknown,
  context?: LogContext,
  request?: Request
): Promise<void> {
  // Extract file path and class from error stack if available
  let filePath = context?.filePath;
  let className = context?.className;

  if (!filePath && error instanceof Error && error.stack) {
    const stackLines = error.stack.split("\n");
    for (const line of stackLines) {
      const stackMatch = line.match(/\((.+):\d+:\d+\)|at (.+):\d+:\d+/);
      if (stackMatch) {
        const matchedPath = stackMatch[1] || stackMatch[2];
        if (matchedPath && !matchedPath.includes("node_modules")) {
          filePath = matchedPath;
          if (!className) {
            className = getCallingClass(line);
          }
          break;
        }
      }
    }
  }

  if (!filePath) {
    const callingInfo = getCallingFile(true);
    filePath = callingInfo.fileName;
    if (!className) {
      className = callingInfo.className;
    }
  }

  const errorContext = {
    ...context,
    filePath: filePath,
    className: className,
    ...(error instanceof Error
      ? {
          errorMessage: error.message,
          errorStack: error.stack,
          errorName: error.name,
        }
      : error
        ? { error: String(error) }
        : {}),
  };

  await saveLogToDatabase("error", message, errorContext, request);
}

/**
 * Log debug message
 */
export async function dbLogDebug(
  message: string,
  context?: LogContext,
  request?: Request
): Promise<void> {
  if (process.env.NODE_ENV === "development") {
    // Add file path and class info to context if not present
    const callingInfo = getCallingFile(true);
    const enhancedContext = {
      ...context,
      filePath: context?.filePath || callingInfo.fileName,
      className: context?.className || callingInfo.className,
    };
    await saveLogToDatabase("debug", message, enhancedContext, request);
  }
}

/**
 * Log security event (suspicious activity, attacks, etc.)
 */
export async function dbLogSecurity(
  message: string,
  securityType:
    | "suspicious"
    | "attack"
    | "unauthorized"
    | "authentication_failure",
  context?: LogContext,
  request?: Request
): Promise<void> {
  const securityContext = {
    ...context,
    securityType,
    suspicious: true,
    ...(securityType === "authentication_failure" && {
      authenticationFailure: true,
    }),
    ...(securityType === "unauthorized" && { unauthorizedAccess: true }),
    ...(securityType === "attack" && { potentialAttack: true }),
  };

  await saveLogToDatabase(
    "warn",
    `[SECURITY] ${message}`,
    securityContext,
    request
  );
}

/**
 * Log performance issue (slow request, high memory, etc.)
 */
export async function dbLogPerformance(
  message: string,
  performanceType: "slow_request" | "high_memory" | "cpu_spike" | "timeout",
  metrics?: { duration?: number; memoryUsage?: number; cpuUsage?: number },
  context?: LogContext,
  request?: Request
): Promise<void> {
  const performanceContext = {
    ...context,
    performanceType,
    ...(metrics?.duration && { duration: metrics.duration }),
    ...(metrics?.memoryUsage && { memoryUsage: metrics.memoryUsage }),
    ...(metrics?.cpuUsage && { cpuUsage: metrics.cpuUsage }),
  };

  await saveLogToDatabase(
    "warn",
    `[PERFORMANCE] ${message}`,
    performanceContext,
    request
  );
}

/**
 * Log request with full monitoring (timing, metrics, security checks)
 */
export async function dbLogRequest(
  message: string,
  request: Request,
  response?: { statusCode: number; duration: number; responseSize?: number },
  context?: LogContext
): Promise<void> {
  const requestContext = {
    ...context,
    module: context?.module || "api",
    ...(response && {
      duration: response.duration,
      statusCode: response.statusCode,
      ...(response.responseSize && { responseSize: response.responseSize }),
    }),
  };

  await saveLogToDatabase("info", message, requestContext, request);
}

/**
 * Track rate limiting events
 */
export async function dbLogRateLimit(
  ip: string,
  endpoint: string,
  limit: number,
  window: number,
  request?: Request
): Promise<void> {
  await dbLogSecurity(
    `Rate limit exceeded: ${ip} on ${endpoint} (${limit} requests per ${window}ms)`,
    "suspicious",
    {
      module: "rate-limit",
      ip,
      endpoint,
      limit,
      window,
      rateLimitExceeded: true,
    },
    request
  );
}

/**
 * Log page reload events
 */
export async function dbLogPageReload(
  page: string,
  context?: { threadId?: string; userId?: string; sessionId?: string },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[PAGE RELOAD] ${page}`,
    {
      module: "frontend",
      event: "page_reload",
      page,
      ...context,
    },
    request
  );
}

/**
 * Log thread operations
 */
export async function dbLogThreadOperation(
  operation: string,
  threadId: string,
  details?: {
    action?: string;
    status?: string;
    messageCount?: number;
    duplicatesRemoved?: number;
    outputs?: any;
    categorized?: boolean;
  },
  request?: Request
): Promise<void> {
  const message = `[PAGE RELOAD] Thread ${threadId} - ${operation}`;
  const context: LogContext = {
    module: "thread",
    event: "thread_operation",
    threadId,
    operation,
    ...details,
  };

  // Add details to message if provided
  let fullMessage = message;
  if (details?.duplicatesRemoved !== undefined) {
    fullMessage += ` - After removing duplicates with outputs: ${details.duplicatesRemoved}`;
  }
  if (details?.categorized !== undefined) {
    fullMessage += ` - Categorized: ${details.categorized ? "Yes" : "No"}`;
  }

  await dbLogInfo(fullMessage, context, request);
}

/**
 * Log chat loading events
 */
export async function dbLogChatLoad(
  action: string,
  details?: {
    chatCount?: number;
    threadId?: string;
    userId?: string;
    loadedFrom?: "cache" | "database" | "api";
    loadTime?: number;
  },
  request?: Request
): Promise<void> {
  let message = `[PAGE RELOAD] ${action}`;
  if (details?.chatCount !== undefined) {
    message += `: ${details.chatCount} chats`;
  } else {
    message += ": Loaded chats";
  }

  await dbLogInfo(
    message,
    {
      module: "chat",
      event: "chat_load",
      action,
      ...details,
    },
    request
  );
}

/**
 * Log duplicate removal operations
 */
export async function dbLogDuplicateRemoval(
  threadId: string,
  details: {
    duplicatesFound: number;
    duplicatesRemoved: number;
    outputs?: any;
    method?: string;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[PAGE RELOAD] Thread ${threadId} - After removing ${details.duplicatesRemoved} duplicates with outputs`,
    {
      module: "thread",
      event: "duplicate_removal",
      threadId,
      ...details,
    },
    request
  );
}

/**
 * Log categorization operations
 */
export async function dbLogCategorization(
  threadId: string,
  details: {
    categorized: boolean;
    category?: string;
    itemsCategorized?: number;
    method?: string;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[PAGE RELOAD] Thread ${threadId} - Categorized: ${details.categorized ? "Yes" : "No"}`,
    {
      module: "thread",
      event: "categorization",
      threadId,
      ...details,
    },
    request
  );
}

/**
 * Log frontend application events (general purpose)
 */
export async function dbLogAppEvent(
  event: string,
  message: string,
  context?: LogContext,
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[${event}] ${message}`,
    {
      module: "frontend",
      event,
      ...context,
    },
    request
  );
}

/**
 * Log file/module usage with full path tracking
 */
export async function dbLogFileUsage(
  filePath: string,
  details: {
    action?: "import" | "require" | "execute" | "load" | "compile";
    importedFrom?: string;
    exports?: string[];
    imports?: string[];
    library?: string;
    subLibraries?: string[];
    dependencies?: string[];
    fileSize?: number;
    lineCount?: number;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[FILE USAGE] ${filePath} - ${details.action || "accessed"}`,
    {
      module: "file-tracking",
      event: "file_usage",
      filePath,
      ...details,
    },
    request
  );
}

/**
 * Log library usage with dependency tracking
 */
export async function dbLogLibraryUsage(
  libraryName: string,
  details: {
    version?: string;
    filePath?: string;
    importedFrom?: string;
    subLibraries?: Array<{
      name: string;
      version?: string;
      path?: string;
    }>;
    dependencies?: Array<{
      name: string;
      version?: string;
      type?: "dependency" | "devDependency" | "peerDependency";
    }>;
    usageType?: "import" | "require" | "dynamic" | "global";
    entryPoint?: string;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[LIBRARY] ${libraryName}${details.version ? `@${details.version}` : ""} - ${details.usageType || "used"}`,
    {
      module: "library-tracking",
      event: "library_usage",
      libraryName,
      ...details,
    },
    request
  );
}

/**
 * Log module dependency chain
 */
export async function dbLogDependencyChain(
  rootModule: string,
  chain: Array<{
    module: string;
    path: string;
    type?: "file" | "library" | "package" | "external";
    version?: string;
  }>,
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[DEPENDENCY CHAIN] ${rootModule} -> ${chain.length} dependencies`,
    {
      module: "dependency-tracking",
      event: "dependency_chain",
      rootModule,
      chain,
      chainLength: chain.length,
    },
    request
  );
}

/**
 * Log import/require statement tracking
 */
export async function dbLogImport(
  importStatement: string,
  details: {
    from: string;
    to: string;
    type?: "import" | "require" | "dynamic" | "static";
    items?: string[];
    defaultImport?: string;
    namespaceImport?: boolean;
    sideEffects?: boolean;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[IMPORT] ${importStatement}`,
    {
      module: "import-tracking",
      event: "import",
      importStatement,
      ...details,
    },
    request
  );
}

/**
 * Log package.json dependency analysis
 */
export async function dbLogPackageDependencies(
  packageName: string,
  dependencies: {
    production?: Array<{ name: string; version: string }>;
    development?: Array<{ name: string; version: string }>;
    peer?: Array<{ name: string; version: string }>;
    optional?: Array<{ name: string; version: string }>;
  },
  request?: Request
): Promise<void> {
  const totalDeps =
    (dependencies.production?.length || 0) +
    (dependencies.development?.length || 0) +
    (dependencies.peer?.length || 0) +
    (dependencies.optional?.length || 0);

  await dbLogInfo(
    `[PACKAGE DEPS] ${packageName} - ${totalDeps} total dependencies`,
    {
      module: "package-tracking",
      event: "package_dependencies",
      packageName,
      ...dependencies,
      totalDependencies: totalDeps,
    },
    request
  );
}

/**
 * Log module resolution tracking
 */
export async function dbLogModuleResolution(
  moduleName: string,
  details: {
    resolvedPath: string;
    originalPath: string;
    resolutionType?:
      | "node_modules"
      | "relative"
      | "absolute"
      | "alias"
      | "external";
    packageJson?: string;
    mainEntry?: string;
    exports?: string[];
    alternatives?: string[];
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[MODULE RESOLUTION] ${moduleName} -> ${details.resolvedPath}`,
    {
      module: "module-resolution",
      event: "module_resolution",
      moduleName,
      ...details,
    },
    request
  );
}

/**
 * Log build/compilation file tracking
 */
export async function dbLogBuildFile(
  filePath: string,
  details: {
    buildType?: "webpack" | "vite" | "turbopack" | "esbuild" | "rollup";
    outputPath?: string;
    size?: number;
    chunks?: string[];
    dependencies?: string[];
    loaders?: string[];
    plugins?: string[];
    compilationTime?: number;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[BUILD FILE] ${filePath}${details.size ? ` (${(details.size / 1024).toFixed(2)}KB)` : ""}`,
    {
      module: "build-tracking",
      event: "build_file",
      filePath,
      ...details,
    },
    request
  );
}

/**
 * Log runtime module loading
 */
export async function dbLogRuntimeModule(
  moduleName: string,
  details: {
    loadTime?: number;
    memoryUsage?: number;
    filePath?: string;
    exports?: string[];
    cached?: boolean;
    source?: "cache" | "filesystem" | "network";
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[RUNTIME MODULE] ${moduleName}${details.loadTime ? ` (${details.loadTime}ms)` : ""}`,
    {
      module: "runtime-tracking",
      event: "runtime_module",
      moduleName,
      ...details,
    },
    request
  );
}

/**
 * Log class usage tracking
 */
export async function dbLogClassUsage(
  className: string,
  details: {
    filePath: string;
    importedFrom?: string;
    methods?: string[];
    properties?: string[];
    instances?: number;
    usageType?: "import" | "instantiate" | "extend" | "call";
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[CLASS USAGE] ${className} - ${details.usageType || "used"}`,
    {
      module: "class-tracking",
      event: "class_usage",
      className,
      ...details,
    },
    request
  );
}

/**
 * Log function usage tracking
 */
export async function dbLogFunctionUsage(
  functionName: string,
  details: {
    filePath: string;
    className?: string;
    calledFrom?: string;
    parameters?: any[];
    returnType?: string;
    executionTime?: number;
    callCount?: number;
  },
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[FUNCTION] ${functionName}${details.executionTime ? ` (${details.executionTime}ms)` : ""}`,
    {
      module: "function-tracking",
      event: "function_usage",
      functionName,
      ...details,
    },
    request
  );
}

/**
 * Log method call tracking (class method)
 */
export async function dbLogMethodCall(
  className: string,
  methodName: string,
  details: {
    filePath: string;
    calledFrom?: string;
    instanceId?: string;
    parameters?: any[];
    returnValue?: any;
    executionTime?: number;
    error?: Error;
  },
  request?: Request
): Promise<void> {
  const level = details.error ? "error" : "info";
  const message = `[METHOD CALL] ${className}.${methodName}${details.executionTime ? ` (${details.executionTime}ms)` : ""}`;

  if (details.error) {
    await dbLogError(
      message,
      details.error,
      {
        module: "method-tracking",
        event: "method_call",
        className,
        methodName,
        ...details,
      },
      request
    );
  } else {
    await dbLogInfo(
      message,
      {
        module: "method-tracking",
        event: "method_call",
        className,
        methodName,
        ...details,
      },
      request
    );
  }
}

/**
 * Log file-to-class mapping
 */
export async function dbLogFileClassMapping(
  filePath: string,
  classes: Array<{
    name: string;
    exported: boolean;
    type?: "class" | "interface" | "type" | "enum";
    methods?: string[];
    properties?: string[];
  }>,
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[FILE-CLASS MAP] ${filePath} - ${classes.length} class(es)`,
    {
      module: "file-class-tracking",
      event: "file_class_mapping",
      filePath,
      classes,
      classCount: classes.length,
    },
    request
  );
}

/**
 * Log function-to-file mapping
 */
export async function dbLogFileFunctionMapping(
  filePath: string,
  functions: Array<{
    name: string;
    exported: boolean;
    type?: "function" | "arrow" | "method" | "async";
    parameters?: string[];
    returnType?: string;
  }>,
  request?: Request
): Promise<void> {
  await dbLogInfo(
    `[FILE-FUNCTION MAP] ${filePath} - ${functions.length} function(s)`,
    {
      module: "file-function-tracking",
      event: "file_function_mapping",
      filePath,
      functions,
      functionCount: functions.length,
    },
    request
  );
}
