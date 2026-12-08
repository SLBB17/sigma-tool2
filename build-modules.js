#!/usr/bin/env node
/* Parcourt modules/*, génère modules/modules.json et met à jour la version du cache de sw.js.
   Lancé automatiquement par Render (Build Command) ; peut aussi se lancer à la main : node scripts/build-modules.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const modDir = path.join(root, 'modules');
const regFile = path.join(modDir, 'modules.json');

const walk = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
});

let links = [{ name: 'Sigma Chat', url: 'https://sigma-chat2.onrender.com' }];
try { const old = JSON.parse(fs.readFileSync(regFile, 'utf8')); if (Array.isArray(old.links)) links = old.links; } catch (e) {}

const mods = [], seen = new Set();
for (const d of fs.readdirSync(modDir, { withFileTypes: true })) {
  if (!d.isDirectory() || d.name.startsWith('_') || d.name.startsWith('.')) continue;
  const mj = path.join(modDir, d.name, 'module.json');
  if (!fs.existsSync(mj)) { console.warn('Ignoré (pas de module.json) :', d.name); continue; }
  let meta;
  try { meta = JSON.parse(fs.readFileSync(mj, 'utf8')); } catch (e) { console.warn('Ignoré (module.json invalide) :', d.name); continue; }
  const id = meta.id || d.name, entry = meta.entry || 'module.js';
  if (seen.has(id)) { console.warn('Ignoré (id en double) :', id); continue; }
  if (!fs.existsSync(path.join(modDir, d.name, entry))) { console.warn('Ignoré (fichier d\'entrée manquant) :', d.name); continue; }
  seen.add(id);
  mods.push({
    id, name: meta.name || id, icon: meta.icon || '🧩', description: meta.description || '',
    version: meta.version || '1.0.0', order: meta.order ?? 100, api: meta.api ?? 1,
    entry: `modules/${d.name}/${entry}`,
    files: walk(path.join(modDir, d.name)).map(f => `modules/${d.name}/${f}`)
  });
}
mods.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
fs.writeFileSync(regFile, JSON.stringify({ links, modules: mods }, null, 2) + '\n');

/* Version du cache : empreinte de tous les fichiers du site (sauf sw.js lui-même) */
const skip = new Set(['sw.js', 'README.md', 'MODULES.md', 'render.yaml', '.gitignore']);
const h = crypto.createHash('sha1');
for (const f of walk(root).filter(f => !f.startsWith('scripts/') && !f.startsWith('.git/') && !f.startsWith('node_modules/') && !f.includes('_template/') && !skip.has(f)).sort()) {
  h.update(f); h.update(fs.readFileSync(path.join(root, f)));
}
const swFile = path.join(root, 'sw.js');
let sw = fs.readFileSync(swFile, 'utf8');
sw = sw.replace(/const CACHE = '[^']*';/, `const CACHE = 'sigma-tools-${h.digest('hex').slice(0, 8)}';`);
fs.writeFileSync(swFile, sw);
console.log(`Sigma Tools : ${mods.length} module(s) → ${mods.map(m => m.id).join(', ')}`);
