/* Sigma Tools — noyau (v2).
   Pour ajouter une fonction, crée un module dans modules/ : le noyau n'a pas à changer. Voir MODULES.md. */
(() => {
'use strict';
const API = 1;
const NS = 'sigma:';

/* ---------- Outils partagés ---------- */
const store = id => {
  const k = x => NS + id + ':' + x;
  return {
    get(x, d) { try { const v = localStorage.getItem(k(x)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(x, v) { try { localStorage.setItem(k(x), JSON.stringify(v)); return true; } catch (e) { return false; } },
    remove(x) { try { localStorage.removeItem(k(x)); } catch (e) {} }
  };
};
const coreStore = store('core');
const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/'
};
function rnd(n) {
  const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
  do { crypto.getRandomValues(a); } while (a[0] >= lim);
  return a[0] % n;
}
async function copy(txt, btn) {
  try { await navigator.clipboard.writeText(txt); }
  catch (e) {
    const i = document.createElement('textarea'); i.value = txt; document.body.appendChild(i); i.select();
    try { document.execCommand('copy'); } catch (_) {} i.remove();
  }
  if (btn) { const old = btn.textContent; btn.textContent = 'Copié !'; setTimeout(() => btn.textContent = old === 'Copié !' ? 'Copier' : old, 1400); }
}

/* ---------- Registre des modules ---------- */
const reg = {};
window.Sigma = {
  apiVersion: API,
  register(def) {
    if (!def || !def.id || typeof def.mount !== 'function') { console.error('Sigma : module invalide', def); return; }
    reg[def.id] = def;
  },
  util: { rnd, SETS, copy }
};

const $ = id => document.getElementById(id);
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- Thème ---------- */
const root = document.documentElement;
function applyTheme(t) { root.dataset.theme = t; $('theme').textContent = t === 'dark' ? '☀️' : '🌙'; }
function initTheme() {
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { theme = localStorage.getItem('sigma-theme') || theme; } catch (e) {}
  applyTheme(theme);
  $('theme').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; applyTheme(theme); try { localStorage.setItem('sigma-theme', theme); } catch (e) {} };
}

/* ---------- Installation et hors ligne ---------- */
function initInstall() {
  let dp = null;
  const b = $('install');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; b.hidden = false; });
  b.onclick = async () => { if (!dp) return; dp.prompt(); try { await dp.userChoice; } catch (e) {} dp = null; b.hidden = true; };
  window.addEventListener('appinstalled', () => { b.hidden = true; });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

/* ---------- Chargement et affichage des modules ---------- */
let cfg = { modules: [], links: [] }, enabled = [], active = null;
const inst = {};

function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => ko(new Error('Fichier introuvable : ' + src));
    document.head.appendChild(s);
  });
}
function loadCode(code) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => { URL.revokeObjectURL(url); ok(); };
    s.onerror = () => { URL.revokeObjectURL(url); ko(new Error('Le code du module n\'a pas pu être chargé.')); };
    document.head.appendChild(s);
  });
}
function makeApi(m, el, st) {
  return {
    id: m.id, meta: m, el,
    $: id => el.querySelector('#' + CSS.escape(id)),
    q: sel => el.querySelector(sel),
    copy, rnd, SETS,
    store: store(m.id),
    css(text) { const t = document.createElement('style'); t.dataset.sigmaModule = m.id; t.textContent = text; document.head.appendChild(t); },
    on(evt, fn) { (st.hooks[evt] = st.hooks[evt] || []).push(fn); }
  };
}
function emit(id, evt) {
  const st = inst[id]; if (!st) return;
  (st.hooks[evt] || []).forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
}
function fail(el, m, e) {
  el.textContent = '';
  const box = mk('div', 'mod-error');
  const t = mk('p', null); t.appendChild(mk('b', null, 'Le module « ' + m.name + ' » n\'a pas pu démarrer. ')); t.appendChild(document.createTextNode(String(e && e.message || e)));
  const r = mk('button', 'btn alt', 'Réessayer'); r.onclick = () => { inst[m.id] = null; ensure(m).then(() => active === m.id && inst[m.id] && inst[m.id].mounted && emit(m.id, 'show')); };
  box.append(t, r); el.appendChild(box);
}
async function ensure(m) {
  const el = $('m-' + m.id);
  const st = inst[m.id] = inst[m.id] || { mounted: false, loading: false, hooks: {} };
  if (st.mounted || st.loading) return;
  st.loading = true;
  el.textContent = ''; el.appendChild(mk('p', 'panel-msg', 'Chargement…'));
  try {
    if (!reg[m.id]) await (m.user ? loadCode(m.code) : loadScript(m.entry));
    const def = reg[m.id];
    if (!def) throw new Error('le module ne s\'est pas enregistré (id « ' + m.id + ' »).');
    el.textContent = '';
    await def.mount(makeApi(m, el, st));
    st.mounted = true;
  } catch (e) { console.error(e); fail(el, m, e); }
  st.loading = false;
}
/* ---------- Détection et ajout de modules depuis un fichier ---------- */
const INSPECT_DOC = `<script>
window.Sigma = { apiVersion: 1, util: {}, register: function (d) {
  try {
    if (!d || typeof d.mount !== 'function' || !d.id) throw new Error('Module invalide : id et mount() sont requis.');
    parent.postMessage({ sigmaMeta: { id: String(d.id), name: String(d.name || d.id), icon: String(d.icon || '🧩'), description: String(d.description || ''), version: String(d.version || '1.0.0'), order: Number.isFinite(d.order) ? d.order : 100 } }, '*');
  } catch (e) { parent.postMessage({ sigmaErr: e.message }, '*'); }
} };
addEventListener('message', function (e) {
  if (!e.data || typeof e.data.code !== 'string') return;
  try { var s = document.createElement('script'); s.textContent = e.data.code; document.head.appendChild(s); }
  catch (x) { parent.postMessage({ sigmaErr: String(x.message || x) }, '*'); }
});
addEventListener('error', function (e) { parent.postMessage({ sigmaErr: String(e.message) }, '*'); });
parent.postMessage({ sigmaReady: true }, '*');
<\/script>`;

/* Le fichier est exécuté dans un cadre isolé (sans accès à la page ni aux données) pour lire son identité. */
function inspect(code) {
  return new Promise((ok, ko) => {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); f.style.display = 'none';
    let t;
    const done = (fn, v) => { clearTimeout(t); window.removeEventListener('message', on); f.remove(); fn(v); };
    const on = e => {
      if (e.source !== f.contentWindow || !e.data) return;
      if (e.data.sigmaReady) f.contentWindow.postMessage({ code }, '*');
      else if (e.data.sigmaMeta) done(ok, e.data.sigmaMeta);
      else if (e.data.sigmaErr) done(ko, new Error(e.data.sigmaErr));
    };
    t = setTimeout(() => done(ko, new Error('Aucun module détecté : le fichier doit appeler Sigma.register({ … }).')), 3000);
    window.addEventListener('message', on);
    f.srcdoc = INSPECT_DOC;
    document.body.appendChild(f);
  });
}
const ID_OK = /^[a-z0-9][a-z0-9-]{0,39}$/;

async function handleFiles(files, res) {
  res.textContent = '';
  const found = [];
  const list = Array.from(files).slice(0, 10);
  for (const file of list) {
    const row = mk('div', 'cand'); row.appendChild(mk('span', 'ic', '📄'));
    const tx = mk('span', 'tx'); row.appendChild(tx); res.appendChild(row);
    const bad = msg => { row.classList.add('bad'); tx.appendChild(mk('b', null, file.name)); tx.appendChild(document.createElement('br')); tx.appendChild(mk('small', null, msg)); };
    if (file.size > 200000) { bad('Fichier trop gros (200 Ko maximum).'); continue; }
    let code;
    try { code = await file.text(); } catch (e) { bad('Lecture impossible.'); continue; }
    let meta;
    try { meta = await inspect(code); } catch (e) { bad(e.message); continue; }
    if (!ID_OK.test(meta.id)) { bad('Identifiant « ' + meta.id + ' » invalide (minuscules, chiffres et tirets).'); continue; }
    if (cfg.modules.some(m => m.id === meta.id && !m.user)) { bad('Un module du site porte déjà l\'identifiant « ' + meta.id + ' ».'); continue; }
    const update = coreStore.get('usermods', []).some(u => u.id === meta.id);
    row.querySelector('.ic').textContent = meta.icon;
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; c.setAttribute('aria-label', 'Installer ' + meta.name);
    tx.appendChild(mk('b', null, meta.name + ' ')); tx.appendChild(mk('small', null, 'v' + meta.version + (update ? ' · mise à jour' : '')));
    tx.appendChild(document.createElement('br')); tx.appendChild(mk('small', null, (meta.description || 'Sans description') + ' — ' + file.name));
    row.appendChild(c); found.push({ meta, code, c });
  }
  if (!found.length) return;
  res.appendChild(mk('p', 'warn', 'Un module est du code qui s\'exécute dans Sigma Tools avec les mêmes droits que le reste (il pourrait lire ce que tu saisis, coffre compris). Ajoute-le seulement si tu fais confiance à son auteur.'));
  const go = mk('button', 'btn', 'Installer la sélection'); const msg = mk('p', 'msg');
  go.onclick = () => {
    const chosen = found.filter(x => x.c.checked); if (!chosen.length) return;
    const all = coreStore.get('usermods', []);
    chosen.forEach(x => {
      const rec = { ...x.meta, code: x.code, added: Date.now() };
      const i = all.findIndex(u => u.id === rec.id); if (i >= 0) all[i] = rec; else all.push(rec);
    });
    if (!coreStore.set('usermods', all)) { msg.textContent = 'Impossible d\'enregistrer (stockage plein ou bloqué).'; return; }
    coreStore.set('disabled', coreStore.get('disabled', []).filter(id => !chosen.some(x => x.meta.id === id)));
    history.replaceState(null, '', '#' + chosen[0].meta.id); location.reload();
  };
  res.append(go, msg);
}
function importUI() {
  const box = mk('div', 'import');
  box.appendChild(mk('h3', null, 'Ajouter un module'));
  box.appendChild(mk('p', 'hint', 'Dépose un fichier module (.js) : Sigma Tools le détecte, te montre ce qu\'il contient, puis l\'ajoute. Il reste disponible hors ligne sur cet appareil.'));
  const drop = mk('div', 'drop', 'Dépose un fichier .js ici, ou touche pour choisir'); drop.tabIndex = 0; drop.setAttribute('role', 'button');
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.js,text/javascript'; inp.multiple = true; inp.hidden = true;
  const res = mk('div', 'cands');
  drop.onclick = () => inp.click();
  drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => handleFiles(e.dataTransfer.files, res));
  inp.onchange = () => { handleFiles(inp.files, res); inp.value = ''; };
  box.append(drop, inp, res);
  return box;
}

function renderModules() {
  const el = $('m-modules'); el.textContent = '';
  el.appendChild(mk('h2', null, 'Modules'));
  el.appendChild(mk('p', 'hint', 'Sigma Tools est une base : chaque outil est un module indépendant. Masque ceux dont tu ne te sers pas, ou ajoutes-en de nouveaux ci-dessous.'));
  const off = coreStore.get('disabled', []);
  cfg.modules.forEach((m, i) => {
    const row = mk('label', 'modrow' + (i === 0 ? ' first' : ''));
    row.appendChild(mk('span', 'ic', m.icon || '🧩'));
    const tx = mk('span', 'tx');
    tx.appendChild(mk('b', null, m.name + ' ')); tx.appendChild(mk('small', null, 'v' + (m.version || '?') + (m.user ? ' · ajouté' : '')));
    tx.appendChild(document.createElement('br')); tx.appendChild(mk('small', null, m.description || ''));
    if (m.user) {
      const d = mk('button', 'mini del', 'Supprimer'); d.style.marginTop = '6px';
      d.onclick = () => {
        if (d.dataset.ok !== '1') { d.dataset.ok = '1'; d.textContent = 'Confirmer ?'; setTimeout(() => { d.dataset.ok = ''; d.textContent = 'Supprimer'; }, 3000); return; }
        coreStore.set('usermods', coreStore.get('usermods', []).filter(x => x.id !== m.id));
        coreStore.set('disabled', coreStore.get('disabled', []).filter(x => x !== m.id));
        history.replaceState(null, '', '#modules'); location.reload();
      };
      tx.appendChild(document.createElement('br')); tx.appendChild(d);
    }
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !off.includes(m.id); c.setAttribute('aria-label', 'Afficher ' + m.name);
    c.onchange = () => {
      const list = coreStore.get('disabled', []).filter(x => x !== m.id);
      if (!c.checked) list.push(m.id);
      coreStore.set('disabled', list); location.reload();
    };
    row.append(tx, c); el.appendChild(row);
  });
  el.appendChild(importUI());
  el.appendChild(mk('p', 'hint', 'Autre façon : copie le dossier du module dans « modules/ » du projet GitHub (voir MODULES.md) ; il est alors détecté au déploiement.'));
}
async function open(id) {
  const ids = enabled.map(m => m.id).concat('modules');
  if (!ids.includes(id)) id = ids[0];
  if (active && active !== id) emit(active, 'hide');
  active = id;
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === id));
  document.querySelectorAll('#panels > section').forEach(p => p.classList.toggle('on', p.dataset.id === id));
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  if (id === 'modules') { renderModules(); return; }
  await ensure(enabled.find(x => x.id === id));
  if (active === id && inst[id] && inst[id].mounted) emit(id, 'show');
}

async function boot() {
  initTheme(); initInstall();
  const nav = $('nav'), panels = $('panels');
  try {
    const r = await fetch('modules/modules.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    cfg = await r.json();
  } catch (e) {
    cfg = { modules: [], links: [] };
    panels.appendChild(mk('p', 'panel-msg', 'Liste des modules du site indisponible : seuls les modules ajoutés sont affichés.'));
  }
  cfg.modules = cfg.modules || [];
  const taken = new Set(cfg.modules.map(m => m.id));
  coreStore.get('usermods', []).forEach(u => { if (u && u.id && !taken.has(u.id)) cfg.modules.push({ ...u, user: true, api: 1 }); });
  cfg.modules.sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
  const off = coreStore.get('disabled', []);
  enabled = (cfg.modules || []).filter(m => (m.api || 1) <= API && !off.includes(m.id));
  const addTab = (id, label) => {
    const b = mk('button', null, label); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.dataset.id = id;
    b.onclick = () => open(id); nav.appendChild(b);
    const p = mk('section'); p.id = 'm-' + id; p.dataset.id = id; panels.appendChild(p);
  };
  enabled.forEach(m => addTab(m.id, m.name));
  addTab('modules', '⚙ Modules');
  (cfg.links || []).forEach(l => {
    const a = mk('a', null, l.name + ' ↗'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; nav.appendChild(a);
  });
  window.addEventListener('hashchange', () => open(location.hash.slice(1)));
  open(location.hash.slice(1));
}
boot();
})();
