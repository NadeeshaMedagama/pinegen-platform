const { getMainDomain } = require("../lib/serverPublicConfig");

module.exports = {
  settings: {
    cors: {
      enabled: true,
      origin: [
        getMainDomain(),
        process.env.NEXT_PUBLIC_ALT_DOMAIN || "https://pinegen.ai/",
        "https://qa.pingen.ai",
        "https://pingen.ai",
        "http://qa.pingen.ai",
        "http://pingen.ai",
        process.env.NEXT_PUBLIC_DEV_LOCALHOST || "http://localhost:3000",
        "http://127.0.0.1:3010",
      ],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
      headers: ["Content-Type", "Authorization", "Origin", "Accept"],
      keepHeaderOnError: true,
    },
  },
};
