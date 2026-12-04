/**
 * F-021: Paralel / Hibrit DAG İş Akışı Çözücü ve Yürütücü
 */

export function validateDag(nodes) {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    throw new Error('DAG en az bir düğüm (node) içermelidir.');
  }

  const byId = new Map();
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !node.id.trim()) {
      throw new Error('Her DAG düğümünün geçerli bir string id değeri olmalıdır.');
    }
    if (byId.has(node.id)) {
      throw new Error(`Tekrarlı DAG düğüm kimliği: ${node.id}`);
    }
    byId.set(node.id, {
      ...node,
      dependsOn: Array.isArray(node.dependsOn) ? [...new Set(node.dependsOn)] : []
    });
  }

  // Referans ve self-dependency kontrolü
  for (const node of byId.values()) {
    for (const depId of node.dependsOn) {
      if (depId === node.id) {
        throw new Error(`Düğüm kendisine bağımlı olamaz: ${node.id}`);
      }
      if (!byId.has(depId)) {
        throw new Error(`Eksik bağımlılık referansı: ${node.id} -> ${depId}`);
      }
    }
  }

  // Kahn algoritması ile topolojik katmanlama ve döngü (cycle) tespiti
  const inDegree = new Map();
  const dependents = new Map();
  for (const node of byId.values()) {
    inDegree.set(node.id, node.dependsOn.length);
    dependents.set(node.id, []);
  }
  for (const node of byId.values()) {
    for (const depId of node.dependsOn) {
      dependents.get(depId).push(node.id);
    }
  }

  const layers = [];
  let queue = [...inDegree.entries()]
    .filter(([, deg]) => deg === 0)
    .map(([id]) => id);

  let visited = 0;
  while (queue.length > 0) {
    layers.push(queue.map((id) => byId.get(id)));
    const nextQueue = [];
    for (const id of queue) {
      visited += 1;
      for (const childId of dependents.get(id)) {
        const nextDeg = inDegree.get(childId) - 1;
        inDegree.set(childId, nextDeg);
        if (nextDeg === 0) {
          nextQueue.push(childId);
        }
      }
    }
    queue = nextQueue;
  }

  if (visited !== byId.size) {
    throw new Error('DAG içinde döngü (cycle) tespit edildi.');
  }

  return { nodes: [...byId.values()], layers, dependents };
}

export async function executeDag(nodes, runner, { concurrency = 4, signal } = {}) {
  if (typeof runner !== 'function') {
    throw new Error('executeDag için geçerli bir runner fonksiyonu gereklidir.');
  }

  const { nodes: normalized, layers } = validateDag(nodes);
  const results = new Map();
  const limit = Math.max(1, Number(concurrency) || 1);

  for (const layer of layers) {
    if (signal?.aborted) {
      throw new Error('DAG yürütmesi iptal edildi.');
    }

    // Katman içindeki düğümleri concurrency sınırıyla paralel çalıştır
    for (let i = 0; i < layer.length; i += limit) {
      const batch = layer.slice(i, i + limit);
      const batchOutcomes = await Promise.all(
        batch.map(async (node) => {
          const upstreamOutputs = {};
          for (const depId of node.dependsOn) {
            upstreamOutputs[depId] = results.get(depId);
          }
          const output = await runner(node, { upstreamOutputs, signal });
          return [node.id, output];
        })
      );
      for (const [id, output] of batchOutcomes) {
        results.set(id, output);
      }
    }
  }

  return {
    order: normalized.map((n) => n.id),
    layers: layers.map((l) => l.map((n) => n.id)),
    results: Object.fromEntries(results)
  };
}

function ensureWorkflowTable(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      office_id TEXT NOT NULL,
      name TEXT NOT NULL,
      nodes_json TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL
    )
  `);
}

export function listWorkflows(db, officeId) {
  ensureWorkflowTable(db);
  const rows = db.prepare(
    'SELECT id, name, nodes_json, created_by, created_at FROM workflows WHERE office_id = ? ORDER BY created_at DESC LIMIT 50'
  ).all(officeId);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    nodes: JSON.parse(r.nodes_json),
    createdBy: r.created_by,
    createdAt: r.created_at
  }));
}

export function saveWorkflow(db, officeId, { name, nodes }, user) {
  const cleanName = String(name || '').trim();
  if (!cleanName || cleanName.length > 120) {
    throw new Error('Geçerli bir iş akışı adı (1-120 karakter) gereklidir.');
  }
  validateDag(nodes);
  ensureWorkflowTable(db);
  const id = `wf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO workflows (id, office_id, name, nodes_json, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, officeId, cleanName, JSON.stringify(nodes), user?.id || null, createdAt);
  return { id, name: cleanName, nodes, createdBy: user?.id || null, createdAt };
}
