// data/sources.json = every source used on a page, with its full record from data/source-meta.json and the pages that use it.
// The build reads data/source-meta.json; this list is for the network tools (source audit, link check, preview images).
// Never edit data/sources.json by hand: change the page or data/source-meta.json, then run  node tools/build-sources.mjs
// Replaces tools/build-site-config.ps1 (removed 2026-12-23), which also overwrote the hand-edited data/site.json.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/^\uFEFF/, ''));
const meta = readJson('data/source-meta.json');
const pages = fs.readdirSync(path.join(ROOT, 'data/pages')).filter((f) => f.endsWith('.json')).map((f) => readJson('data/pages/' + f)).sort((a, b) => a.num - b.num);
const out = new Map(), missing = [];
for (const p of pages) for (const s of p.sources || []) {
  if (!s.url) continue;
  if (!out.has(s.url)) { if (!meta[s.url]) missing.push(`${p.slug}: ${s.url}`); out.set(s.url, { label: s.label, url: s.url, ...meta[s.url], usedOn: [] }); }
  const e = out.get(s.url); if (!e.usedOn.includes(p.slug)) e.usedOn.push(p.slug);
}
const unused = Object.keys(meta).filter((u) => !out.has(u));
if (missing.length) { console.log('No record in data/source-meta.json:\n' + missing.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(ROOT, 'data/sources.json'), JSON.stringify([...out.values()], null, 2) + '\n');
console.log(`${out.size} sources on ${pages.length} pages${unused.length ? `; records not used on any page: ${unused.join(', ')}` : ''}`);
