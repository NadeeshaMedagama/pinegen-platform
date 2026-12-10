/**
 * Function Flow Wrapper
 * Automatically logs function executions with step-by-step tracking
 */

import { logStep, getFlowContext } from "./flowLogger";

/**
 * Wrap a function to automatically log its execution
 */
export function withFunctionLogging<T extends (...args: any[]) => any>(
  fn: T,
  functionName: string,
  category:
    | "FUNCTION"
    | "SERVICE"
    | "DATABASE"
    | "VALIDATION"
    | "AUTH"
    | "EMAIL"
    | "API" = "FUNCTION"
): T {
  return (async (...args: any[]) => {
    // Try to get flowId from the last argument or context
    let flowId: string | undefined;

    // Check if last argument is a flowId string
    if (
      args.length > 0 &&
      typeof args[args.length - 1] === "string" &&
      args[args.length - 1].startsWith("flow_")
    ) {
      flowId = args[args.length - 1];
    }

    // If no flowId, try to create one from context (for standalone functions)
    if (!flowId) {
      // For now, we'll log without flow context if none exists
      // This allows functions to be logged even outside of route flows
      const timestamp = Date.now();
      flowId = `standalone_${timestamp}_${Math.random().toString(36).substr(2, 9)}`;
    }

    const startTime = Date.now();

    // Log function entry
    logStep(flowId, category, `Function called: ${functionName}`, "pending", {
      functionName,
      args: sanitizeArgs(args),
    });

    try {
      // Execute function
      const result = await fn(...args);
      const duration = Date.now() - startTime;

      // Log function success
      logStep(
        flowId,
        category,
        `Function completed: ${functionName}`,
        "success",
        {
          functionName,
          duration,
          resultType: typeof result,
        },
        undefined,
        undefined,
        sanitizeResult(result)
      );

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      // Log function failure
      logStep(
        flowId,
        category,
        `Function failed: ${functionName}`,
        "failure",
        {
          functionName,
          duration,
        },
        error
      );

      throw error;
    }
  }) as T;
}

/**
 * Sanitize function arguments for logging
 */
function sanitizeArgs(args: any[]): any[] {
  return args.map((arg) => {
    if (arg === null || arg === undefined) return arg;

    if (typeof arg === "string") {
      // Mask sensitive data
      if (
        arg.length > 0 &&
        (arg.toLowerCase().includes("password") ||
          arg.toLowerCase().includes("token") ||
          arg.toLowerCase().includes("secret") ||
          arg.toLowerCase().includes("key"))
      ) {
        return "[REDACTED]";
      }
      // Truncate long strings
      if (arg.length > 200) {
        return arg.substring(0, 200) + "... [truncated]";
      }
      return arg;
    }

    if (typeof arg === "object") {
      if (arg instanceof Request || arg instanceof Response) {
        return `[${arg.constructor.name}]`;
      }

      // Limit object depth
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
 * Sanitize function result for logging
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
    if (result instanceof Response) {
      return {
        status: result.status,
        statusText: result.statusText,
        headers: Object.fromEntries(result.headers.entries()),
      };
    }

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

/**
 * Decorator-style wrapper for class methods
 */
export function logMethod(
  category:
    | "FUNCTION"
    | "SERVICE"
    | "DATABASE"
    | "VALIDATION"
    | "AUTH"
    | "EMAIL"
    | "API" = "FUNCTION"
) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const functionName = `${target.constructor.name}.${propertyKey}`;
      const wrapped = withFunctionLogging(
        originalMethod.bind(this),
        functionName,
        category
      );
      return wrapped(...args);
    };

    return descriptor;
  };
}

/**
 * Helper to manually log a function call (when decorators aren't possible)
 */
export function logFunctionCall(
  flowId: string,
  functionName: string,
  category:
    | "FUNCTION"
    | "SERVICE"
    | "DATABASE"
    | "VALIDATION"
    | "AUTH"
    | "EMAIL"
    | "API",
  description: string,
  status: "success" | "failure" = "success",
  metadata?: Record<string, any>,
  error?: Error
): void {
  logStep(
    flowId,
    category,
    `${functionName}: ${description}`,
    status,
    metadata,
    error
  );
}
