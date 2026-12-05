"use strict";

/** Schema tests must never reach stripe (jest.schema.config.js, A11). */
module.exports = require("./blockedModule").blockedModule("stripe");
