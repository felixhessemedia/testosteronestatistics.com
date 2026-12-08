// Post-build checks on dist/
import fs from 'node:fs'; import path from 'node:path';
const D = 'dist'; const errs = []; const warn = [];
const files = fs.readdirSync(D).filter((f) => f.endsWith('.html'));
const slugOf = (f) => (f === 'index.html' ? '/' : '/' + f.replace(/\.html$/, ''));
const urls = new Set(files.map(slugOf));
if (files.length !== 36) errs.push(`expected 36 pages, got ${files.length}`);
const titles = {}, metas = {};
for (const f of files) {
  const h = fs.readFileSync(path.join(D, f), 'utf8'); const s = slugOf(f);
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1]; const m = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!t) errs.push(`${s}: no title`); if (!m) errs.push(`${s}: no meta description`);
  (titles[t] ||= []).push(s); (metas[m] ||= []).push(s);
  if ((h.match(/<h1[ >]/g) || []).length !== 1) errs.push(`${s}: h1 count != 1`);
  // visible text without tags/scripts/styles
  const text = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  const br = text.match(/\[[^\]\n]{3,}\]/g)?.filter((x) => !/^\[\d+\]$/.test(x));
  if (br?.length) errs.push(`${s}: bracket text ${br.join(' | ')}`);
  if (!/Information only, not medical advice/.test(text)) errs.push(`${s}: medical note missing`);
  if (s !== '/testosterone-calculator' && !h.includes('href="/testosterone-calculator"')) errs.push(`${s}: no calculator link`);
  for (const [, href] of h.matchAll(/href="(\/[^"#?]*)/g)) {
    if (href.startsWith('/assets/') || href === '/favicon.svg') { if (!fs.existsSync(path.join(D, href))) errs.push(`${s}: missing asset ${href}`); continue; }
    if (!urls.has(href)) errs.push(`${s}: dead internal link ${href}`);
  }
  for (const [, src] of h.matchAll(/src="(\/[^"?]*)/g)) if (!src.startsWith('/_vercel') && !fs.existsSync(path.join(D, src))) errs.push(`${s}: missing src ${src}`);
}
for (const [t, l] of Object.entries(titles)) if (l.length > 1) errs.push(`duplicate title "${t}": ${l}`);
for (const [m, l] of Object.entries(metas)) if (l.length > 1) errs.push(`duplicate meta: ${l}`);
// linking rules
const home = fs.readFileSync(path.join(D, 'index.html'), 'utf8');
for (const u of urls) if (!['/', '/sources', '/about', '/contact', '/privacy', '/terms', '/legal-notice'].includes(u) && !home.includes(`href="${u}"`)) errs.push(`home does not link ${u}`);
const sm = fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8'); const smCount = (sm.match(/<loc>/g) || []).length; if (smCount !== 36) errs.push(`sitemap has ${smCount} urls`);
console.log(`${files.length} pages checked, sitemap ${smCount} urls`);
console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
process.exit(errs.length ? 1 : 0);
