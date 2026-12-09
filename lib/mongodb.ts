import {
  MongoClient,
  MongoClientOptions,
  UpdateResult,
  DeleteResult,
  Document,
  Db,
  Collection,
} from "mongodb";
import { serverLogger } from "./serverLogger";

// MongoDB URI will be checked at runtime in connectToDatabase()
// This prevents build-time errors when keys are not available
const options: MongoClientOptions = {
  maxPoolSize: 5, // Reduced from 10 to prevent connection exhaustion
  minPoolSize: 1, // Keep at least 1 connection alive
  serverSelectionTimeoutMS: 10000, // Increased from 5000 to 10000
  socketTimeoutMS: 30000, // Reduced from 45000 to 30000
  connectTimeoutMS: 15000, // Increased from 10000 to 15000
  retryWrites: true,
  retryReads: true,
  maxIdleTimeMS: 30000, // Close idle connections after 30 seconds
  heartbeatFrequencyMS: 10000, // Check connection health every 10 seconds
  // V9 fix: disable command monitoring in production. With monitorCommands: true
  // the driver emits commandStarted events that include the full query document -
  // meaning session tokens, email addresses, and one-time auth codes would be
  // forwarded to any APM/observability listener. Safe to enable in development only.
  monitorCommands: process.env.NODE_ENV === "development",
};

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;
let isConnecting = false;

// Define interfaces for our collections
export interface SupportMessage {
  createdAt: Date;
  text: string;
  from: "user" | "admin";
  hasUnread?: boolean; // Only relevant for user messages
}

export interface SupportChat {
  _id?: string;
  messages: SupportMessage[];
  email?: string;
  userId?: string;
  anonId?: string;
  userType: string;
  updatedAt: Date;
  hasUnread: boolean; // Derived from user messages with hasUnread: true
  lastMessageTime?: Date;
  unreadCount?: number; // Count of user messages with hasUnread: true
}

export interface UserTracking {
  _id?: string;
  lastVisit: Date;
  email?: string;
  userId?: string;
  ip?: string;
  deviceType?: string;
  clicks?: number;
  promptInputs?: string[];
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
}

// Type for the database connection
export interface DatabaseConnection {
  client: MongoClient | null;
  db: Db;
}

// Connection retry function with exponential backoff
async function connectWithRetry(
  client: MongoClient,
  maxRetries = 5,
): Promise<MongoClient> {
  let retries = 0;
  let lastError;

  while (retries < maxRetries) {
    try {
      // Log via serverLogger (Winston will display with colors)
      const { serverLogger } = await import("./serverLogger");
      await serverLogger.info(
        `MongoDB connection attempt ${retries + 1}/${maxRetries}`,
        {
          module: "mongodb",
        },
      );
      const connectedClient = await client.connect();
      await serverLogger.info("MongoDB connected successfully", {
        module: "mongodb",
      });
      return connectedClient;
    } catch (error: any) {
      lastError = error;
      retries++;
      // Log via serverLogger (Winston will display with colors)
      const { serverLogger } = await import("./serverLogger");
      await serverLogger.error(
        `MongoDB connection attempt ${retries} failed`,
        error,
        { module: "mongodb" },
      );

      if (retries >= maxRetries) {
        await serverLogger.error(
          "Failed to connect to MongoDB after max retries",
          lastError,
          {
            module: "mongodb",
          },
        );
        throw lastError;
      }

      // Exponential backoff with jitter
      const delay = Math.pow(2, retries) * 1000 + Math.random() * 1000; // 2s, 4s, 8s, 16s, 32s + random
      await serverLogger.info(`Retrying in ${Math.round(delay)}ms...`, {
        module: "mongodb",
      });
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

// Helper to detect if we're in Next.js build phase
function isBuildPhase(): boolean {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NEXT_PHASE === "phase-development-build" ||
    (typeof process.env.NEXT_BUILD !== "undefined" &&
      process.env.NEXT_BUILD === "true")
  );
}

// Initialize connection
async function initializeConnection(): Promise<MongoClient> {
  // Skip MongoDB connection during build time (Next.js build process)
  // Next.js tries to pre-render pages during build, but we don't need DB for that
  if (isBuildPhase()) {
    throw new Error(
      "MongoDB connection skipped during build time. Connection will be established at runtime.",
    );
  }

  // Check MongoDB URI at runtime
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not configured. Please add it to your .env file.",
    );
  }

  const uri = process.env.MONGODB_URI;
  if (isConnecting) {
    // Wait for existing connection attempt
    let waitCount = 0;
    const MAX_WAIT_ITERATIONS = 300; // 30 seconds max (300 * 100ms)
    const MAX_WAIT_TIME = 30000; // 30 seconds
    const startTime = Date.now();

    while (
      isConnecting &&
      waitCount < MAX_WAIT_ITERATIONS &&
      Date.now() - startTime < MAX_WAIT_TIME
    ) {
      waitCount++;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (isConnecting) {
      const { serverLogger } = await import("./serverLogger");
      await serverLogger.error(
        "MongoDB connection wait timeout - forcing reset",
        new Error("MongoDB connection wait exceeded MAX_WAIT_TIME"),
        {
          module: "mongodb",
          waitCount,
          maxWaitIterations: MAX_WAIT_ITERATIONS,
          maxWaitTime: MAX_WAIT_TIME,
        },
      );
      isConnecting = false; // Force reset
    }

    if (clientPromise) {
      return clientPromise;
    }
  }

  isConnecting = true;

  try {
    client = new MongoClient(uri, options);
    clientPromise = connectWithRetry(client);
    const result = await clientPromise;
    isConnecting = false;
    return result;
  } catch (error) {
    isConnecting = false;
    clientPromise = null;
    throw error;
  }
}

// Don't initialize connection at module load time (build time)
// Connection will be initialized lazily when connectToDatabase() is called
// This prevents build-time errors when MongoDB URI is not available
// Only initialize in development mode for HMR support
if (process.env.NODE_ENV === "development" && !isBuildPhase()) {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    globalWithMongo._mongoClientPromise = initializeConnection();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
}
// In production mode, connection will be initialized lazily in connectToDatabase()

// Function to connect to the database with proper error handling
export async function connectToDatabase() {
  // Skip MongoDB connection during build time
  // Next.js build process doesn't need database connections
  if (isBuildPhase()) {
    // Return a mock connection object that won't crash but won't work
    // This allows the build to complete without actual DB connections
    return {
      client: null,
      db: {
        collection: (name: string) => ({
          findOne: async () => null,
          find: () => ({
            toArray: async () => [],
            limit: () => ({ toArray: async () => [] }),
          }),
          insertOne: async () => ({ insertedId: null, acknowledged: true }),
          insertMany: async () => ({ insertedIds: {}, acknowledged: true }),
          updateOne: async () => ({ modifiedCount: 0, acknowledged: true }),
          updateMany: async () => ({ modifiedCount: 0, acknowledged: true }),
          deleteOne: async () => ({ deletedCount: 0, acknowledged: true }),
          deleteMany: async () => ({ deletedCount: 0, acknowledged: true }),
          countDocuments: async () => 0,
          aggregate: () => ({ toArray: async () => [] }),
        }),
        admin: () => ({
          ping: async () => ({ ok: 0 }),
          command: async () => ({ ok: 0 }),
        }),
      },
    } as any;
  }

  // Check MongoDB URI at runtime (not build time)
  if (!process.env.MONGODB_URI) {
    const error = new Error(
      "MONGODB_URI is not configured. Please add it to your .env file.",
    );
    // Only log if not in build phase
    if (typeof serverLogger !== "undefined") {
      await serverLogger.error(
        "MongoDB connection failed - URI not configured",
        error,
        {},
        undefined,
      );
    }
    throw error;
  }

  try {
    // Initialize connection lazily (only when needed, not at build time)
    if (process.env.NODE_ENV === "development") {
      // In development mode, use a global variable so that the value
      // is preserved across module reloads caused by HMR (Hot Module Replacement).
      let globalWithMongo = global as typeof globalThis & {
        _mongoClientPromise?: Promise<MongoClient>;
      };

      if (!globalWithMongo._mongoClientPromise) {
        globalWithMongo._mongoClientPromise = initializeConnection();
      }
      clientPromise = globalWithMongo._mongoClientPromise;
    } else {
      // In production mode, initialize connection on first call
      if (!clientPromise) {
        clientPromise = initializeConnection();
      }
    }

    const client = await clientPromise;

    // NOTE: The admin ping was removed - it added a redundant round-trip on every
    // request. The MongoDB driver already monitors connection health via
    // heartbeatFrequencyMS (configured above). If the connection is truly dead,
    // the next real query will surface the error and trigger a reconnect.
    const db = client.db("pinescriptAI"); // Use your database name
    return { client, db };
  } catch (error: any) {
    // CRITICAL: Log database connection failures with full context
    await serverLogger.error("MongoDB connection error", error, {
      errorMessage: error?.message,
      errorStack: error?.stack,
      errorName: error?.name,
      errorCode: error?.code,
      mongoUri: process.env.MONGODB_URI ? "***configured***" : "***missing***",
      environment: process.env.NODE_ENV,
      connectionState: {
        hasClient: !!client,
        hasClientPromise: !!clientPromise,
        isConnecting,
      },
    });

    // Reset connection on error
    clientPromise = null;
    client = null;

    // Return a minimal object that won't crash when methods are called on it
    // This allows graceful degradation instead of crashing
    return {
      client: null,
      db: {
        collection: () => ({
          find: () => ({
            sort: () => ({
              limit: () => ({
                toArray: async () => [],
              }),
              toArray: async () => [],
            }),
            limit: () => ({
              toArray: async () => [],
            }),
            toArray: async () => [],
          }),
          findOne: async () => null,
          insertOne: async () => ({ acknowledged: false, insertedId: null }),
          updateOne: async () =>
            ({
              acknowledged: false,
              matchedCount: 0,
              modifiedCount: 0,
              upsertedCount: 0,
              upsertedId: null,
            }) as UpdateResult<Document>,
          updateMany: async () =>
            ({
              acknowledged: false,
              matchedCount: 0,
              modifiedCount: 0,
              upsertedCount: 0,
              upsertedId: null,
            }) as UpdateResult<Document>,
          deleteOne: async () =>
            ({
              acknowledged: false,
              deletedCount: 0,
            }) as DeleteResult,
          deleteMany: async () =>
            ({
              acknowledged: false,
              deletedCount: 0,
            }) as DeleteResult,
          countDocuments: async () => 0,
          aggregate: () => ({
            toArray: async () => [],
          }),
        }),
      },
    };
  }
}

// Function to close the connection (useful for cleanup)
export async function closeConnection() {
  try {
    if (client) {
      await client.close();
      client = null;
      clientPromise = null;
      await serverLogger.info("MongoDB connection closed successfully");
    }
  } catch (error) {
    // Log connection close failures
    await serverLogger.error("Error closing MongoDB connection", error, {
      hadClient: !!client,
      hadClientPromise: !!clientPromise,
    });
  }
}
