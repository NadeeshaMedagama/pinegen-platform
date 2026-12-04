#!/usr/bin/env node

/**
 * Script to verify all 97 redirects against Production or Localhost.
 *
 * Usage:
 *   node scripts/verify-97-redirects.js
 *   node scripts/verify-97-redirects.js https://www.pinegen.ai
 *   node scripts/verify-97-redirects.js http://localhost:3000
 */

const http = require("http");
const https = require("https");
const data = require("./test-97-redirects-data.json");

const targetOrigin = process.argv[2] || "https://www.pinegen.ai";
const isHttps = targetOrigin.startsWith("https:");
const httpModule = isHttps ? https : http;

async function checkUrl(item) {
  return new Promise((resolve) => {
    // Preserve exact characters in the path
    const url = new URL(item.from, targetOrigin);
    const options = {
      method: "HEAD",
      headers: {
        "User-Agent": "RedirectTester/1.0",
      },
    };

    const req = httpModule.request(url, options, (res) => {
      resolve({
        id: item.id,
        group: item.group,
        from: item.from,
        expected: item.to,
        status: res.statusCode,
        location: res.headers.location || null,
      });
    });

    req.on("error", (e) =>
      resolve({
        id: item.id,
        group: item.group,
        from: item.from,
        expected: item.to,
        status: `ERR: ${e.message}`,
        location: null,
      })
    );

    req.setTimeout(6000, () => {
      req.destroy();
      resolve({
        id: item.id,
        group: item.group,
        from: item.from,
        expected: item.to,
        status: "TIMEOUT",
        location: null,
      });
    });

    req.end();
  });
}

(async () => {
  console.log(`\n======================================================`);
  console.log(`  VERIFYING 97 REDIRECTS AGAINST: ${targetOrigin}`);
  console.log(`======================================================\n`);

  const results = [];
  const concurrency = 6;
  for (let i = 0; i < data.length; i += concurrency) {
    const batch = data.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map(checkUrl));
    results.push(...batchResults);
    process.stdout.write(`Checked ${results.length}/${data.length}...\r`);
  }

  let passed = 0;
  const failed = [];

  for (const r of results) {
    const loc = r.location
      ? r.location.replace(/^https?:\/\/[^\/]+/, "")
      : "";
    const isMatch =
      loc === r.expected ||
      loc === `${r.expected}/` ||
      (r.expected.endsWith("/") && loc === r.expected.slice(0, -1));

    if (isMatch && (r.status === 301 || r.status === 308 || r.status === 307)) {
      passed++;
    } else {
      failed.push({ ...r, normalizedLocation: loc });
    }
  }

  console.log(`\n\n----------------- RESULTS -----------------`);
  console.log(`✅ PASSED: ${passed} / ${data.length}`);
  console.log(`❌ FAILED: ${failed.length} / ${data.length}`);

  if (failed.length > 0) {
    console.log(`\nFailed Items:`);
    for (const f of failed) {
      console.log(`-------------------------------------------`);
      console.log(`[#${f.id}] [${f.group}]`);
      console.log(`  From:     ${f.from}`);
      console.log(`  Expected: ${f.expected}`);
      console.log(`  Status:   ${f.status}`);
      console.log(`  Location: ${f.location || "(none)"}`);
    }
  } else {
    console.log(`\n🎉 All 97 redirects passed successfully!`);
  }
  console.log(`===========================================\n`);
})();
