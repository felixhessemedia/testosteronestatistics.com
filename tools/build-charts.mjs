// Chart data strictly from the pages' own tables and text (no new numbers) -> data/charts/<id>.json.
// Node port of the former build-charts.ps1 (removed 2026-12-15), which wrote label dashes as mojibake.
// Two kinds of spec in tools/chart-specs.json:
//   table spec:  { table, label, series: [{ name, col }], marker? }  values are parsed from the table cells
//   point spec:  { series: [{ name, points: [{ label, value | low+high | start+end, marker?, from }] }] }
//                every number of a point must occur in the cell or text field named by `from`:
//                "t<table>r<row>c<col>" or a page field (shortAnswer, plainWords, pills, faq, extras).
// 95% intervals: table spec `ci: { col, factor? }` (cell "0.84 to 4.59" or "0.11 (0.07 to 0.15)", factor for another unit), point spec `ci: true`
// (interval in the cited cell) or `ci: { col, factor?, optional? }` (another column of the same row). They are drawn as a line on the bar and stand in the data table, the JSON and the CSV.
// Optional: labels (display labels, same order as the rows), kind (evidence label above the title), ref + refLabel (reference line),
//           ordered (series are steps of one scale, e.g. age groups), decimals, meta (chart sub line), note, alsoOn (more pages),
//           source (names that must be listed on the page or in the table caption).
// Usage: node tools/build-charts.mjs   (exit code 1 on any check failure; nothing is written then)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/^﻿/, ''));
const specs = readJson('tools/chart-specs.json');
const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const NUM = '(\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?)';
const num = (s) => +String(s).replace(/,/g, '');

function parseCell(raw) {
  const s = strip(raw);
  let m = s.match(new RegExp(`^\\D*?${NUM}\\s*(?:%|ng/dL|pg/mL)?\\s*to\\s*${NUM}`));
  if (m) return { low: num(m[1]), high: num(m[2]), raw: s };
  m = s.match(new RegExp(NUM));
  if (m) { const v = num(m[1]); return { low: v, high: v, value: v, raw: s }; }
  return null;
}

// "0.11 ng/mL (−0.01 to 0.21)", "0.84 to 4.59", "11.1% to 19.7%" -> [lo, hi]
function parseCI(raw, factor = 1) {
  const S = '(minus |[-−])?(\\d[\\d,]*(?:\\.\\d+)?)%?', m = strip(raw).match(new RegExp(`${S}\\s+to\\s+${S}`));
  if (!m) return null;
  const v = (sign, n) => +((sign ? -1 : 1) * num(n) * factor).toPrecision(12);
  return [v(m[1], m[2]), v(m[3], m[4])];
}

// Text a point cites: one table cell or one page field.
function cited(page, from) {
  const m = /^t(\d+)r(\d+)(?:c(\d+))?$/.exec(from || '');
  if (m) {
    const row = page.tables?.[+m[1]]?.rows?.[+m[2]];
    if (!row) return '';
    return strip(m[3] == null ? row.join(' | ') : row[+m[3]] ?? '');
  }
  const f = page[from];
  if (f == null) return '';
  return strip(typeof f === 'string' ? f : JSON.stringify(f));
}
// Numbers as they can be written in the text: 1,000 / 1000 / 13.0 / 13
const numbersIn = (text) => (strip(text).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(num);
const has = (text, v) => numbersIn(text).some((x) => Math.abs(x - v) < 1e-9);

const errors = [];
const out = [];
for (const c of specs) {
  const page = readJson(`data/pages/${c.page}.json`);
  const t = c.table != null ? page.tables?.[c.table] : null;
  if (c.table != null && !t) { errors.push(`${c.id}: page ${c.page} has no table ${c.table}`); continue; }
  let series;
  if (c.series.every((s) => s.points)) {
    // point spec: check each number against what it cites
    series = c.series.map((s) => ({ name: s.name, ...(s.muted ? { muted: true } : {}), points: s.points.map((p) => {
      const text = cited(page, p.from);
      if (!text) errors.push(`${c.id}: "${p.label}" cites ${p.from}, which is empty`);
      const nums = ['value', 'low', 'high', 'marker'].filter((k) => p[k] != null).map((k) => p[k]);
      for (const v of nums) if (!has(text, v)) errors.push(`${c.id}: "${p.label}" ${v} not in ${p.from} ("${text.slice(0, 90)}")`);
      for (const k of ['start', 'end']) if (p[k] && !text.includes(p[k].text)) errors.push(`${c.id}: "${p.label}" ${k} "${p[k].text}" not in ${p.from}`);
      const { from, ...rest } = p;
      if (c.ci) { // in the cited cell, or in column ci.col of the same row
        const cell = c.ci.col != null ? from.replace(/c\d+$/, 'c' + c.ci.col) : from, e = parseCI(cited(page, cell), c.ci.factor);
        if (e) [rest.lo, rest.hi] = e; else if (!c.ci.optional) errors.push(`${c.id}: "${p.label}" has no interval in ${cell}`);
      }
      return { ...rest, cite: from };
    }) }));
  } else {
    // table spec, as in build-charts.ps1
    const labels = t.rows.map((r) => (Array.isArray(c.label) ? c.label.map((i) => strip(r[i])).join(' – ') : strip(r[c.label])));
    series = c.series.map((s) => {
      const points = [];
      t.rows.forEach((r, i) => {
        const v = parseCell(r[s.col]);
        if (!v) { errors.push(`${c.id}: cannot parse "${strip(r[s.col])}"`); return; }
        const pt = { label: c.labels?.[i] ?? labels[i], raw: v.raw };
        if (c.type === 'range') { pt.low = v.low; pt.high = v.high; } else pt.value = v.low;
        if (/^(about|approximately|around|~)/i.test(v.raw)) pt.approx = true;
        if (c.ci) { const e = parseCI(r[c.ci.col], c.ci.factor); if (e) [pt.lo, pt.hi] = e; else if (!c.ci.optional) errors.push(`${c.id}: no interval in "${strip(r[c.ci.col])}"`); }
        if (c.muted?.includes(pt.label)) pt.muted = true;
        if (c.marker) pt.marker = parseCell(r[c.marker.col])?.low;
        points.push(pt);
      });
      return { name: s.name, points };
    });
  }
  // the source line may only name sources listed on the page (or in the table caption)
  const pageSrc = (page.sources || []).map((s) => s.label).join(' | ');
  const src = c.source?.length ? c.source : (page.sources || []).map((s) => s.label);
  for (const s of src) if (!pageSrc.includes(s) && !(t?.caption || '').includes(s)) errors.push(`${c.id}: source "${s}" not on page ${c.page}`);
  for (const p of c.alsoOn || []) {
    const other = readJson(`data/pages/${p}.json`);
    const otherSrc = (other.sources || []).map((s) => s.label).join(' | ');
    for (const s of src) if (!otherSrc.includes(s)) errors.push(`${c.id}: source "${s}" not on page ${p} (alsoOn)`);
  }
  const o = { id: c.id, page: page.slug, type: c.type, title: c.title, unit: c.unit, tableCaption: t?.caption ?? null, sourceLine: 'Source: ' + src.join(', '), series };
  // a value outside its own interval means the wrong cell or a sign that was lost
  for (const s of series) for (const p of s.points) if (p.lo != null && !(p.lo <= p.value && p.value <= p.hi)) errors.push(`${c.id}: "${p.label}" ${p.value} is outside ${p.lo} to ${p.hi}`);
  if (c.type === 'forest' && (c.ref == null || !c.refLabel || c.series.length !== 1)) errors.push(`${c.id}: a forest chart needs ref, refLabel and one series`);
  if (!c.kind) errors.push(`${c.id}: no kind (evidence label)`);
  for (const k of ['kind', 'meta', 'note', 'markerName', 'orient', 'decimals', 'ref', 'refLabel', 'ordered', 'log']) if (c[k] != null) o[k] = c[k];
  if (c.marker) o.markerName = c.marker.name;
  if (c.alsoOn) o.alsoOn = c.alsoOn.map((p) => '/' + p);
  out.push(o);
}
if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exit(1); }
fs.mkdirSync(path.join(ROOT, 'data/charts'), { recursive: true });
const keep = new Set(out.map((o) => o.id + '.json'));
for (const f of fs.readdirSync(path.join(ROOT, 'data/charts'))) if (!keep.has(f)) fs.unlinkSync(path.join(ROOT, 'data/charts', f));
for (const o of out) {
  fs.writeFileSync(path.join(ROOT, 'data/charts', o.id + '.json'), JSON.stringify(o, null, 2) + '\n');
  const pts = o.series.map((s) => `${s.name}: ${s.points.map((p) => p.value ?? (p.low != null ? `${p.low}-${p.high}` : `${p.start?.text}..${p.end?.text ?? ''}`)).join(', ')}`).join(' ; ');
  console.log(`${o.id.padEnd(34)} ${o.type.padEnd(10)} ${pts.slice(0, 110)}`);
}
console.log(`${out.length} charts`);
