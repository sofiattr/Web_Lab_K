// Повний виправлений файл — заміни весь файл на цей.

const LOCAL_STORAGE_KEY = 'webLabK_data_v1';

const defaultData = {
  settings: [],
  currencies: ["BTC", "USDT", "TON"],
  collections: [],
  products: []
};

function loadData() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(defaultData));
    const parsed = JSON.parse(raw);
    return {
      settings: Array.isArray(parsed.settings) ? parsed.settings : defaultData.settings,
      currencies: Array.isArray(parsed.currencies) ? parsed.currencies : defaultData.currencies,
      collections: Array.isArray(parsed.collections) ? parsed.collections : defaultData.collections,
      products: Array.isArray(parsed.products) ? parsed.products : defaultData.products
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(defaultData));
  }
}

function saveData() {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) { /* ignore */ }
}

let data = loadData();

/* --- DOM refs (assigned on DOMContentLoaded) --- */
let table = null;
let template = null;
let settingsListContainer = null;
let pageEmptyCard = null;
let titleInput = null;
let saveBtn = null;
let discardBtn = null;
let createTopBtn = null;
let createEmptyBtn = null;

/* ---------- State ---------- */
let savedSettingsItem = null;
let currentSettingsItem = null;

/* ---------- Helpers ---------- */
function clone(o) { return o ? JSON.parse(JSON.stringify(o)) : null; }
function elem(tag, props = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'style') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  });
  children.forEach(c => typeof c === 'string' ? e.appendChild(document.createTextNode(c)) : e.appendChild(c));
  return e;
}

/* ---------- Table render (optional backward compatibility) ---------- */
function renderSettingsTable() {
  if (!table || !template) return;
  table.querySelectorAll('.setting-row:not(.template)').forEach(row => row.remove());

  let filtered = data.settings || [];
  const tabs = document.querySelectorAll('.tab');
  const LAST_TAB_KEY = 'lastSettingsTab';
  let currentTab = localStorage.getItem(LAST_TAB_KEY) || 'all';
  tabs.forEach(t => { if (t.classList.contains('active')) currentTab = t.dataset.tab || currentTab; });

  if (currentTab === 'published') filtered = (data.settings || []).filter(s => s.status === 'active');
  else if (data.currencies && data.currencies.includes && data.currencies.includes(currentTab)) {
    filtered = (data.settings || []).filter(s => s.currency === currentTab);
  }

  if (filtered.length === 0) {
    if (pageEmptyCard) pageEmptyCard.classList.remove('hidden');
    table.classList.add('hidden');
  } else {
    if (pageEmptyCard) pageEmptyCard.classList.add('hidden');
    table.classList.remove('hidden');

    filtered.forEach(setting => {
      const row = template.cloneNode(true);
      row.classList.remove('template', 'hidden');
      const nameEl = row.querySelector('.setting-name');
      if (nameEl) {
        nameEl.textContent = setting.name;
        if (nameEl.tagName === 'A') nameEl.href = "#";
      }
      const statusEl = row.querySelector('.setting-status');
      if (statusEl) {
        statusEl.textContent = setting.status;
        statusEl.className = 'setting-status ' + (setting.status || '').toLowerCase();
      }
      const currencyEl = row.querySelector('.setting-currency');
      if (currencyEl) currencyEl.textContent = setting.currency || '';

      const delBtn = row.querySelector('.delete-btn');
      if (delBtn) delBtn.onclick = () => deleteSetting(setting.id);
      if (table.tBodies && table.tBodies[0]) table.tBodies[0].appendChild(row);
      else table.appendChild(row);
    });
  }
}

/* ---------- Editor logic ---------- */
function initEditorForNew() {
  savedSettingsItem = null;
  currentSettingsItem = {
    id: 'tmp-' + Date.now(),
    name: '',
    status: 'active',
    currency: (data.currencies && data.currencies[0]) || 'BTC',
    formulas: []
  };
  if (titleInput) {
    titleInput.value = '';
    titleInput.focus();
  }
  updateSaveDiscardVisibility();
}

function openEditorFor(id) {
  const it = (data.settings || []).find(s => String(s.id) === String(id));
  if (!it) return;
  savedSettingsItem = it;
  currentSettingsItem = clone(it);
  if (titleInput) titleInput.value = currentSettingsItem.name || '';
  updateSaveDiscardVisibility();
}

function saveEditingSetting() {
  if (!titleInput) return;
  const name = titleInput.value.trim();
  if (!name) { alert('Name is required'); return; }
  if (!currentSettingsItem) currentSettingsItem = {};
  currentSettingsItem.name = name;

  if (!savedSettingsItem) {
    currentSettingsItem.id = Date.now() + Math.floor(Math.random() * 1000);
    data.settings = data.settings || [];
    data.settings.unshift(clone(currentSettingsItem));
  } else {
    const idx = (data.settings || []).findIndex(x => String(x.id) === String(savedSettingsItem.id));
    if (idx !== -1) data.settings[idx] = clone(currentSettingsItem);
    else data.settings.unshift(clone(currentSettingsItem));
  }

  saveData();
  renderSettingsList();
  renderSettingsTable();
  initEditorForNew();
}

function discardEditing() {
  if (!savedSettingsItem) initEditorForNew();
  else {
    currentSettingsItem = clone(savedSettingsItem);
    if (titleInput) titleInput.value = currentSettingsItem.name || '';
    updateSaveDiscardVisibility();
  }
}

function deleteSetting(id) {
  data.settings = (data.settings || []).filter(s => String(s.id) !== String(id));
  saveData();
  if (savedSettingsItem && String(savedSettingsItem.id) === String(id)) initEditorForNew();
  renderSettingsList();
  renderSettingsTable();
}

/* ---------- Render list under empty card ---------- */
function renderSettingsList() {
  if (!settingsListContainer) return;
  const list = data.settings || [];

  if (list.length === 0) {
    if (pageEmptyCard) pageEmptyCard.classList.remove('hidden');
    settingsListContainer.style.display = 'none';
    settingsListContainer.innerHTML = '';
    updateSaveDiscardVisibility();
    return;
  }

  if (pageEmptyCard) pageEmptyCard.classList.add('hidden');
  settingsListContainer.style.display = '';
  settingsListContainer.innerHTML = '';

  list.forEach(s => {
    const item = elem('div', { class: 'settings-item', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', marginBottom: '8px', background: '#fff', borderRadius: '6px', boxShadow: '0 0 0 1px rgba(0,0,0,0.03)' } });
    const left = elem('div', { style: { display: 'flex', flexDirection: 'column' } });
    const nameDiv = elem('div', {}, [ s.name || '(no name)' ]);
    nameDiv.style.fontWeight = '500';
    left.appendChild(nameDiv);
    const meta = elem('div', {}, [ `${s.currency || ''} • ${s.status || ''}` ]);
    meta.style.fontSize = '12px';
    meta.style.color = '#666';
    left.appendChild(meta);

    const actions = elem('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } });

    const editBtn = elem('button', { title: 'Edit', style: { border: 'none', background: 'transparent', cursor: 'pointer', padding: '0' } });
    const editImg = document.createElement('img'); editImg.src = 'resources/edit-icon.svg'; editImg.width = 18; editImg.height = 18; editImg.alt = 'Edit';
    editBtn.appendChild(editImg);
    editBtn.onclick = () => { openEditorFor(s.id); if (titleInput) titleInput.scrollIntoView({ behavior: 'smooth', block: 'center' }); };

    const delBtn = elem('button', { title: 'Delete', style: { border: 'none', background: 'transparent', cursor: 'pointer', padding: '0' } });
    const delImg = document.createElement('img'); delImg.src = 'resources/trash-icon.svg'; delImg.width = 18; delImg.height = 18; delImg.alt = 'Delete';
    delBtn.appendChild(delImg);
    delBtn.onclick = () => { if (!confirm('Delete this setting?')) return; deleteSetting(s.id); };

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    item.appendChild(left);
    item.appendChild(actions);
    settingsListContainer.appendChild(item);
  });

  updateSaveDiscardVisibility();
}

/* ---------- Save/Discard visibility ---------- */
function hasUnsavedChanges() {
  if (!currentSettingsItem) return false;
  const nameNow = (titleInput && titleInput.value) ? titleInput.value.trim() : (currentSettingsItem.name || '').trim();
  if (!savedSettingsItem) return !!nameNow;
  const a = clone(savedSettingsItem);
  const b = clone(currentSettingsItem);
  if (b && titleInput) b.name = nameNow;
  return JSON.stringify(a) !== JSON.stringify(b);
}

function updateSaveDiscardVisibility() {
  const changed = hasUnsavedChanges();
  if (saveBtn) saveBtn.style.display = changed ? '' : 'none';
  if (discardBtn) discardBtn.style.display = changed ? '' : 'none';
}

/* ---------- DOMContentLoaded: assign elements and bind events ---------- */
document.addEventListener('DOMContentLoaded', () => {
  // assign DOM refs now that DOM is ready
  table = document.getElementById('settingsTable');
  template = table ? table.querySelector('.setting-row.template') : null;
  settingsListContainer = document.getElementById('settingsListContainer');
  pageEmptyCard = document.getElementById('emptyState');
  titleInput = document.getElementById('settingTitle');
  saveBtn = document.getElementById('saveSettingBtn');
  discardBtn = document.getElementById('discardSettingBtn');
  createTopBtn = document.getElementById('createSettingBtn');
  createEmptyBtn = document.getElementById('createFromEmptyBtn');

  // bind events (safe now)
   // ...existing code...
  // bind events (safe now)
  if (titleInput) titleInput.addEventListener('input', () => {
    if (currentSettingsItem) currentSettingsItem.name = titleInput.value;
    updateSaveDiscardVisibility();
  });
  if (saveBtn) saveBtn.addEventListener('click', saveEditingSetting);
  if (discardBtn) discardBtn.addEventListener('click', discardEditing);

  // замінити обробники створення формули — переходити на formulas.html
  if (createTopBtn) createTopBtn.addEventListener('click', (e) => { e.preventDefault(); location.href = 'formulas.html'; });
  if (createEmptyBtn) createEmptyBtn.addEventListener('click', (e) => { e.preventDefault(); location.href = 'formulas.html'; });
// ...existing code...
  // init UI
  data = loadData();
  initEditorForNew();
  renderSettingsList();
  renderSettingsTable();
});