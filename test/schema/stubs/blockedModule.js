"use strict";

/**
 * Builds the stand-in for a package that schema tests must never use (jest.schema.config.js, A11).
 * Importing it works, so a test can load code that imports the package. Using it throws: calling or
 * constructing any export, or reading a property of one.
 */

/** Keys that tooling reads without "using" the module: promise checks, pretty-printing, interop. */
const isInert = (key) =>
  typeof key === "symbol" ||
  key.startsWith("@@") ||
  ["then", "toJSON", "$$typeof", "asymmetricMatch", "nodeType", "constructor"].includes(key);

function blockedModule(packageName) {
  const fail = (what) => {
    throw new Error(`${packageName} is blocked in schema tests (${what}). Inject a fake instead.`);
  };

  const blockedExport = (name) =>
    new Proxy(function blocked() {}, {
      apply: () => fail(`${name}()`),
      construct: () => fail(`new ${name}()`),
      get: (_target, key) => (isInert(key) ? undefined : fail(`${name}.${String(key)}`)),
    });

  return new Proxy(Object.create(null), {
    get(_target, key) {
      if (key === "__esModule") return true; // so `import X from` and `import * as` read exports lazily
      if (isInert(key)) return undefined;
      return blockedExport(String(key));
    },
  });
}

module.exports = { blockedModule };
