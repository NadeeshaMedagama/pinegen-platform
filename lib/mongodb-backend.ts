import { MongoClient, Db } from "mongodb";

// Read from the environment (.env.local) so the credential never lives in source code.
const uri = process.env.MONGO_URI_BACKEND;

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

function connectBackendClient(): Promise<MongoClient> {
  const pending = client.connect();
  pending.catch(() => {
    // Prevent unhandledRejection when TLS/network fails before first await.
  });
  return pending;
}

if (!uri) {
  // Fail on first use instead of at import time, so builds and other routes
  // keep working when this variable is not set.
  clientPromise = Promise.reject(
    new Error("Please add your MONGO_URI_BACKEND to .env.local"),
  );
  clientPromise.catch(() => {
    // Surfaced to callers of connectToBackendDatabase().
  });
} else if (process.env.NODE_ENV === "development") {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  if (!(global as any)._mongoClientPromiseBackend) {
    client = new MongoClient(uri);
    (global as any)._mongoClientPromiseBackend = connectBackendClient();
  }
  clientPromise = (global as any)._mongoClientPromiseBackend;
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri);
  clientPromise = connectBackendClient();
}

export async function connectToBackendDatabase(): Promise<{
  db: Db;
  client: MongoClient;
}> {
  const client = await clientPromise;
  const db = client.db("deepseek_threads");
  return { db, client };
}

// Export a module-scoped MongoClient promise. By doing this in a
// separate module, the client can be shared across functions.
export default clientPromise;
