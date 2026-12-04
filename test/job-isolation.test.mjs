import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openDb } from '../src/v2/db.mjs';
import { saveJobMemory, listJobMemories } from '../src/v2/memory.mjs';

test('job_memories isolates memory strictly per job_id and office_id', () => {
  const dir = mkdtempSync(join(tmpdir(), 'syntagma-job-mem-'));
  try {
    const db = openDb(join(dir, 'test.sqlite'));
    const now = Date.now();
    db.prepare("INSERT INTO jobs(id,title,status,created,owner) VALUES('job-1','A','queued',?,'u1')").run(now);
    db.prepare("INSERT INTO jobs(id,title,status,created,owner) VALUES('job-2','B','queued',?,'u1')").run(now);

    saveJobMemory(db, 'job-1', { title: 'Gizli Not', content: 'Sadece job-1 için' }, { id: 'u1', role: 'OPERATOR' }, 'default');

    assert.equal(listJobMemories(db, 'job-1', 'default').length, 1);
    assert.equal(listJobMemories(db, 'job-2', 'default').length, 0);
    assert.throws(
      () => saveJobMemory(db, 'job-1', { title: 'X', content: 'Y' }, { id: 'v1', role: 'VIEWER' }, 'default'),
      /Görüntüleyici/
    );
    db.close();
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
});


test('QA-F021-03 cross-office HTTP access to job returns 404', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'syntagma-job-iso-http-'));
  const file = join(dir, 'v2.sqlite');
  const { buildV2 } = await import('../src/v2/server.mjs');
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

  const officeB = await (await req('admin/offices', 'POST', { name: 'Ofis B' }, cookie)).json();
  const jobRes = await req('jobs?officeId=default', 'POST', { title: 'Default Job', agents: ['atlas'], mode: 'manual' }, cookie);
  assert.equal(jobRes.status, 202);
  const { id: jobId } = await jobRes.json();

  const crossGet = await req(`jobs/${jobId}?officeId=${officeB.id}`, 'GET', {}, cookie);
  assert.equal(crossGet.status, 404);
});
