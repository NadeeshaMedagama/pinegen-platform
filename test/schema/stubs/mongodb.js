"use strict";

/** Schema tests must never reach mongodb (jest.schema.config.js, A11). */
module.exports = require("./blockedModule").blockedModule("mongodb");
