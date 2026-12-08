/**
 * Network guard for the schema tests (jest.schema.config.js, A11). test/schema/setup.ts installs it
 * before every test file. Tests import `takeBlockedNetworkAttempts` only when they expect a block.
 */
import net from "node:net";

export const NETWORK_BLOCKED = "network blocked in schema tests";

type SocketConnect = (this: net.Socket, ...args: unknown[]) => net.Socket;

/** Blocked attempts not yet checked, oldest first. One list per test file (Jest gives each file its own modules). */
const attempts: string[] = [];

function block(what: string): Error {
  attempts.push(what);
  return new Error(`${NETWORK_BLOCKED}: ${what}`);
}

function describeFetchTarget(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

/** net.connect() passes its normalised arguments as one array, so look inside it. */
function describeSocketTarget(args: unknown[]): string {
  const first: unknown = Array.isArray(args[0]) ? args[0][0] : args[0];
  if (typeof first === "object" && first !== null) {
    const { host, port, path } = first as { host?: unknown; port?: unknown; path?: unknown };
    if (host !== undefined || port !== undefined) return `${String(host ?? "localhost")}:${String(port ?? "?")}`;
    if (path !== undefined) return `ipc ${String(path)}`;
  }
  if (typeof first === "number" || typeof first === "string") {
    return typeof args[1] === "string" ? `${args[1]}:${first}` : String(first);
  }
  return "unknown target";
}

/**
 * Blocks `fetch` and every outgoing socket. Each fails the way a real network error does, so the
 * caller's own error handling runs: `fetch` rejects, and a socket emits "error". The socket patch
 * covers http, https, tls, net, undici and WebSocket, so clients that don't use `fetch` are blocked too.
 * Node core modules are shared by all the test files in a worker, so each file re-installs the patch.
 */
export function installNetworkGuard(): void {
  globalThis.fetch = (input: RequestInfo | URL): Promise<Response> =>
    Promise.reject(block(`fetch(${describeFetchTarget(input)})`));

  const blockedConnect: SocketConnect = function blockedConnect(...args) {
    const error = block(`socket connect to ${describeSocketTarget(args)}`);
    process.nextTick(() => this.destroy(error));
    return this;
  };
  (net.Socket.prototype as unknown as { connect: SocketConnect }).connect = blockedConnect;
}

/** Returns the blocked attempts and forgets them. For tests that expect a block. */
export function takeBlockedNetworkAttempts(): string[] {
  return attempts.splice(0, attempts.length);
}

/**
 * Throws if anything tried the network since the last check, and forgets the attempts.
 * Schema code never throws (A2 rule 13), so it may swallow a blocked call; this still fails the test.
 */
export function assertNoNetworkAttempts(): void {
  const made = takeBlockedNetworkAttempts();
  if (made.length === 0) return;
  throw new Error(
    `This test tried to reach the network (${NETWORK_BLOCKED}). Inject a fake instead:\n  - ${made.join("\n  - ")}`,
  );
}
