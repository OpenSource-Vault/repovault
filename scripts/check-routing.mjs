import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const site = "repovault.abyssinian-pulsar.workers.dev";
const access = "https://rapid-rain-15a9.cloudflareaccess.com";
export function checkTarget(config) {
  // Fail closed on extra routes, bindings, environment sections or overrides.
  const lines = config.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  assert.deepEqual(lines, [
    'name = "repovault"', 'main = "src/index.ts"', 'compatibility_date = "2025-01-01"',
    'workers_dev = true', 'preview_urls = false',
    '[[d1_databases]]', 'binding = "DB"', 'database_name = "repovault-db"',
    'database_id = "7be709c3-a5cf-498a-be01-69f29692790c"',
    '[vars]', 'MONITOR_SCHEDULER_ENABLED = "false"', 'AUTOMATION_SCHEDULER_ENABLED = "true"',
    'MONTHLY_CATALOG_ENABLED = "true"', '[triggers]', 'crons = ["*/5 * * * *"]',
    '[previews.define]', 'REPOVAULT_PREVIEW_BUILD = "true"',
    '[previews.vars]', 'REPOVAULT_PREVIEW = "true"', 'MONITOR_SCHEDULER_ENABLED = "false"',
    'AUTOMATION_SCHEDULER_ENABLED = "false"', 'MONTHLY_CATALOG_ENABLED = "false"', 'AI_ASSIST_ENABLED = "false"'
  ], "Review changes to production routing, scheduler or Worker/D1 before deployment");
}

export function checkGate(response) {
  assert.equal(response.status, 302, "Expected Cloudflare Access login redirect");
  const url = new URL(response.headers.get("location"));
  assert.equal(url.origin, access);
  assert.equal(url.username + url.password, "");
  assert.equal(url.pathname, "/cdn-cgi/access/login/" + site);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkTarget(readFileSync("wrangler.toml", "utf8"));
  for (const path of ["/", "/health", "/app.js", "/api/session"]) {
    const response = await fetch("https://" + site + path, {
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10000)
    });
    await response.body?.cancel();
    checkGate(response);
    console.log(path + " redirected to Access. Authenticated response unverified.");
  }
}
