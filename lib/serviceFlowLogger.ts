/**
 * Service Flow Logger
 * Utilities for logging service layer operations
 */

import { logStep } from "./flowLogger";

/**
 * Log service operation
 */
export function logServiceOperation(
  flowId: string,
  serviceName: string,
  operation: string,
  status: "success" | "failure" | "pending",
  details?: Record<string, any>,
  error?: Error,
  input?: any,
  output?: any
): void {
  logStep(
    flowId,
    "SERVICE",
    `Service ${serviceName}: ${operation}`,
    status,
    { serviceName, operation, ...details },
    error,
    input,
    output
  );
}

/**
 * Log external API call
 */
export function logExternalAPI(
  flowId: string,
  apiName: string,
  endpoint: string,
  method: string,
  status: "success" | "failure" | "pending",
  details?: Record<string, any>,
  error?: Error
): void {
  logStep(
    flowId,
    "API",
    `External API ${apiName}: ${method} ${endpoint}`,
    status,
    {
      apiName,
      endpoint,
      method,
      ...details,
    },
    error
  );
}

/**
 * Log authentication operation
 */
export function logAuthOperation(
  flowId: string,
  operation: string,
  status: "success" | "failure" | "pending",
  details?: Record<string, any>,
  error?: Error
): void {
  logStep(
    flowId,
    "AUTH",
    `Authentication: ${operation}`,
    status,
    { authOperation: operation, ...details },
    error
  );
}

/**
 * Log security event
 */
export function logSecurityEvent(
  flowId: string,
  event: string,
  severity: "low" | "medium" | "high" | "critical",
  details?: Record<string, any>
): void {
  const status =
    severity === "critical" || severity === "high" ? "failure" : "pending";

  logStep(
    flowId,
    "SECURITY",
    `Security event: ${event} (${severity})`,
    status,
    { securityEvent: event, severity, ...details }
  );
}

/**
 * Log performance metric
 */
export function logPerformance(
  flowId: string,
  metric: string,
  value: number,
  unit: string = "ms",
  details?: Record<string, any>
): void {
  logStep(
    flowId,
    "INFO",
    `Performance: ${metric} = ${value}${unit}`,
    "success",
    { metric, value, unit, ...details }
  );
}

/**
 * Wrap async function with automatic logging
 */
export function withServiceLogging<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  serviceName: string,
  operationName: string,
  flowId: string
): T {
  return (async (...args: any[]) => {
    logServiceOperation(flowId, serviceName, operationName, "pending", {
      args: sanitizeArgs(args),
    });

    const startTime = Date.now();

    try {
      const result = await fn(...args);
      const duration = Date.now() - startTime;

      logServiceOperation(
        flowId,
        serviceName,
        operationName,
        "success",
        {
          duration,
          resultType: typeof result,
        },
        undefined,
        sanitizeArgs(args),
        sanitizeResult(result)
      );

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      logServiceOperation(
        flowId,
        serviceName,
        operationName,
        "failure",
        { duration },
        error
      );

      throw error;
    }
  }) as T;
}

/**
 * Sanitize arguments for logging
 */
function sanitizeArgs(args: any[]): any[] {
  return args.map((arg) => {
    if (arg === null || arg === undefined) return arg;

    if (typeof arg === "string") {
      if (
        arg.length > 0 &&
        (arg.toLowerCase().includes("password") ||
          arg.toLowerCase().includes("token") ||
          arg.toLowerCase().includes("secret") ||
          arg.toLowerCase().includes("key"))
      ) {
        return "[REDACTED]";
      }
      if (arg.length > 200) {
        return arg.substring(0, 200) + "... [truncated]";
      }
      return arg;
    }

    if (typeof arg === "object") {
      try {
        const str = JSON.stringify(arg);
        if (str.length > 500) {
          return "[Large object - truncated]";
        }
        return JSON.parse(str);
      } catch {
        return "[Non-serializable object]";
      }
    }

    return arg;
  });
}

/**
 * Sanitize result for logging
 */
function sanitizeResult(result: any): any {
  if (result === null || result === undefined) return result;

  if (typeof result === "string") {
    if (result.length > 500) {
      return result.substring(0, 500) + "... [truncated]";
    }
    return result;
  }

  if (typeof result === "object") {
    try {
      const str = JSON.stringify(result);
      if (str.length > 1000) {
        return "[Large result object - truncated]";
      }
      return JSON.parse(str);
    } catch {
      return "[Non-serializable result]";
    }
  }

  return result;
}

