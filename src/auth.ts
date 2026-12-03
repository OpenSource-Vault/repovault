import { Database, InputError } from "./resources";

export const MIN_ACCESS_KEY_LENGTH=32, MAX_ACCESS_KEY_LENGTH=1017, MAX_SESSION_DAYS=90;
export function configuredKey(key:unknown):key is string{
 return typeof key==="string"&&key.length>=MIN_ACCESS_KEY_LENGTH&&key.length<=MAX_ACCESS_KEY_LENGTH;
}
const COOKIE="__Host-repovault_session";
const ATTR="Path=/; Secure; HttpOnly; SameSite=Strict";
type Session={created_at:number;expires_at:number;duration_days:number};
function hex(bytes:Uint8Array){return Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");}
export async function matchesKey(value:unknown,key?:string){
 if(!configuredKey(key)||typeof value!=="string"||value.length<MIN_ACCESS_KEY_LENGTH||value.length>MAX_ACCESS_KEY_LENGTH)return false;
 const enc=new TextEncoder(),a=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value))),b=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(key)));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
function cookieToken(request:Request){
 const values=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
 if(values.length!==1)return null;
 const token=values[0].slice(COOKIE.length+1);
 return /^[0-9a-f]{64}$/.test(token)?token:null;
}
async function tokenHash(token:string,key:string){
 const enc=new TextEncoder();
 const hmac=await crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(new Uint8Array(await crypto.subtle.sign("HMAC",hmac,enc.encode("repovault-session-v1:"+token))));
}
async function write(db:Database,sql:string,...values:(string|number)[]){
 const r=await db.prepare(sql).bind(...values).run();if(!r.success)throw Error("Session database write failed");
}
export function sessionCookie(token:string,days:number){
 return COOKIE+"="+token+"; "+ATTR+(days?"; Max-Age="+days*86400:"");
}
export function clearCookie(){return COOKIE+"=; "+ATTR+"; Max-Age=0";}
export async function readSession(request:Request,db:Database|undefined,key?:string,now=Math.floor(Date.now()/1000)):Promise<Session|null>{
 const token=cookieToken(request);
 if(!db||!configuredKey(key)||!token)return null;
 const hash=await tokenHash(token,key);
 const q=await db.prepare("SELECT created_at,expires_at,duration_days FROM login_sessions WHERE token_hash=? AND expires_at>?").bind(hash,now).all<Session>();
 if(!q.success)throw Error("Session database read failed");
 return q.results[0]||null;
}
export async function authorized(request:Request,key?:string,db?:Database){
 const supplied=request.headers.get("Authorization");
 if(supplied!==null)return supplied.startsWith("Bearer ")&&supplied.length<=1024&&await matchesKey(supplied.slice(7),key);
 return Boolean(await readSession(request,db,key));
}
export function sameOrigin(request:Request){
 return request.headers.get("Origin")===new URL(request.url).origin;
}
export async function revokeSession(request:Request,db:Database,key:string){
 const token=cookieToken(request);
 if(token)await write(db,"DELETE FROM login_sessions WHERE token_hash=?",await tokenHash(token,key));
}
// Explicit re-authentication; never use bearer-only access to log out all browsers.
// This clears application sessions, not Cloudflare Access, API keys or remote tasks.
export async function revokeAllSessions(request:Request,db:Database,key:string,input:unknown){
 if(!sameOrigin(request)||!await readSession(request,db,key))return false;
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("无效安全请求");
 const x=input as Record<string,unknown>;
 if(Object.keys(x).length!==2||x.confirm!=="revoke-all-sessions"||typeof x.key!=="string")throw new InputError("请明确确认并重新输入访问密钥");
 if(!await matchesKey(x.key,key))return false;
 await write(db,"DELETE FROM login_sessions");
 return true;
}
export async function createSession(request:Request,db:Database,key:string,input:unknown,now=Math.floor(Date.now()/1000)){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("Invalid login request");
 const x=input as {key?:unknown;days?:unknown};
 if(typeof x.days!=="number"||!Number.isInteger(x.days)||x.days<0||x.days>MAX_SESSION_DAYS)throw new InputError("请选择 0 至 90 天");
 if(!await matchesKey(x.key,key))return null;
 const days=x.days,token=hex(crypto.getRandomValues(new Uint8Array(32))),hash=await tokenHash(token,key);
 const expires=now+(days?days*86400:43200);
 await write(db,"DELETE FROM login_sessions WHERE expires_at<=?",now);
 await revokeSession(request,db,key);
 await write(db,"INSERT INTO login_sessions(token_hash,created_at,expires_at,duration_days) VALUES (?,?,?,?)",hash,now,expires,days);
 return {cookie:sessionCookie(token,days),session:{created_at:now,expires_at:expires,duration_days:days}};
}
