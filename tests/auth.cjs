const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-auth-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {createSession,readSession,authorized,revokeSession,sameOrigin,matchesKey,configuredKey}=require(path.join(out,"auth.js"));
const worker=require(path.join(out,"index.js")).default;
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
const secret="example-only-very-long-secret-1234567890";
const url="https://repovault.example";
function req(cookie="",extra={}){return new Request(url+"/api/session",{headers:{Cookie:cookie,...extra}});}
function fixture(t){
 const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
 raw.exec(fs.readFileSync(path.join(__dirname,"../migrations/0007_login_sessions.sql"),"utf8"));
 const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
 return {db,raw};
}
test("persistent cookie is opaque, secure, bounded, digest-only in D1",async t=>{
 const {db,raw}=fixture(t);
 const result=await createSession(req(),db,secret,{key:secret,days:7},100);
 assert.match(result.cookie,/^__Host-repovault_session=[0-9a-f]{64}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800$/);
 const token=result.cookie.split(";")[0];const row=raw.prepare("SELECT * FROM login_sessions").get();
 assert.notEqual(row.token_hash,token.split("=")[1]);assert.equal(row.expires_at,604900);
 assert.equal((await readSession(req(token),db,secret,101)).duration_days,7);
 assert.equal(await readSession(req(token),db,secret,604900),null);
 assert.equal(await readSession(req(token),db,secret+"rotated",101),null);
});
test("session-only expires server-side, custom bounds and wrong secret",async t=>{
 const {db}=fixture(t);const x=await createSession(req(),db,secret,{key:secret,days:0},100);
 assert.doesNotMatch(x.cookie,/Max-Age/);assert.equal(x.session.expires_at,43300);
 await assert.rejects(createSession(req(),db,secret,{key:secret,days:91}),/90/);
 assert.equal(await createSession(req(),db,secret,{key:"wrong",days:7}),null);
});
test("logout revokes cookie; new login rotates same device; bearer compatibility",async t=>{
 const {db}=fixture(t);const a=await createSession(req(),db,secret,{key:secret,days:1});
 const token=a.cookie.split(";")[0];assert.equal(await authorized(req(token),secret,db),true);
 const b=await createSession(req(token),db,secret,{key:secret,days:30});
 assert.equal(await authorized(req(token),secret,db),false);
 const second=b.cookie.split(";")[0];assert.equal(await authorized(req(second),secret,db),true);
 await revokeSession(req(second),db,secret);assert.equal(await authorized(req(second),secret,db),false);
 assert.equal(await authorized(req("",{Authorization:"Bearer "+secret}),secret,db),true);
});
test("cookie mutations and login reject missing or foreign Origin",async t=>{
 const {db}=fixture(t),env={DB:db,REPOVAULT_ACCESS_KEY:secret};
 const payload=JSON.stringify({key:secret,days:7});
 for(const origin of [undefined,"https://evil.example"]){
  const headers={"Content-Type":"application/json",...(origin?{Origin:origin}:{})};
  const res=await worker.fetch(new Request(url+"/api/session",{method:"POST",headers,body:payload}),env);assert.equal(res.status,403);
 }
 const login=await worker.fetch(new Request(url+"/api/session",{method:"POST",headers:{"Content-Type":"application/json",Origin:url},body:payload}),env);
 assert.equal(login.status,200);
 const cookie=login.headers.get("Set-Cookie").split(";")[0];
 const status=await worker.fetch(new Request(url+"/api/configuration",{headers:{Cookie:cookie}}),env);assert.equal(status.status,200);
 const mutate=await worker.fetch(new Request(url+"/api/resources",{method:"POST",headers:{Cookie:cookie,"Content-Type":"application/json"},body:"{}"}),env);assert.equal(mutate.status,403);
 const logout=await worker.fetch(new Request(url+"/api/session",{method:"DELETE",headers:{Cookie:cookie,Origin:url}}),env);assert.equal(logout.status,200);assert.match(logout.headers.get("Set-Cookie"),/Max-Age=0/);
 const invalid=await worker.fetch(new Request(url+"/api/configuration",{headers:{Cookie:cookie}}),env);assert.equal(invalid.status,401);
});

test("access key boundaries and bearer limit agree",async()=>{
 assert.equal(configuredKey("a".repeat(31)),false);assert.equal(configuredKey("a".repeat(32)),true);
 const max="a".repeat(1017);
 assert.equal(configuredKey(max),true);assert.equal(await matchesKey(max,max),true);
 assert.equal(await authorized(req("",{Authorization:"Bearer "+max}),max),true);
 assert.equal(configuredKey("a".repeat(1018)),false);assert.equal(await matchesKey(max+"b",max+"b"),false);
});
test("all-session revocation requires same-origin current session, exact confirmation and current key",async t=>{
 const {db,raw}=fixture(t),env={DB:db,REPOVAULT_ACCESS_KEY:secret},endpoint=url+"/api/session/revoke-all";
 const a=await createSession(req(),db,secret,{key:secret,days:7}),b=await createSession(req(),db,secret,{key:secret,days:30});
 const cookie=a.cookie.split(";")[0],other=b.cookie.split(";")[0];
 const post=(headers,body)=>worker.fetch(new Request(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Origin:url,...headers},body:JSON.stringify(body)}),env);
 const body={key:secret,confirm:"revoke-all-sessions"};
 assert.equal((await post({Authorization:"Bearer "+secret},body)).status,401);
 assert.equal((await post({Cookie:cookie,Origin:"https://evil.example"},body)).status,403);
 assert.equal((await post({Cookie:cookie},{...body,key:"wrong"})).status,401);
 assert.equal((await post({Cookie:cookie},{...body,confirm:"no"})).status,400);
 assert.equal(raw.prepare("SELECT COUNT(*) n FROM login_sessions").get().n,2);
 const res=await post({Cookie:cookie},body);assert.equal(res.status,200);
 assert.match(res.headers.get("Set-Cookie"),/Max-Age=0/);assert.equal(res.headers.get("cache-control"),"no-store");
 assert.equal((await res.json()).revoked,true);
 assert.equal(await authorized(req(cookie),secret,db),false);
 assert.equal(await authorized(req(other),secret,db),false);
 assert.equal(raw.prepare("SELECT COUNT(*) n FROM login_sessions").get().n,0);
 assert.equal(await authorized(req("",{Authorization:"Bearer "+secret}),secret,db),true);
});
