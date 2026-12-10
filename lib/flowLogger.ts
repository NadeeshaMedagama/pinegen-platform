/**
 * Advanced Flow Logger
 * Tracks every function, route, and execution step in detail
 * Provides step-by-step flow tracking with color-coded terminal output
 */

import { serverLogger } from "./serverLogger";
import { NextRequest } from "next/server";
import callsites from "callsites";

type LogCategory =
  | "FLOW"
  | "ROUTE"
  | "FUNCTION"
  | "VALIDATION"
  | "SERVICE"
  | "DATABASE"
  | "SECURITY"
  | "AUTH"
  | "EMAIL"
  | "API"
  | "INFO"
  | "DEBUG"
  | "WARN"
  | "ERROR";

type StepStatus = "success" | "failure" | "pending" | "skipped";

interface FlowContext {
  flowId: string;
  route?: string;
  method?: string;
  userId?: string;
  email?: string;
  stepNumber: number;
  startTime: number;
  steps: FlowStep[];
}

interface FlowStep {
  stepNumber: number;
  category: LogCategory;
  functionName: string;
  fileName: string;
  className?: string;
  description: string;
  status: StepStatus;
  timestamp: Date;
  duration?: number;
  input?: any;
  output?: any;
  error?: {
    message: string;
    stack?: string;
    name: string;
  };
  metadata?: Record<string, any>;
}

// Global flow context storage (per request)
const flowContexts = new Map<string, FlowContext>();

/**
 * Generate unique flow ID
 */
function generateFlowId(): string {
  return `flow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Extract route name from Next.js compiled file path
 * Handles patterns like: .next/server/app/api/auth/login/route.js
 * or: [root-of-the-server]__7c6f01a8._.js (compiled Next.js routes)
 */
function extractRouteFromCompiledPath(filePath: string): string | null {
  try {
    // Handle Next.js compiled routes in .next directory
    if (filePath.includes(".next") || filePath.includes("app/api")) {
      // Pattern: .next/server/app/api/auth/login/route.js
      const nextMatch = filePath.match(/[\/\\]app[\/\\]api[\/\\](.+?)(?:[\/\\]route)?\.(ts|tsx|js|jsx)/);
      if (nextMatch) {
        const routePath = nextMatch[1].replace(/[\/\\]/g, "/");
        return routePath.endsWith("/route") ? `${routePath}.ts` : `${routePath}/route.ts`;
      }

      // Pattern: app/api/auth/login/route.ts
      const apiMatch = filePath.match(/app[\/\\]api[\/\\](.+?)(?:[\/\\]route)?\.(ts|tsx|js|jsx)/);
      if (apiMatch) {
        const routePath = apiMatch[1].replace(/[\/\\]/g, "/");
        return routePath.endsWith("/route") ? `${routePath}.ts` : `${routePath}/route.ts`;
      }
    }

    // Handle compiled Next.js file names like [root-of-the-server]__7c6f01a8._.js
    // These are harder to extract, so we'll try to get route from context
    if (filePath.includes("__") && filePath.includes("._.js")) {
      // This is a compiled Next.js route, we'll need to get route from flow context
      return null;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get calling function and file info
 * Improved to handle Next.js compiled routes
 */
function getCallingInfo(routeContext?: { route?: string; method?: string }): {
  fileName: string;
  functionName: string;
  className?: string;
} {
  try {
    const sites = callsites();
    const skipPatterns = [
      "node_modules",
      "flowLogger",
      "serverLogger",
      "dbLogger",
      "winston",
      "callsites",
      "globalFlowLogger",
      "routeFlowMiddleware",
    ];

    for (let i = 2; i < sites.length; i++) {
      const site = sites[i];
      const filePath = site.getFileName();
      const functionName = site.getFunctionName() || "anonymous";

      if (!filePath) continue;

      const shouldSkip = skipPatterns.some((pattern) =>
        filePath.includes(pattern)
      );
      if (shouldSkip) continue;

      // Try to extract route from compiled path first
      const routeName = extractRouteFromCompiledPath(filePath);
      if (routeName) {
        const classNameMatch = functionName.match(/^([A-Z][a-zA-Z0-9_$]*)/);
        const className = classNameMatch ? classNameMatch[1] : undefined;
        return { fileName: routeName, functionName, className };
      }

      // Extract route name for API routes (source files)
      if (filePath.includes("app/api") || filePath.includes("app\\api")) {
        const apiMatch = filePath.match(
          /app[\/\\]api[\/\\](.+?)(?:[\/\\]route)?\.(ts|tsx|js|jsx)/
        );
        if (apiMatch) {
          const routePath = apiMatch[1].replace(/[\/\\]/g, "/");
          const fileName = routePath.endsWith("/route")
            ? `${routePath}.ts`
            : `${routePath}/route.ts`;

          const classNameMatch = functionName.match(/^([A-Z][a-zA-Z0-9_$]*)/);
          const className = classNameMatch ? classNameMatch[1] : undefined;

          return { fileName, functionName, className };
        }
      }

      // If we have route context and filePath is compiled, use context
      if (routeContext?.route && (filePath.includes("__") || filePath.includes(".next"))) {
        // Extract route path from context: /api/admin/pricing -> admin/pricing/route.ts
        const routePath = routeContext.route.replace("/api/", "").replace(/^\/+/, "");
        const fileName = routePath ? `${routePath}/route.ts` : "unknown";
        const classNameMatch = functionName.match(/^([A-Z][a-zA-Z0-9_$]*)/);
        const className = classNameMatch ? classNameMatch[1] : undefined;
        return { fileName, functionName, className };
      }

      // Regular file - only if not compiled Next.js file
      if (!filePath.includes("__") && !filePath.includes(".next")) {
        const parts = filePath.split(/[/\\]/);
        const fileName = parts[parts.length - 1];
        const classNameMatch = functionName.match(/^([A-Z][a-zA-Z0-9_$]*)/);
        const className = classNameMatch ? classNameMatch[1] : undefined;
        return { fileName, functionName, className };
      }
    }

    // Fallback: use route context if available
    if (routeContext?.route) {
      const routePath = routeContext.route.replace("/api/", "").replace(/^\/+/, "");
      const fileName = routePath ? `${routePath}/route.ts` : "unknown";
      return { fileName, functionName: "handler", className: undefined };
    }

    return { fileName: "unknown", functionName: "unknown" };
  } catch {
    // Final fallback
    if (routeContext?.route) {
      const routePath = routeContext.route.replace("/api/", "").replace(/^\/+/, "");
      const fileName = routePath ? `${routePath}/route.ts` : "unknown";
      return { fileName, functionName: "handler", className: undefined };
    }
    return { fileName: "unknown", functionName: "unknown" };
  }
}

/**
 * Get color code for category
 */
function getCategoryColor(category: LogCategory): string {
  const colors: Record<LogCategory, string> = {
    FLOW: "\x1b[36m", // Cyan
    ROUTE: "\x1b[35m", // Magenta
    FUNCTION: "\x1b[34m", // Blue
    VALIDATION: "\x1b[33m", // Yellow
    SERVICE: "\x1b[32m", // Green
    DATABASE: "\x1b[36m", // Cyan
    SECURITY: "\x1b[31m", // Red
    AUTH: "\x1b[35m", // Magenta
    EMAIL: "\x1b[33m", // Yellow
    API: "\x1b[34m", // Blue
    INFO: "\x1b[37m", // White
    DEBUG: "\x1b[90m", // Gray
    WARN: "\x1b[33m", // Yellow
    ERROR: "\x1b[31m", // Red
  };
  return colors[category] || "\x1b[37m";
}

/**
 * Get status color
 */
function getStatusColor(status: StepStatus): string {
  const colors: Record<StepStatus, string> = {
    success: "\x1b[32m", // Green
    failure: "\x1b[31m", // Red
    pending: "\x1b[33m", // Yellow
    skipped: "\x1b[90m", // Gray
  };
  return colors[status] || "\x1b[37m";
}

/**
 * Reset color
 */
const RESET = "\x1b[0m";

/**
 * Format step for terminal output
 */
function formatStepForTerminal(step: FlowStep, flowId: string): string {
  const categoryColor = getCategoryColor(step.category);
  const statusColor = getStatusColor(step.status);
  const timestamp = step.timestamp.toISOString();

  const statusIcon =
    step.status === "success"
      ? "✓"
      : step.status === "failure"
        ? "✗"
        : step.status === "pending"
          ? "⏳"
          : "⊘";

  const durationStr =
    step.duration !== undefined ? ` (${step.duration}ms)` : "";

  const errorStr = step.error ? ` | Error: ${step.error.message}` : "";

  return (
    `${categoryColor}[${step.category}]${RESET} ` +
    `Step ${step.stepNumber} | ${statusColor}${statusIcon} ${step.status.toUpperCase()}${RESET} | ` +
    `${step.fileName}${step.className ? ` [${step.className}]` : ""} | ` +
    `${step.functionName} | ${step.description}${durationStr}${errorStr}`
  );
}

/**
 * Start a new flow context
 */
export function startFlow(
  route: string,
  method: string,
  request?: NextRequest
): string {
  const flowId = generateFlowId();
  const context: FlowContext = {
    flowId,
    route,
    method,
    stepNumber: 0,
    startTime: Date.now(),
    steps: [],
    ...(request && {
      userId: undefined, // Can be extracted from request if needed
      email: undefined,
    }),
  };

  flowContexts.set(flowId, context);

  // Log flow start - use route context for better file name extraction
  const callingInfo = getCallingInfo({ route, method });
  const step: FlowStep = {
    stepNumber: 0,
    category: "FLOW",
    functionName: callingInfo.functionName,
    fileName: callingInfo.fileName,
    className: callingInfo.className,
    description: `Flow started: ${method} ${route}`,
    status: "pending",
    timestamp: new Date(),
    metadata: {
      flowId,
      route,
      method,
      ip:
        request?.headers.get("x-forwarded-for") ||
        request?.headers.get("x-real-ip"),
      userAgent: request?.headers.get("user-agent"),
    },
  };

  context.steps.push(step);
  // Don't log to terminal here - let serverLogger handle it with unified format
  logStepToServerLogger(step, flowId, context);

  return flowId;
}

/**
 * Log a step in the flow
 */
export function logStep(
  flowId: string,
  category: LogCategory,
  description: string,
  status: StepStatus = "success",
  metadata?: Record<string, any>,
  error?: Error | unknown,
  input?: any,
  output?: any
): void {
  const context = flowContexts.get(flowId);
  if (!context) {
    // If no context, create a new one
    const newFlowId = generateFlowId();
    const newContext: FlowContext = {
      flowId: newFlowId,
      stepNumber: 0,
      startTime: Date.now(),
      steps: [],
    };
    flowContexts.set(newFlowId, newContext);
    logStep(
      newFlowId,
      category,
      description,
      status,
      metadata,
      error,
      input,
      output
    );
    return;
  }

  context.stepNumber++;
  const callingInfo = getCallingInfo({ route: context.route, method: context.method });
  const stepStartTime = Date.now();

  const step: FlowStep = {
    stepNumber: context.stepNumber,
    category,
    functionName: callingInfo.functionName,
    fileName: callingInfo.fileName,
    className: callingInfo.className,
    description,
    status,
    timestamp: new Date(),
    ...(input !== undefined && { input: sanitizeForLogging(input) }),
    ...(output !== undefined && { output: sanitizeForLogging(output) }),
    ...(error && {
      error: {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        name: error instanceof Error ? error.name : "Error",
      },
    }),
    ...(metadata && { metadata }),
  };

  // Calculate duration if this is a completion
  if (status === "success" || status === "failure") {
    const lastStep = context.steps[context.steps.length - 1];
    if (lastStep && lastStep.status === "pending") {
      lastStep.duration = stepStartTime - lastStep.timestamp.getTime();
      lastStep.status = status;
    }
    step.duration = 0; // This step just completed
  }

  context.steps.push(step);
  
  // Log to serverLogger with unified format (removes duplicate console.log)
  logStepToServerLogger(step, flowId, context);
}

/**
 * Log step to serverLogger with unified format
 * This is the single source of truth for all logging
 */
function logStepToServerLogger(step: FlowStep, flowId: string, context: FlowContext): void {
  const level =
    step.status === "failure"
      ? "error"
      : step.category === "SECURITY" || step.category === "WARN"
        ? "warn"
        : step.category === "DEBUG"
          ? "debug"
          : "info";

  // Build comprehensive message with all details
  const statusIcon =
    step.status === "success"
      ? "✓"
      : step.status === "failure"
        ? "✗"
        : step.status === "pending"
          ? "⏳"
          : "⊘";

  const durationStr = step.duration !== undefined ? ` (${step.duration}ms)` : "";
  const metadataStr = step.metadata && Object.keys(step.metadata).length > 0
    ? ` | ${JSON.stringify(step.metadata).substring(0, 200)}`
    : "";

  const message = `[${step.category}] Step ${step.stepNumber} | ${statusIcon} ${step.status.toUpperCase()}${durationStr} | ${step.functionName} | ${step.description}${metadataStr}`;

  const logContext = {
    module: step.category.toLowerCase(),
    flowId,
    stepNumber: step.stepNumber,
    functionName: step.functionName,
    fileName: step.fileName,
    className: step.className,
    status: step.status,
    category: step.category,
    route: context.route,
    method: context.method,
    duration: step.duration,
    ...step.metadata,
    ...(step.error && {
      error:
        step.error instanceof Error
          ? {
              message: step.error.message,
              stack: step.error.stack,
              name: step.error.name,
            }
          : step.error,
    }),
  };

  if (step.status === "failure" && step.error) {
    // step.error is already an object with message, stack, name
    const errorObj = new Error(step.error.message || step.description);
    if (step.error.stack) {
      errorObj.stack = step.error.stack;
    }
    if (step.error.name) {
      errorObj.name = step.error.name;
    }
    serverLogger.error(message, errorObj, logContext);
  } else {
    serverLogger[level](message, logContext);
  }
}

/**
 * Log step to terminal with color coding
 * NOTE: This is now handled by serverLogger's Winston formatter
 * Kept for backward compatibility but not used
 */
function logStepToTerminal(step: FlowStep, flowId: string): void {
  // Deprecated - logging is now handled by serverLogger
  // This function is kept for compatibility but does nothing
  // All logging goes through logStepToServerLogger which uses Winston
}

/**
 * Sanitize data for logging (prevent logging sensitive info)
 */
function sanitizeForLogging(data: any): any {
  if (data === null || data === undefined) return data;

  if (typeof data === "string") {
    // Mask passwords, tokens, etc.
    if (
      data.length > 0 &&
      (data.includes("password") ||
        data.includes("token") ||
        data.includes("secret") ||
        data.includes("key"))
    ) {
      return "[REDACTED]";
    }
    // Truncate very long strings
    if (data.length > 500) {
      return data.substring(0, 500) + "... [truncated]";
    }
    return data;
  }

  if (typeof data === "object") {
    if (Array.isArray(data)) {
      return data.map(sanitizeForLogging).slice(0, 10); // Limit array size
    }

    const sanitized: any = {};
    const sensitiveKeys = [
      "password",
      "token",
      "secret",
      "key",
      "auth",
      "credential",
    ];

    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some((sk) => lowerKey.includes(sk))) {
        sanitized[key] = "[REDACTED]";
      } else {
        sanitized[key] = sanitizeForLogging(value);
      }
    }
    return sanitized;
  }

  return data;
}

/**
 * End flow and log summary
 */
export function endFlow(flowId: string, status: StepStatus = "success"): void {
  const context = flowContexts.get(flowId);
  if (!context) return;

  const totalDuration = Date.now() - context.startTime;
  const successCount = context.steps.filter(
    (s) => s.status === "success"
  ).length;
  const failureCount = context.steps.filter(
    (s) => s.status === "failure"
  ).length;

  const summary: FlowStep = {
    stepNumber: context.stepNumber + 1,
    category: "FLOW",
    functionName: "endFlow",
    fileName: context.route || "unknown",
    description: `Flow completed: ${context.method} ${context.route} | Total: ${context.steps.length} steps | Success: ${successCount} | Failures: ${failureCount} | Duration: ${totalDuration}ms`,
    status,
    timestamp: new Date(),
    duration: totalDuration,
    metadata: {
      totalSteps: context.steps.length,
      successCount,
      failureCount,
      route: context.route,
      method: context.method,
    },
  };

  // Log summary to serverLogger with unified format
  const summaryMessage = `[FLOW] Step ${summary.stepNumber} | ✓ ${summary.status.toUpperCase()} | Flow completed: ${context.method} ${context.route} | Total: ${context.steps.length} steps | Success: ${successCount} | Failures: ${failureCount} | Duration: ${totalDuration}ms`;
  
  serverLogger.info(summaryMessage, {
    module: "flow",
    flowId,
    route: context.route,
    method: context.method,
    totalSteps: context.steps.length,
    successCount,
    failureCount,
    totalDuration,
    stepNumber: summary.stepNumber,
    status: summary.status,
    category: "FLOW",
    fileName: summary.fileName,
    functionName: summary.functionName,
  });

  // Clean up after a delay (keep for potential debugging)
  setTimeout(() => {
    flowContexts.delete(flowId);
  }, 60000); // Keep for 1 minute
}

/**
 * Get flow context
 */
export function getFlowContext(flowId: string): FlowContext | undefined {
  return flowContexts.get(flowId);
}

/**
 * Helper: Log route hit
 */
export function logRouteHit(
  flowId: string,
  route: string,
  method: string,
  request?: NextRequest
): void {
  logStep(flowId, "ROUTE", `Route hit: ${method} ${route}`, "success", {
    route,
    method,
    ip:
      request?.headers.get("x-forwarded-for") ||
      request?.headers.get("x-real-ip"),
    userAgent: request?.headers.get("user-agent"),
  });
}

/**
 * Helper: Log validation step
 */
export function logValidation(
  flowId: string,
  step: string,
  status: StepStatus,
  details?: any
): void {
  logStep(flowId, "VALIDATION", `Validation: ${step}`, status, {
    validationStep: step,
    ...details,
  });
}

/**
 * Helper: Log service execution
 */
export function logService(
  flowId: string,
  serviceName: string,
  action: string,
  status: StepStatus,
  details?: any
): void {
  logStep(flowId, "SERVICE", `Service: ${serviceName} - ${action}`, status, {
    serviceName,
    action,
    ...details,
  });
}

/**
 * Helper: Log database operation
 */
export function logDatabase(
  flowId: string,
  operation: string,
  collection: string,
  status: StepStatus,
  details?: any
): void {
  logStep(
    flowId,
    "DATABASE",
    `Database: ${operation} on ${collection}`,
    status,
    { operation, collection, ...details }
  );
}

/**
 * Helper: Log security event
 */
export function logSecurity(
  flowId: string,
  event: string,
  status: StepStatus,
  details?: any
): void {
  logStep(flowId, "SECURITY", `Security: ${event}`, status, {
    securityEvent: event,
    ...details,
  });
}

/**
 * Helper: Log authentication step
 */
export function logAuth(
  flowId: string,
  step: string,
  status: StepStatus,
  details?: any
): void {
  logStep(flowId, "AUTH", `Authentication: ${step}`, status, {
    authStep: step,
    ...details,
  });
}

/**
 * Helper: Log email operation
 */
export function logEmail(
  flowId: string,
  action: string,
  status: StepStatus,
  details?: any
): void {
  logStep(flowId, "EMAIL", `Email: ${action}`, status, {
    emailAction: action,
    ...details,
  });
}
