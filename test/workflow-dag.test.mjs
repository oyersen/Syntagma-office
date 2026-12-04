import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { validateDag, executeDag } from '../src/v2/workflow-dag.mjs';
import { buildV2 } from '../src/v2/server.mjs';

test('F-021 validateDag detects cycles and missing dependencies', () => {
  assert.throws(
    () => validateDag([{ id: 'a', dependsOn: ['b'] }, { id: 'b', dependsOn: ['a'] }]),
    /döngü/i
  );
  assert.throws(
    () => validateDag([{ id: 'a', dependsOn: ['missing'] }]),
    /Eksik bağımlılık/i
  );
});

test('F-021 executeDag runs independent nodes in parallel and passes upstream outputs', async () => {
  const active = new Set();
  let maxConcurrent = 0;

  const nodes = [
    { id: 'fetch-a', dependsOn: [] },
    { id: 'fetch-b', dependsOn: [] },
    { id: 'merge', dependsOn: ['fetch-a', 'fetch-b'] }
  ];

  const outcome = await executeDag(nodes, async (node, { upstreamOutputs }) => {
    active.add(node.id);
    maxConcurrent = Math.max(maxConcurrent, active.size);
    await new Promise((r) => setTimeout(r, 20));
    active.delete(node.id);

    if (node.id === 'merge') {
      return `${upstreamOutputs['fetch-a']}+${upstreamOutputs['fetch-b']}`;
    }
    return node.id.toUpperCase();
  });

  assert.equal(maxConcurrent, 2);
  assert.deepEqual(outcome.layers, [['fetch-a', 'fetch-b'], ['merge']]);
  assert.equal(outcome.results.merge, 'FETCH-A+FETCH-B');
});


test('F-021 /api/workflows/dag/run enforces daily_live_limit 429 on live providers', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'syntagma-dag-quota-'));
  const file = join(dir, 'v2.sqlite');
  let calls = 0;
  const server = buildV2({
    file,
    env: { SYNTAGMA_ADMIN_PASSWORD: 'admin-pass-1234', ENABLE_LIVE: '1' },
    providers: {
      list: () => [{ id: 'demo', label: 'Demo', configured: true }, { id: 'ollama', label: 'Ollama', configured: true }],
      ready: (id) => id === 'demo' || id === 'ollama',
      run: async () => { calls++; return 'live-ok'; }
    },
    delay: 1
  });
  t.after(async () => { server.closeAllConnections?.(); await new Promise(r => server.close(r)); rmSync(dir, { recursive: true, force: true }); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const req = (path, method = 'GET', body, cookie) => fetch(`${base}/api/${path}`, {
    method,
    headers: { Host: `127.0.0.1:${port}`, ...(cookie ? { Cookie: cookie } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Syntagma-Request': '1' }) },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) })
  });
  const loginRes = await req('login', 'POST', { name: 'admin', password: 'admin-pass-1234' });
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];

  assert.equal((await req('admin/usage', 'PUT', { dailyLiveLimit: 1 }, cookie)).status, 200);
  const putAgent = await req('admin/agents/atlas', 'PUT', { name: 'Atlas', department: 'Strateji', role: 'planner', provider: 'ollama', desk: 'd1' }, cookie);
  assert.equal(putAgent.status, 200, JSON.stringify(await putAgent.clone().json()));

  const okRes = await req('workflows/dag/run', 'POST', { confirmLive: true, nodes: [{ id: 'n1', agentId: 'atlas', task: 'Test 1', dependsOn: [] }] }, cookie);
  assert.equal(okRes.status, 200, JSON.stringify(await okRes.clone().json()));
  assert.equal(calls, 1);

  const overRes = await req('workflows/dag/run', 'POST', { confirmLive: true, nodes: [{ id: 'n2', agentId: 'atlas', task: 'Test 2', dependsOn: [] }] }, cookie);
  assert.equal(overRes.status, 429, JSON.stringify(await overRes.clone().json()));
  assert.equal(calls, 1);
});


test('QA-F021-02 missing agentId returns 400 instead of silent fallback', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'syntagma-dag-missing-'));
  const file = join(dir, 'v2.sqlite');
  const server = buildV2({ file, env: { SYNTAGMA_ADMIN_PASSWORD: 'admin-pass-1234', ENABLE_LIVE: '0' }, delay: 1 });
  t.after(async () => { server.closeAllConnections?.(); await new Promise(r => server.close(r)); rmSync(dir, { recursive: true, force: true }); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const req = (path, method = 'GET', body, cookie) => fetch(`${base}/api/${path}`, {
    method,
    headers: { Host: `127.0.0.1:${port}`, ...(cookie ? { Cookie: cookie } : {}), ...(method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Syntagma-Request': '1' }) },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) })
  });
  const loginRes = await req('login', 'POST', { name: 'admin', password: 'admin-pass-1234' });
  const cookie = loginRes.headers.get('set-cookie').split(';')[0];
  const res = await req('workflows/dag/run', 'POST', { nodes: [{ id: 'n1', agentId: 'non-existent-agent', task: 'Test', dependsOn: [] }] }, cookie);
  assert.equal(res.status, 400);
});
