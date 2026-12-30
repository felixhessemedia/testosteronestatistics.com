// Social preview cards (og:image, 1200 × 630 PNG) in the look of the reference onlyfansstatistics.com/assets/og/*.png:
// dark navy ground, brand mark and wordmark, kicker in the accent colour, page title, the page's headline figure,
// a rule and the domain. Only the accent, wordmark and mark differ per site (DESIGN-SYSTEM.md, variable part).
//
// Master copy: _network/blocks/og-card.mjs. Each site keeps a copy at build/lib/og-card.mjs, written by
// `node _network/tools/og-images.mjs <site folder>`, which also renders the PNGs locally with headless Edge or Chrome
// (no npm package) into src/og/<name>.png plus src/og/manifest.json. The site build only copies the PNGs to
// /assets/og/ and compares the hashes (outdated cards are reported, never silently dropped).
//
// History
// 2026-12-15 sauna: first version (FOKUS-10 B, network block for social preview images).
// 2026-12-15 omega-3 (suggestion), sauna: report counts (CAERS, FAERS, MAUDE, VAERS, unit "reports") and sample sizes
//   (participants, patients, men, studies …) are no headline figure either; cards carry kicker, title, value and label
//   for `og-images.mjs --list`.
// 2026-12-15 omega-3 (suggestion), sauna: cards name their stat id; --list shows CI and p of each headline figure and
//   marks point estimates that may not be significant (nothing is excluded automatically: CI texts are free text).
// 2026-12-23 vitamin-b12: the hosting address *.vercel.app is no final domain either and is left off the card, so the
//   cards of a site that waits for its domain stay right when the domain is connected.
// 2026-12-15 sauna: placeholder domains (*.example, *.invalid) are left off the card instead of being printed; a stat
//   with the unit "p value" is skipped like a count (collagen /marine-collagen showed "0.21 p value"); pills given as
//   objects { id, label } (multivitamin) are read too, with the page's label.
import { createHash } from 'node:crypto';

export const OG_VERSION = 1; // raise when the card design changes: every PNG then counts as outdated
export const OG_W = 1200, OG_H = 630;

// Ground: diagonal navy gradient from the top left, drawn as 32 solid bands one or two colour steps apart. A smooth CSS
// gradient is dithered by the browser, and that noise triples the PNG size; the bands look the same and compress well.
const GROUND = (() => {
  const a = [0x16, 0x29, 0x47], b = [0x0a, 0x14, 0x24], n = 32, hex = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
  const stops = [];
  for (let i = 0; i < n; i++) stops.push(hex(a.map((v, k) => Math.round(v + (b[k] - v) * Math.min(1, i / (n - 1) * 1.25)))) + ' ' + (i * 100 / n).toFixed(3) + '% ' + ((i + 1) * 100 / n).toFixed(3) + '%');
  return 'linear-gradient(155deg,' + stops.join(',') + ')';
})();

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// One card as a self-contained HTML document of exactly 1200 × 630 px. The script at the end shrinks the title and
// the figure until the block (kicker, title, figure) fits between brand row and rule, where it sits vertically centred, and sets body[data-fit] to "ok" or "overflow" (checked by the tool).
export function cardHTML({ accent, word, mark, kicker, title, value, label, domain, tag }) {
  const [w1, w2] = Array.isArray(word) ? word : [String(word || ''), ''];
  const stat = value ? `<div class="stat" id="s"><span class="v" id="v">${esc(value)}</span>${label ? `<span class="l">${esc(label)}</span>` : ''}</div>`
    : label ? `<div class="stat" id="s"><span class="l lead">${esc(label)}</span></div>` : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="og-card" content="v${OG_VERSION}">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${OG_W}px;height:${OG_H}px;overflow:hidden;background:#0a1424}
body{font-family:"Segoe UI","Helvetica Neue",Arial,sans-serif;color:#e8eef9;-webkit-font-smoothing:antialiased;--accent:${esc(accent)}}
.card{position:relative;width:${OG_W}px;height:${OG_H}px;padding:58px 72px 0;border-top:1px solid rgba(255,255,255,.12);
background:${GROUND}}
.brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:700;letter-spacing:-.2px;line-height:1}
.brand svg{width:46px;height:46px;flex:none}
.brand b{color:var(--accent);font-weight:700}
.main{position:absolute;left:72px;right:72px;top:122px;bottom:110px;display:flex;flex-direction:column;justify-content:center}
.kicker{color:var(--accent);font-size:20px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.title{margin-top:16px;font-size:62px;line-height:1.1;font-weight:800;letter-spacing:-.6px}
.stat{margin-top:30px;display:flex;align-items:baseline;gap:22px;--vs:62px;--ls:26px}
.v{font-size:var(--vs);font-weight:800;color:var(--accent);white-space:nowrap;letter-spacing:-.5px;line-height:1.05}
.l{font-size:var(--ls);line-height:1.3;color:#b8c5db;max-width:820px}
.l.lead{max-width:none}
.foot{position:absolute;left:72px;right:72px;bottom:0;height:86px;border-top:1px solid rgba(255,255,255,.13);display:flex;align-items:center;justify-content:space-between}
.foot .d{color:var(--accent);font-size:22px;font-weight:600;letter-spacing:.01em}
.foot .t{color:#7c8aa3;font-size:18px;letter-spacing:.03em}
</style></head>
<body><div class="card">
<div class="brand"><svg viewBox="0 0 32 32" aria-hidden="true">${mark || ''}</svg><span>${esc(w1)}<b>${esc(w2)}</b></span></div>
<div class="main" id="m"><div id="i">
<div class="kicker">${esc(kicker)}</div>
<h1 class="title" id="t">${esc(title)}</h1>
${stat}
</div></div>
<div class="foot" id="f">${domain ? `<span class="d">${esc(domain)}</span>` : ''}<span class="t">${esc(tag)}</span></div>
</div>
<script>
(function () {
  var t = document.getElementById('t'), s = document.getElementById('s'), v = document.getElementById('v'), m = document.getElementById('m'), inner = document.getElementById('i');
  var ts = 62, vs = 62, ls = 26;
  function lines(el) { return Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)); }
  function setT(n) { ts = n; t.style.fontSize = n + 'px'; }
  function setS(a, b) { vs = a; ls = b; if (s) { s.style.setProperty('--vs', a + 'px'); s.style.setProperty('--ls', b + 'px'); } }
  function room() { return m.clientHeight - inner.getBoundingClientRect().height; }
  while (lines(t) > 2 && ts > 50) setT(ts - 2);
  while (v && v.getBoundingClientRect().width > 620 && vs > 40) setS(vs - 2, ls);
  while (room() < 0 && ls > 20) setS(Math.max(40, vs - 4), ls - 1);
  while (room() < 0 && ts > 40) setT(ts - 2);
  document.body.setAttribute('data-fit', room() >= 0 && lines(t) <= 3 ? 'ok' : 'overflow');
})();
</script>
</body></html>
`;
}

const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 16);

// All cards of a site: the home page ('index') and every statistics page that is not a stub. Kicker = nav group and
// item label, title = H1, figure = page.ogStat, else the first pill that is not a count (records, reports, sample size),
// else the first pill. Pages without their
// own card (sources, methodology, legal pages) use the home card.
//   D           the site's data (loadData from build/lib/data.mjs): site, pages, statById, stats, charts, sources
//   statDisplay the site's own number formatter (build/lib/data.mjs), so the card shows the figure as the page does
//   markSVG     inner SVG of the brand mark on a 32 × 32 grid (build/lib/icons.mjs → brandMarkSVG(site))
export function cardsFor(D, { statDisplay, markSVG }) {
  const { site } = D;
  // Weak headline figures: literature counts (PubMed records), counts of spontaneous reports (FDA CAERS, FAERS, MAUDE,
  // VAERS; they read like a cause without their context) and sample sizes (participants, patients, men, studies …).
  // The card takes the first other pill, else the first pill, unless the page names one in page.ogStat (a stat id).
  const COUNT_UNIT = /^(records?|reports?|articles?|papers?|studies|trials|randomi[sz]ed trials|participants?|patients?|volunteers?|subjects?|people|persons|adults|children|men|women|couples|families|households)\b/i;
  // Only a plain number counts as a sample size: "16 of 20 participants" or "4 of 9 studies" is a finding.
  // A p value alone (unit "p value") is no headline figure either.
  const isCount = (s) => /^(PUBMED|CAERS|FAERS|MAUDE|VAERS)/i.test(s.source || '') || /^p[- ]?values?$/i.test(String(s.unit || '').trim()) || (typeof s.value === 'number' && COUNT_UNIT.test(String(s.unit || '').trim()));
  // Placeholder domains (*.example, *.invalid, domain-offen, *.vercel.app) never go on a card: the footer then shows only the tag.
  // Once the real domain is in site.config, every card counts as outdated and is rendered again.
  const realDomain = (d) => (d && !/\.(example|invalid|test|localhost|vercel\.app)$|domain-offen/i.test(d) ? d : '');
  const where = {};
  for (const g of site.nav || []) for (const it of g.items || []) if (!where[it.href]) where[it.href] = { group: g.group && g.group !== '-' ? g.group : '', label: it.label };
  const base = { accent: site.brand?.accent || '#36e1ff', word: site.brand?.word || [site.brand?.name || site.domain, ''], mark: markSVG, domain: realDomain(site.domain), tag: 'Independent · every figure sourced' };
  const make = (name, path, o) => { const html = cardHTML({ ...base, ...o }); return { name, path, html, hash: hash(html), kicker: o.kicker, title: o.title, value: o.value, label: o.label, stat: o.stat || null }; };
  const n = (x) => (x || []).length.toLocaleString('en-US');
  const cards = [make('index', '/', {
    kicker: 'Independent data hub',
    title: site.brand?.name || site.domain,
    value: `${n(D.stats.filter((s) => s.value != null))} figures`,
    // site.config copy.ogSources: the source types this site really uses, e.g. "cited sources" (glutathione, 2026-12-23).
    label: `${n(D.charts)} charts and ${n(D.sources)} ${site.copy?.ogSources || 'cited studies, surveys and guidelines'}`,
  })];
  for (const p of D.pages || []) {
    if (p.stub) continue;
    // Pills are stat ids, or objects { id, label } carrying the page's own wording (multivitamin); that label wins.
    const pills = (p.pills || []).map((x) => (typeof x === 'string' ? { s: D.statById[x] } : { s: D.statById[x && x.id], label: x && x.label }))
      .filter((x) => x.s && x.s.value != null);
    const pick = (p.ogStat && D.statById[p.ogStat] ? { s: D.statById[p.ogStat] } : null) || pills.find((x) => !isCount(x.s)) || pills[0];
    const s = pick && pick.s;
    const w = where[p.slug];
    const kicker = w ? [w.group, w.label].filter(Boolean).join(' · ') : (p.tags?.[0] || 'Statistics');
    cards.push(make(p.slug.replace(/^\//, ''), p.slug, {
      kicker,
      title: p.h1 || p.title,
      value: s ? statDisplay(s) : '',
      label: s ? (pick.label || s.label) : (p.tagline || ''),
      stat: s ? s.id : null,
    }));
  }
  return cards;
}
