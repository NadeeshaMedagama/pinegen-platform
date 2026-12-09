"use strict";

/** Schema tests must never reach mongoose (jest.schema.config.js, A11). */
module.exports = require("./blockedModule").blockedModule("mongoose");
