/**
 * F-021: Workflow Studio — Paralel / Hibrit DAG Tasarımcı ve Yürütücü Paneli
 */

export function createWorkflowStudio({ container, api, toast }) {
  if (!container) return null;

  const state = {
    nodes: [
      { id: 'analiz', role: 'analyst', task: 'Gereksinimleri çıkar', dependsOn: [] },
      { id: 'tasarim', role: 'architect', task: 'Veri şemasını tasarla', dependsOn: [] },
      { id: 'uygulama', role: 'developer', task: 'Modülü birleştir', dependsOn: ['analiz', 'tasarim'] }
    ],
    layers: [],
    results: null,
    saved: [],
    useManager: false
  };

  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') node.className = v;
      else node.setAttribute(k, v);
    }
    if (text) node.textContent = text;
    return node;
  }

  async function runAction(endpoint, successMsg) {
    try {
      const res = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify({ nodes: state.nodes, concurrency: 4 })
      });
      if (res.layers) state.layers = res.layers;
      if (res.results) state.results = res.results;
      toast?.success?.(successMsg);
      render();
    } catch (err) {
      toast?.error?.(err?.message || 'DAG işlemi başarısız.');
    }
  }

  function render() {
    container.innerHTML = '';

    const header = el('div', { className: 'ws-header' });
    header.appendChild(el('h3', {}, 'Workflow Studio (Paralel DAG)'));

    const actions = el('div', { className: 'ws-actions' });
    const validateBtn = el('button', { type: 'button' }, 'DAG Doğrula');
    validateBtn.addEventListener('click', () => runAction('/api/workflows/dag/validate', 'DAG yapısı geçerli.'));
    const runBtn = el('button', { type: 'button' }, 'Paralel Çalıştır');
    runBtn.addEventListener('click', () => runAction('/api/workflows/dag/run', 'DAG yürütmesi tamamlandı.'));

    const mgrLabel = el('label', { className: 'inline' });
    const mgrCheck = el('input', { type: 'checkbox' });
    mgrCheck.checked = state.useManager;
    mgrCheck.addEventListener('change', () => { state.useManager = mgrCheck.checked; });
    mgrLabel.append(mgrCheck, document.createTextNode(' Yönetici (CEO) denetimi'));

    const saveNameIn = el('input', { type: 'text', placeholder: 'Şablon adı' });
    const saveBtn = el('button', { type: 'button' }, 'Kaydet');
    saveBtn.addEventListener('click', async () => {
      const name = saveNameIn.value.trim();
      if (!name) return toast?.warning?.('Şablon adı girin.');
      try {
        const saved = await api('/api/workflows', { method: 'POST', body: JSON.stringify({ name, nodes: state.nodes }) });
        state.saved.unshift(saved);
        toast?.success?.(`"${saved.name}" kaydedildi.`);
        render();
      } catch (err) { toast?.error?.(err?.message || 'Kaydedilemedi.'); }
    });

    const loadBtn = el('button', { type: 'button' }, 'Kayıtlıları Yükle');
    loadBtn.addEventListener('click', async () => {
      try {
        state.saved = await api('/api/workflows', { method: 'GET' });
        render();
      } catch (err) { toast?.error?.(err?.message || 'Yüklenemedi.'); }
    });

    actions.append(mgrLabel, validateBtn, runBtn, saveNameIn, saveBtn, loadBtn);
    header.appendChild(actions);
    container.appendChild(header);

    const list = el('div', { className: 'ws-nodes' });
    state.nodes.forEach((n, idx) => {
      const card = el('div', { className: 'ws-node-card' });
      const title = `${n.id} (${n.role || 'genel'})`;
      card.appendChild(el('strong', {}, title));
      card.appendChild(el('div', {}, n.task || 'Görev tanımı yok'));
      card.appendChild(
        el('small', {}, `Bağımlılıklar: ${n.dependsOn.length ? n.dependsOn.join(', ') : 'Yok (Kök)'}`)
      );

      const removeBtn = el('button', { type: 'button' }, 'Kaldır');
      removeBtn.addEventListener('click', () => {
        state.nodes.splice(idx, 1);
        render();
      });
      card.appendChild(removeBtn);
      list.appendChild(card);
    });
    container.appendChild(list);

    const form = el('form', { className: 'ws-add-form' });
    const idIn = el('input', { type: 'text', placeholder: 'Düğüm ID (ör. test)', required: 'true' });
    const roleIn = el('input', { type: 'text', placeholder: 'Rol (ör. qa)' });
    const taskIn = el('input', { type: 'text', placeholder: 'Görev tanımı' });
    const depsIn = el('input', { type: 'text', placeholder: 'Bağımlılıklar (virgülle)' });
    const addBtn = el('button', { type: 'submit' }, 'Düğüm Ekle');
    form.append(idIn, roleIn, taskIn, depsIn, addBtn);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = idIn.value.trim();
      if (!id) return;
      if (state.nodes.some((n) => n.id === id)) {
        toast?.warning?.(`"${id}" kimliği zaten mevcut.`);
        return;
      }
      const dependsOn = depsIn.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      state.nodes.push({
        id,
        role: roleIn.value.trim() || 'developer',
        task: taskIn.value.trim() || `${id} görevi`,
        dependsOn
      });
      render();
    });
    container.appendChild(form);

    if (state.layers.length > 0) {
      const layerBox = el('div', { className: 'ws-layers' });
      layerBox.appendChild(el('h4', {}, 'Paralel Yürütme Katmanları'));
      state.layers.forEach((layer, i) => {
        layerBox.appendChild(el('div', {}, `Katman ${i + 1}: ${layer.join(' | ')}`));
      });
      container.appendChild(layerBox);
    }

    if (state.results) {
      const resBox = el('div', { className: 'ws-results' });
      resBox.appendChild(el('h4', {}, 'Sonuçlar'));
      for (const [id, out] of Object.entries(state.results)) {
        resBox.appendChild(el('div', {}, `${id}: ${out?.output || JSON.stringify(out)}`));
      }
      container.appendChild(resBox);
    }

    if (state.saved.length > 0) {
      const savedBox = el('div', { className: 'ws-results' });
      savedBox.appendChild(el('h4', {}, 'Kayıtlı İş Akışları'));
      state.saved.forEach((wf) => {
        const btn = el('button', { type: 'button' }, `${wf.name} (${wf.nodes.length} düğüm)`);
        btn.addEventListener('click', () => {
          state.nodes = wf.nodes.map((n) => ({ ...n }));
          state.layers = [];
          state.results = null;
          render();
        });
        savedBox.appendChild(btn);
      });
      container.appendChild(savedBox);
    }
  }

  render();
  return { render, getState: () => state };
}
