export interface Database {
  prepare(sql: string): {
    bind(...values: (string | number)[]): {
      all<T>(): Promise<{ success: boolean; results: T[] }>;
      run(): Promise<{ success: boolean; meta: { changes: number } }>;
    };
  };
}
export class InputError extends Error {}
export const INSERT = "INSERT INTO resources (upstream_url, mode, category, tags, notes) VALUES (?, ?, ?, ?, ?) ON CONFLICT(upstream_url) DO NOTHING";
export const SELECT = "SELECT id, upstream_url, mode, category, tags, notes, status, created_at FROM resources ORDER BY id DESC LIMIT ? OFFSET ?";
export function normalize(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("Invalid data");
  const x = input as Record<string, unknown>;
  if (typeof x.url !== "string" || x.url.length > 300) throw new InputError("Invalid GitHub URL");
  const match = /^https:\/\/github\.com\/([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,100})\/?$/i.exec(x.url.trim());
  if (!match) throw new InputError("Use https://github.com/OWNER/REPO");
  const repo = match[2].replace(/\.git$/i, "");
  if (!repo || repo === "." || repo === "..") throw new InputError("Invalid repository");
  const mode = x.mode;
  if (mode !== "star" && mode !== "fork" && mode !== "mirror" && mode !== "snapshot") throw new InputError("Invalid mode");
  const category = x.category ?? "other", tags = x.tags ?? "", notes = x.notes ?? "";
  if (typeof category !== "string" || !category.trim() || category.length > 60 || typeof tags !== "string" || tags.length > 300 || typeof notes !== "string" || notes.length > 2000) throw new InputError("Field length exceeded");
  return { url: "https://github.com/" + match[1].toLowerCase() + "/" + repo.toLowerCase(), mode, category: category.trim(), tags: tags.split(",").map(t => t.trim()).filter(Boolean).join(", "), notes: notes.trim() };
}
export async function register(db: Database, input: unknown) {
  const x = normalize(input);
  const result = await db.prepare(INSERT).bind(x.url, x.mode, x.category, x.tags, x.notes).run();
  if (!result.success) throw new Error("Database insert failed");
  return result.meta.changes === 1;
}
export async function listResources(db: Database, offset: number) {
  const result = await db.prepare(SELECT).bind(101, offset).all<Record<string, unknown>>();
  if (!result.success) throw new Error("Database read failed");
  return { resources: result.results.slice(0, 100), nextOffset: result.results.length > 100 ? offset + 100 : null };
}
export async function readInput(request: Request): Promise<unknown> {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json" || !request.body) throw new InputError("JSON required");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) { await reader.cancel(); throw new InputError("Request too large"); }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (e) {
    if (e instanceof InputError) throw e;
    throw new InputError("Invalid JSON");
  } finally { reader.releaseLock(); }
}
