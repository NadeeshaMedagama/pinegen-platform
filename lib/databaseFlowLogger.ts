/**
 * Database Flow Logger
 * Automatically logs all database operations with flow tracking
 */

import { logStep, getFlowContext } from "./flowLogger";
import { Collection, Db, MongoClient } from "mongodb";

type DatabaseOperation =
  | "findOne"
  | "find"
  | "insertOne"
  | "insertMany"
  | "updateOne"
  | "updateMany"
  | "deleteOne"
  | "deleteMany"
  | "aggregate"
  | "countDocuments"
  | "distinct";

/**
 * Wrap database collection operations with automatic logging
 */
export function withDatabaseLogging<T extends Collection>(
  collection: T,
  collectionName: string,
  flowId: string
): T {
  const handler = {
    get(target: T, prop: string | symbol) {
      const original = (target as any)[prop];

      if (
        typeof original === "function" &&
        [
          "findOne",
          "find",
          "insertOne",
          "insertMany",
          "updateOne",
          "updateMany",
          "deleteOne",
          "deleteMany",
          "aggregate",
          "countDocuments",
          "distinct",
        ].includes(prop as string)
      ) {
        return async function (...args: any[]) {
          const operation = prop as DatabaseOperation;
          const startTime = Date.now();

          // Log operation start
          logStep(
            flowId,
            "DATABASE",
            `Database ${operation} on ${collectionName}`,
            "pending",
            {
              operation,
              collection: collectionName,
              query: sanitizeQuery(args[0]),
            }
          );

          try {
            const result = await original.apply(target, args);
            const duration = Date.now() - startTime;

            // Log success
            logStep(
              flowId,
              "DATABASE",
              `Database ${operation} completed on ${collectionName}`,
              "success",
              {
                operation,
                collection: collectionName,
                duration,
                ...(operation === "findOne" && { found: !!result }),
                ...(operation === "find" && {
                  count: result ? (await result.toArray()).length : 0,
                }),
                ...(operation === "insertOne" && {
                  insertedId: (result as any)?.insertedId,
                }),
                ...(operation === "updateOne" && {
                  matchedCount: (result as any)?.matchedCount,
                  modifiedCount: (result as any)?.modifiedCount,
                }),
                ...(operation === "deleteOne" && {
                  deletedCount: (result as any)?.deletedCount,
                }),
              }
            );

            return result;
          } catch (error) {
            const duration = Date.now() - startTime;

            // Log failure
            logStep(
              flowId,
              "DATABASE",
              `Database ${operation} failed on ${collectionName}`,
              "failure",
              {
                operation,
                collection: collectionName,
                duration,
              },
              error
            );

            throw error;
          }
        };
      }

      return original;
    },
  };

  return new Proxy(collection, handler) as T;
}

/**
 * Wrap database connection with logging
 */
export function withDatabaseConnectionLogging(
  db: Db,
  flowId: string
): Db {
  const handler = {
    get(target: Db, prop: string | symbol) {
      const original = (target as any)[prop];

      if (prop === "collection") {
        return function (name: string) {
          logStep(
            flowId,
            "DATABASE",
            `Accessing collection: ${name}`,
            "success",
            { collection: name }
          );

          const collection = original.call(target, name);
          return withDatabaseLogging(collection, name, flowId);
        };
      }

      return original;
    },
  };

  return new Proxy(db, handler) as Db;
}

/**
 * Sanitize query for logging (remove sensitive data)
 */
function sanitizeQuery(query: any): any {
  if (!query || typeof query !== "object") return query;

  const sanitized: any = {};
  const sensitiveKeys = ["password", "token", "secret", "key", "auth", "credential"];

  for (const [key, value] of Object.entries(query)) {
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some((sk) => lowerKey.includes(sk))) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      sanitized[key] = sanitizeQuery(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Helper to manually log database operations
 */
export function logDatabaseOperation(
  flowId: string,
  operation: DatabaseOperation,
  collection: string,
  status: "success" | "failure" | "pending",
  details?: Record<string, any>,
  error?: Error
): void {
  logStep(
    flowId,
    "DATABASE",
    `Database ${operation} on ${collection}`,
    status,
    { operation, collection, ...details },
    error
  );
}

