/**
 * Runs before every schema test file (jest.schema.config.js, setupFilesAfterEnv; A11).
 */
import { assertNoNetworkAttempts, installNetworkGuard } from "@/test/schema/networkGuard";

installNetworkGuard();

// A blocked call that the code under test caught still fails the test (A2 rule 13 means it may be caught).
afterEach(assertNoNetworkAttempts);
// Catches attempts made in afterAll hooks, after the last test.
afterAll(assertNoNetworkAttempts);
