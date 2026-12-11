"use strict";

/**
 * dotenv stand-in for schema tests: no .env file is ever loaded (jest.schema.config.js, A11).
 * lib/cms/session.ts calls dotenv.config() on import, so this must not throw.
 */
const config = () => ({ parsed: {} });

module.exports = { config, configDotenv: config, parse: () => ({}), populate: () => undefined };
