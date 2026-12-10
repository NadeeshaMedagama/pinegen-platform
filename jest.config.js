const nextJest = require("next/jest");

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: "./",
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testEnvironment: "jest-environment-jsdom",
  // Suppress Mongoose warnings about test environment
  globals: {
    "process.env.SUPPRESS_JEST_WARNINGS": "true",
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@/app/(.*)$": "<rootDir>/app/$1",
    "^@/lib/(.*)$": "<rootDir>/lib/$1",
  },
  collectCoverageFrom: [
    "app/**/*.{js,jsx,ts,tsx}",
    "lib/**/*.{js,jsx,ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!**/.next/**",
    "!**/coverage/**",
    "!**/*.config.{js,ts}",
    "!**/types/**",
    "!**/__tests__/**",
    "!**/*.test.{js,jsx,ts,tsx}",
    "!**/*.spec.{js,jsx,ts,tsx}",
  ],
  // Coverage thresholds - only enforced if DISABLE_COVERAGE_THRESHOLD is not set
  // In CI, coverage is informational only and doesn't block merging
  ...(process.env.DISABLE_COVERAGE_THRESHOLD !== "true"
    ? {
        coverageThreshold: {
          global: {
            branches: 70,
            functions: 70,
            lines: 70,
            statements: 70,
          },
        },
      }
    : {}),
  testMatch: ["**/__tests__/**/*.[jt]s?(x)", "**/?(*.)+(spec|test).[jt]s?(x)"],
  testPathIgnorePatterns: [
    "<rootDir>/.next/",
    "<rootDir>/node_modules/",
    "<rootDir>/apps/cms/.next/",
    "<rootDir>/e2e/",
  ],
  modulePathIgnorePatterns: ["<rootDir>/apps/cms/.next/"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  // Ensure output is always displayed
  silent: false,
  verbose: false, // Can be overridden by --verbose flag
  // Transform ES modules from node_modules that use ESM syntax
  transformIgnorePatterns: [
    "node_modules/(?!(next-intl|use-intl|framer-motion|@react-spring|@react-spring/web|@react-spring/three|@react-spring/zdog|@react-spring/native|@react-spring/konva|@react-spring/animated|bson|mongodb|mongoose)/)",
  ],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig);
