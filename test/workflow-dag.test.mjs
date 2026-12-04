import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDag, executeDag } from '../src/v2/workflow-dag.mjs';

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
