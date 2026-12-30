// Adapter for the network's social preview tool (_network/tools/og-images.mjs). This site has its own build (build.mjs);
// this file only reads the site's data in the shape the tool expects. The site build itself does not use it.
//   node _network/tools/og-images.mjs testosteronestatistics.com [--list]
// Card figure of a page: its first key figure that is no plain count of studies or people; another one with
// "ogStat": "<slug>-<n>" in the page file (n = position of the key figure, from 1). A page whose figures say nothing
// on their own (a count of studies) or could be misread carries a sentence instead: "ogText" in the page file.
// The key figures of the homepage repeat figures of the pages and are not counted again.
import fs from 'node:fs';
import path from 'node:path';

const COUNT = /^(\d[\d,]*)\s+(studies|trials|men|women|participants|people|patients|reviews|sources)$/i;

export function statDisplay(s) { return s.shown; }

export async function loadData(root) {
  const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
  const list = (d) => fs.readdirSync(path.join(root, d)).filter((f) => f.endsWith('.json'));
  const cfg = read('data/site.json');
  const all = list('data/pages').map((f) => read('data/pages/' + f));
  const stats = [];
  const pillIds = (p, key) => (p.pills || []).map((x, i) => {
    const id = `${key}-${i + 1}`, m = COUNT.exec(x.value || '');
    stats.push({ id, value: m ? Number(m[1].replace(/,/g, '')) : x.value || null, unit: m ? m[2] : '', shown: x.value, label: x.label, source: x.source || '' });
    return id;
  });
  const pages = all.filter((p) => p.slug !== '/' && !p.draft).sort((a, b) => a.num - b.num)
    .map((p) => { const pills = pillIds(p, p.slug.slice(1)); return { slug: p.slug, h1: p.h1, title: p.title, pills: p.ogText ? [] : pills, ogStat: p.ogStat, tagline: p.ogText }; });
  return {
    site: {
      domain: cfg.domain, brand: { name: cfg.name, word: cfg.word.slice(0, 2), accent: '#ff8a3d' }, copy: { ogSources: 'sources' },
      nav: cfg.categories.map((c) => ({ group: c.name, items: c.pages.map((href) => ({ href, label: '' })) })),
    },
    pages, stats, statById: Object.fromEntries(stats.map((s) => [s.id, s])), charts: list('data/charts'), sources: read('data/sources.json'),
  };
}
