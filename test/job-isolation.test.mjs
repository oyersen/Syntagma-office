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
    db.prepare("INSERT INTO jobs(id,title,mode,status,demo,created) VALUES('job-1','A','manual','queued',1,?)").run(now);
    db.prepare("INSERT INTO jobs(id,title,mode,status,demo,created) VALUES('job-2','B','manual','queued',1,?)").run(now);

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
