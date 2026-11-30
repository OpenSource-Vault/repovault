const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

test('read-only backend authorization and response filtering', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'repovault-test-'));
  const originalFetch = global.fetch;
  try {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '--noEmit', 'false', '--module', 'commonjs', '--moduleResolution', 'node', '--outDir', out], { cwd: path.resolve(__dirname, '..'), stdio: 'inherit' });
    const worker = require(path.join(out, 'index.js')).default;
    const key = 'x'.repeat(40), env = { REPOVAULT_ACCESS_KEY: key, GITHUB_READ_TOKEN: 'github_pat_mock_test_token_123456789' };
    let calls = 0;
    global.fetch = async (url, opts) => {
      calls++;
      assert.equal(opts.headers.Authorization, 'Bearer github_pat_mock_test_token_123456789');
      assert.match(url, /^https:\/\/api.github.com\/orgs\/OpenSource-Vault\/repos/);
      return Response.json([{ id: 1, full_name: 'OpenSource-Vault/repovault', private: true, fork: false, archived: false, secret: 'not returned' }, { id: 2, full_name: 'Other/secret' }]);
    };
    const req = (p, token, method = 'GET') => new Request('https://example.test' + p, { method, headers: token ? { Authorization: 'Bearer ' + token } : {} });
    assert.equal((await worker.fetch(req('/api/repositories'), {})).status, 503);
    assert.equal((await worker.fetch(req('/api/repositories'), env)).status, 401);
    assert.equal((await worker.fetch(req('/api/repositories', 'wrong'), env)).status, 401);
    assert.equal((await worker.fetch(req('/api/repositories', key, 'POST'), env)).status, 405);
    assert.equal(calls, 0);
    const res = await worker.fetch(req('/api/repositories', key), env);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const data = await res.json();
    assert.equal(data.repositories.length, 1);
    assert.equal(data.repositories[0].full_name, 'OpenSource-Vault/repovault');
    assert.equal(data.repositories[0].secret, undefined);
    assert.equal(calls, 1);
    global.fetch = async () => { throw Error('secret detail'); };
    const failed = await worker.fetch(req('/api/repositories', key), env);
    assert.equal(failed.status, 502);
    assert(!((await failed.text()).includes('secret detail')));
    for(const [status,code] of [[401,"invalid_token"],[403,"permission_denied"],[404,"organization_unavailable"],[429,"rate_limited"]]){
      global.fetch = async () => new Response("private upstream details", {status});
      const result = await worker.fetch(req('/api/repositories', key), env);
      assert.equal(result.status, 502);
      const body = await result.json();
      assert.equal(body.code,code);
      assert.equal(body.upstreamStatus,status);
      assert(!JSON.stringify(body).includes("private upstream details"));
    }
    const checkRead = async (code, token = env.GITHUB_READ_TOKEN) => {
      const result = await worker.fetch(req('/api/repositories', key), {...env,GITHUB_READ_TOKEN:token});
      assert.equal(result.status,502);
      assert.equal((await result.json()).code,code);
    };
    global.fetch = async () => {throw Error("do not disclose");};
    await checkRead("request_failed");
    await checkRead("invalid_token_format","Bearer "+env.GITHUB_READ_TOKEN);
    global.fetch = async () => new Response("not JSON",{status:200});
    await checkRead("invalid_json");
    global.fetch = async () => new Response(null,{status:302,headers:{location:"https://example.org/steal"}});
    await checkRead("redirect_rejected");
    let redirects=0;
    global.fetch=async(url,opts)=>{
      assert.equal(opts.headers.Authorization,"Bearer "+env.GITHUB_READ_TOKEN);
      redirects++;
      if(redirects===1)return new Response(null,{status:301,headers:{location:"https://api.github.com/organizations/362777153/repos?per_page=100&page=1"}});
      assert.match(url,/organizations\/362777153\/repos/);
      return Response.json([{id:1,full_name:"OpenSource-Vault/repovault"}]);
    };
    const followed=await worker.fetch(req('/api/repositories',key),{...env,GITHUB_READ_TOKEN:" "+env.GITHUB_READ_TOKEN+"\n"});
    assert.equal(followed.status,200);
    assert.equal(redirects,2);
    let probes=0;
    global.fetch=async(url,opts)=>{
      probes++;
      if(url.includes("/actions/workflows/")){
        assert.equal(opts.headers.Authorization,"Bearer "+env.GITHUB_READ_TOKEN);
        return Response.json({id:123,path:".github/workflows/manual-mirror.yml",state:"active"});
      }
      return Response.json([{id:1,full_name:"OpenSource-Vault/repovault"}]);
    };
    const diagEnv={...env,GITHUB_ACTIONS_TOKEN:env.GITHUB_READ_TOKEN,DB:{prepare(sql){assert.match(sql,/^SELECT/);return {bind(){return {async all(){return {success:true,results:[{resources:0,jobs:0}]}}}}}}}};
    assert.equal((await worker.fetch(req('/api/diagnostics'),diagEnv)).status,401);
    assert.equal(probes,0);
    const diag=await worker.fetch(req('/api/diagnostics',key),diagEnv);
    const checks=await diag.json();
    assert.equal(checks.database.state,"ok");
    assert.equal(checks.githubRead.count,1);
    assert.equal(checks.githubActions.state,"ok");
    assert.equal(probes,2);
    assert(!JSON.stringify(checks).includes(env.GITHUB_READ_TOKEN));
    global.fetch=async()=>new Response("private detail",{status:403});
    const failure=await worker.fetch(req('/api/diagnostics',key),{...diagEnv,DB:undefined});
    const bad=await failure.json();
    assert.equal(bad.database.state,"missing");
    assert.equal(bad.githubRead.httpStatus,403);
    assert.equal(bad.githubActions.httpStatus,403);
    assert(!JSON.stringify(bad).includes("private detail"));
    const page = await worker.fetch(req('/'), {});
    assert.equal(page.status, 200);
    assert.match(await page.text(), /RepoVault/);
    const js = await worker.fetch(req('/app.js'), {});
    assert.doesNotThrow(() => new (require('node:vm').Script)(/* compile only */ ''));
    new (require('node:vm').Script)(await js.text());
  } finally {
    global.fetch = originalFetch;
    fs.rmSync(out, { recursive: true, force: true });
  }
});
