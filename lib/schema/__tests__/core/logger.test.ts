/** @jest-environment node */
import {
  SCHEMA_LOG_PREFIX,
  ServerSchemaLogger,
  createInMemoryLogger,
  silentLogger,
  type ServerLoggerLoader,
} from "@/lib/schema/core/logger";

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

function fakeServerLogger() {
  const serverLogger = {
    info: jest.fn((..._args: unknown[]) => Promise.resolve()),
    warn: jest.fn((..._args: unknown[]) => Promise.resolve()),
    error: jest.fn((..._args: unknown[]) => Promise.resolve()),
  };
  const load = jest.fn<ReturnType<ServerLoggerLoader>, []>(() => Promise.resolve({ serverLogger }));
  return { serverLogger, load, logger: new ServerSchemaLogger(load) };
}

describe("ServerSchemaLogger (spec: A12 Logging)", () => {
  it("starts every message with [schema] and passes the context on", async () => {
    const { serverLogger, logger } = fakeServerLogger();
    logger.info("one", { template: "home" });
    logger.warn("two", { field: "image" });
    await flush();
    expect(SCHEMA_LOG_PREFIX).toBe("[schema]");
    expect(serverLogger.info).toHaveBeenCalledWith("[schema] one", { template: "home" });
    expect(serverLogger.warn).toHaveBeenCalledWith("[schema] two", { field: "image" });
  });

  it("sends an error as (message, undefined, context), the way serverLogger.error takes it", async () => {
    const { serverLogger, logger } = fakeServerLogger();
    logger.error("three", { node: "OfferNode" });
    await flush();
    expect(serverLogger.error).toHaveBeenCalledWith("[schema] three", undefined, { node: "OfferNode" });
  });

  it("loads serverLogger lazily, only when the first message arrives", async () => {
    const { load, logger } = fakeServerLogger();
    expect(load).not.toHaveBeenCalled();
    logger.info("first");
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("never throws when the logger cannot be loaded", async () => {
    const logger = new ServerSchemaLogger(() => Promise.reject(new Error("no logger")));
    expect(() => logger.error("x")).not.toThrow();
    await flush();
  });

  it("never throws when the loader itself throws", () => {
    const logger = new ServerSchemaLogger(() => {
      throw new Error("loader failed");
    });
    expect(() => logger.warn("x")).not.toThrow();
  });

  it("never throws when serverLogger rejects", async () => {
    const { serverLogger, logger } = fakeServerLogger();
    serverLogger.warn.mockRejectedValueOnce(new Error("disk full"));
    expect(() => logger.warn("x")).not.toThrow();
    await flush();
  });
});

describe("createInMemoryLogger", () => {
  it("keeps what it is told, in order, with the level and the context", () => {
    const logger = createInMemoryLogger();
    logger.warn("a", { field: "x" });
    logger.error("b");
    expect(logger.entries).toEqual([
      { level: "warn", message: "a", context: { field: "x" } },
      { level: "error", message: "b", context: {} },
    ]);
  });

  it("finds an entry by level and text, and clears", () => {
    const logger = createInMemoryLogger();
    logger.info("hello world");
    expect(logger.find("info", "hello")).toBeDefined();
    expect(logger.find("warn", "hello")).toBeUndefined();
    logger.clear();
    expect(logger.entries).toEqual([]);
  });
});

describe("silentLogger", () => {
  it("ignores everything", () => {
    expect(() => {
      silentLogger.info("a");
      silentLogger.warn("b");
      silentLogger.error("c");
    }).not.toThrow();
  });
});
