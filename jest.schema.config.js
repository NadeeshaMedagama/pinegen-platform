/**
 * Hermetic Jest config for the schema platform (rule A11 of the internal schema-platform build prompt).
 * Run it with `npm run test:schema`.
 *
 * Never run the default config (`npm test`, `jest`) for schema work: it uses next/jest, which
 * loads the real .env files, and some existing tests reach live MongoDB, Stripe and Supabase.
 *
 * How this config keeps tests away from live services:
 * - No next/jest, so no .env file is loaded. `dotenv` is stubbed too (lib/cms/session.ts calls it on import).
 * - test/schema/setup.ts makes `fetch` and every outgoing socket throw "network blocked in schema tests",
 *   and fails any test that tried the network, even when the code under test caught the error.
 * - mongodb, mongoose, @supabase/supabase-js and stripe resolve to stubs that throw when used.
 *
 * Module resolution matches the default config, because CI runs the schema tests there too:
 * `@/` → repo root, bare root imports such as `lib/x` (tsconfig paths "*"), and `server-only` → empty.
 * The rules for writing schema tests are in docs/schema-platform/DECISIONS.md ("Test harness rules").
 */
const fs = require("node:fs");
const path = require("node:path");

const stub = (name) => `<rootDir>/test/schema/stubs/${name}.js`;

/** The schema code and its tests. A folder becomes a root once it exists (later phases add them). */
const roots = ["lib/schema", "lib/currency", "lib/pricing", "app/components/seo", "test/schema"]
  .filter((dir) => fs.existsSync(path.join(__dirname, dir)))
  .map((dir) => `<rootDir>/${dir}`);

/** @type {import('jest').Config} */
module.exports = {
  rootDir: __dirname,
  displayName: "schema",
  roots,
  testEnvironment: "node",
  testMatch: [
    "**/__tests__/**/*.[jt]s?(x)",
    "**/?(*.)+(spec|test).[jt]s?(x)",
    // The harness smoke test: outside __tests__ so CI's default config never runs it.
    "**/test/schema/**/*.smoke.[jt]s",
  ],
  testPathIgnorePatterns: ["/node_modules/"],
  transform: {
    "^.+\\.[jt]sx?$": ["ts-jest", { tsconfig: "<rootDir>/tsconfig.json" }],
  },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  modulePaths: ["<rootDir>"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^server-only$": stub("empty"),
    "^dotenv(/.*)?$": stub("dotenv"),
    "^mongodb(/.*)?$": stub("mongodb"),
    "^mongoose(/.*)?$": stub("mongoose"),
    "^@supabase/supabase-js(/.*)?$": stub("supabase-js"),
    "^stripe(/.*)?$": stub("stripe"),
  },
  setupFilesAfterEnv: ["<rootDir>/test/schema/setup.ts"],
};
