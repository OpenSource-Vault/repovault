import { listOrganizationRepositories } from "./github";
import { HTML, CSS, JS } from "./ui";

interface Env { REPOVAULT_ACCESS_KEY?: string; GITHUB_READ_TOKEN?: string }

async function authorized(request: Request, key?: string): Promise<boolean> {
  if (!key || key.length < 32) return false;
  const supplied = request.headers.get("Authorization");
  if (!supplied?.startsWith("Bearer ") || supplied.length > 1024) return false;
  const enc = new TextEncoder();
  const a = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(supplied.slice(7))));
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(key)));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (path === "/health") return json({ service: "repovault", version: "0.1.0-dev" });
    const assets: Record<string, [string, string]> = { "/": [HTML, "text/html"], "/style.css": [CSS, "text/css"], "/app.js": [JS, "text/javascript"] };
    if (Object.hasOwn(assets, path)) {
      const [body, type] = assets[path];
      return new Response(body, { headers: { ...headers, "Content-Type": type + "; charset=utf-8" } });
    }
    if (path !== "/api/repositories") return json({ error: "Not found" }, 404);
    if (!env.REPOVAULT_ACCESS_KEY || env.REPOVAULT_ACCESS_KEY.length < 32 || !env.GITHUB_READ_TOKEN)
      return json({ error: "Service not configured" }, 503);
    if (!(await authorized(request, env.REPOVAULT_ACCESS_KEY))) return json({ error: "Unauthorized" }, 401);
    try {
      return json({ repositories: await listOrganizationRepositories(env.GITHUB_READ_TOKEN) });
    } catch {
      return json({ error: "GitHub request failed; check authorization or rate limits" }, 502);
    }
  }
};
