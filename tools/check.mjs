// Post-build checks on dist/
import fs from 'node:fs'; import path from 'node:path';
const D = 'dist'; const errs = []; const warn = [];
const files = fs.readdirSync(D).filter((f) => f.endsWith('.html'));
const slugOf = (f) => (f === 'index.html' ? '/' : '/' + f.replace(/\.html$/, ''));
const urls = new Set(files.map(slugOf));
const plan = JSON.parse(fs.readFileSync('data/keyword-plan.json', 'utf8'));
const kw = Object.fromEntries(plan.pages.map((k) => [k.slug, k]));
const noindex = new Set();
const titles = {}, metas = {};
for (const f of files) {
  const h = fs.readFileSync(path.join(D, f), 'utf8'); const s = slugOf(f);
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1]; const m = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!t) errs.push(`${s}: no title`); if (!m) errs.push(`${s}: no meta description`);
  (titles[t] ||= []).push(s); (metas[m] ||= []).push(s);
  const isDraft = h.includes('<meta name="robots" content="noindex">');
  if (isDraft) noindex.add(s);
  // keyword plan: every word of the main keyword should be in title and h1 (warning)
  const k = kw[s]; const h1 = (h.match(/<h1[^>]*>([^<]*)<\/h1>/) || [])[1] || '';
  if (k && !isDraft) { const words = k.keyword.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2); const miss = (txt) => words.filter((w) => !txt.toLowerCase().includes(w)); if (miss(t || '').length) warn.push(`${s}: title lacks keyword words: ${miss(t || '').join(', ')} (${k.keyword})`); if (miss(h1).length) warn.push(`${s}: h1 lacks keyword words: ${miss(h1).join(', ')} (${k.keyword})`); }
  if (!k && !isDraft && !['/sources', '/about', '/contact', '/privacy', '/terms', '/legal-notice'].includes(s)) errs.push(`${s}: page missing in keyword-plan.json`);
  if ((h.match(/<h1[ >]/g) || []).length !== 1) errs.push(`${s}: h1 count != 1`);
  // visible text without tags/scripts/styles
  const text = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  const br = text.match(/\[[^\]\n]{3,}\]/g)?.filter((x) => !/^\[\d+\]$/.test(x));
  if (br?.length && !isDraft) errs.push(`${s}: bracket text ${br.join(' | ')}`);
  if (!/Information only, not medical advice/.test(text)) errs.push(`${s}: medical note missing`);
  if (s !== '/testosterone-calculator' && !h.includes('href="/testosterone-calculator"')) errs.push(`${s}: no calculator link`);
  for (const [, href] of h.matchAll(/href="(\/[^"#?]*)/g)) {
    if (href.startsWith('/assets/') || href === '/favicon.svg') { if (!fs.existsSync(path.join(D, href))) errs.push(`${s}: missing asset ${href}`); continue; }
    if (href === '/feed.xml') { if (!fs.existsSync(path.join(D, 'feed.xml'))) errs.push(`${s}: feed.xml missing`); continue; }
    if (!urls.has(href)) errs.push(`${s}: dead internal link ${href}`);
  }
  // framework checks (warnings): lengths, FAQ schema, table captions
  if (t && t.length > 60) warn.push(`${s}: title ${t.length} chars (>60)`);
  if (m && m.length > 155) warn.push(`${s}: description ${m.length} chars (>155)`);
  if (s.length - 1 > 50) warn.push(`${s}: slug over 50 chars`);
  if (h.includes('class="faq-item"') && !h.includes('"FAQPage"')) errs.push(`${s}: FAQ without FAQPage schema`);
  if ((h.match(/<table/g) || []).length !== (h.match(/<caption/g) || []).length) errs.push(`${s}: table without caption`);
  for (const [, src] of h.matchAll(/src(?:set)?="(\/[^"? ]*)/g)) if (!src.startsWith('/_vercel') && !fs.existsSync(path.join(D, src))) errs.push(`${s}: missing src ${src}`);
}
// key figures (pills) and data rule (CLAUDE.md §4): every number in a pill must stand in the page's own text,
// every statistics page has a chart, a key-figure group and a table (exceptions need a reason in exceptions below)
const pageData = fs.readdirSync('data/pages').map((f) => JSON.parse(fs.readFileSync(path.join('data/pages', f), 'utf8').replace(/^﻿/, '')));
const numsOf = (s) => (String(s).replace(/<[^>]+>/g, ' ').match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => +x.replace(/,/g, ''));
const specs = JSON.parse(fs.readFileSync('tools/chart-specs.json', 'utf8'));
const chartPages = new Set(specs.flatMap((c) => ['/' + c.page, ...(c.alsoOn || []).map((p) => '/' + p)]));
const exceptions = { '/does-alcohol-lower-testosterone': 'chart', '/does-working-out-increase-testosterone': 'chart' }; // reasons: data/open-items-log.txt
for (const p of pageData) {
  if (p.num < 2 || p.slug === '/testosterone-calculator') continue;
  const { pills, ...rest } = p;
  const text = JSON.stringify(rest);
  const have = new Set(numsOf(text));
  for (const pl of pills || []) for (const n of numsOf(pl.value + ' ' + pl.label)) if (!have.has(n)) errs.push(`${p.slug}: pill number ${n} ("${pl.value}") not in the page text`);
  if (!pills?.length) errs.push(`${p.slug}: no key figures (pills)`);
  else if (pills.length < 2 || pills.length > 5) warn.push(`${p.slug}: ${pills.length} key figures (2 to 4 expected)`);
  // every key figure names its source, and that source is in the page's own source list (2026-12-15)
  for (const pl of pills || []) {
    if (!pl.source) { errs.push(`${p.slug}: key figure "${pl.value ?? pl.label}" has no source`); continue; }
    for (const part of pl.source.split('; ')) if (!(p.sources || []).some((s) => s.label.toLowerCase().includes(part.toLowerCase()))) errs.push(`${p.slug}: key figure source "${part}" is not in the page's sources`);
  }
  if (!p.tables?.length) errs.push(`${p.slug}: no table`);
  if (!chartPages.has(p.slug) && exceptions[p.slug] !== 'chart') errs.push(`${p.slug}: no chart`);
}
for (const [t, l] of Object.entries(titles)) if (l.length > 1) errs.push(`duplicate title "${t}": ${l}`);
for (const [m, l] of Object.entries(metas)) if (l.length > 1) errs.push(`duplicate meta: ${l}`);
// linking rules
const home = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
// the topic picture stays out when one of its figures no longer equals the data (the build names the figure)
if (fs.existsSync('src/infographic/picture.json') && !home.includes('id="infographic"')) errs.push('/: topic picture not shown, draw it again: node ../_network/infographic/render.mjs testosterone, then copy the files to src/infographic/');
// expected: every page file in data/pages (home included) plus /sources and the five legal pages
const EXPECTED = pageData.length + 6;
const indexable = files.length - noindex.size; if (indexable !== EXPECTED) errs.push(`expected ${EXPECTED} indexable pages, got ${indexable}`);
for (const u of noindex) if (fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8').includes(`<loc>https://testosteronestatistics.com${u}</loc>`)) errs.push(`draft in sitemap: ${u}`);
for (const u of urls) if (!noindex.has(u) && !['/', '/sources', '/about', '/contact', '/privacy', '/terms', '/legal-notice'].includes(u) && !home.includes(`href="${u}"`)) errs.push(`home does not link ${u}`);
const sm = fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8'); const smCount = (sm.match(/<loc>/g) || []).length; if (smCount !== EXPECTED) errs.push(`sitemap has ${smCount} urls, expected ${EXPECTED}`);
console.log(`${indexable} indexable pages + ${noindex.size} drafts checked, sitemap ${smCount} urls`);
for (const x of ['feed.xml', 'llms.txt', 'robots.txt']) if (!fs.existsSync(path.join(D, x))) errs.push(`${x} missing`);
if (warn.length) console.log('WARNINGS:\n' + warn.join('\n'));
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
process.exit(errs.length ? 1 : 0);
