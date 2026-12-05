"use strict";

/** Schema tests must never reach @supabase/supabase-js (jest.schema.config.js, A11). */
module.exports = require("./blockedModule").blockedModule("@supabase/supabase-js");
