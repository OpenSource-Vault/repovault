export interface BoundStatement {
 all<T>(): Promise<{ success: boolean; results: T[] }>;
 run(): Promise<{ success: boolean; meta: { changes: number } }>;
}
export interface Database {
 prepare(sql:string):{bind(...values:(string|number)[]):BoundStatement};
 batch?(statements:BoundStatement[]):Promise<{success:boolean;results?:unknown[]}[]>;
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
export async function readInput(request: Request, maxBytes=16384): Promise<unknown> {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json" || !request.body) throw new InputError("JSON required");
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); throw new InputError("Request too large"); }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (e) {
    if (e instanceof InputError) throw e;
    throw new InputError("Invalid JSON");
  } finally { reader.releaseLock(); }
}

export async function updateResource(db: Database, id: number, input: unknown) {
  if (!Number.isSafeInteger(id) || id < 1) throw new InputError("Invalid ID");
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("Invalid data");
  const x = input as Record<string, unknown>;
  if (x.status !== "registered" && x.status !== "paused") throw new InputError("Invalid status");
  const values = normalize({ ...x, url: "https://github.com/example/placeholder" });
  const result = await db.prepare("UPDATE resources SET mode=?, category=?, tags=?, notes=?, status=? WHERE id=?").bind(values.mode, values.category, values.tags, values.notes, x.status, id).run();
  if (!result.success) throw new Error("Database update failed");
  return result.meta.changes === 1;
}
export async function exportResources(db: Database, format: string) {
  if (!["json", "csv", "md"].includes(format)) throw new InputError("Invalid export format");
  const result = await db.prepare(SELECT).bind(1001, 0).all<Record<string, unknown>>();
  if (!result.success) throw new Error("Database read failed");
  if (result.results.length > 1000) throw new InputError("Export limit: 1000 records; no partial export generated");
  return formatResourceExport(result.results,format);
}
export function formatResourceExport(rows:Record<string,unknown>[],format:string){
  if (!["json","csv","md"].includes(format)) throw new InputError("Invalid export format");
  const fields = ["id","upstream_url","mode","category","tags","notes","status","created_at"];
  const csv = (value: unknown) => {
    let s = String(value ?? "");
    if (/^[\s\uFEFF]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"','""') + '"';
  };
  const md = (value: unknown) => String(value ?? "").replace(/[\r\n]+/g," ").replace(/[\\|`*_<>\[\]#]/g, ch => "\\" + ch);
  if (format === "json") return {body: JSON.stringify({schemaVersion:1,resources:rows},null,2),type:"application/json",extension:"json"};
  if (format === "csv") return {body: [fields.join(","),...rows.map(r=>fields.map(k=>csv(r[k])).join(","))].join("\r\n"),type:"text/csv",extension:"csv"};
  return {body: "# RepoVault 资源索引\n\n"+rows.map(r=>["## "+md(r.upstream_url),"","- 模式："+md(r.mode),"- 分类："+md(r.category),"- 标签："+md(r.tags),"- 状态："+md(r.status),"- 备注："+md(r.notes),""].join("\n")).join("\n"),type:"text/markdown",extension:"md"};
}
