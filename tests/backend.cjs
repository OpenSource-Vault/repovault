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
    const key = 'x'.repeat(40), env = { REPOVAULT_ACCESS_KEY: key, GITHUB_READ_TOKEN: 'mock-token' };
    let calls = 0;
    global.fetch = async (url, opts) => {
      calls++;
      assert.equal(opts.headers.Authorization, 'Bearer mock-token');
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
