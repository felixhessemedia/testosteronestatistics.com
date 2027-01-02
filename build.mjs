// Static site generator for testosteronestatistics.com
// Input: data/pages/*.json (verbatim doc content), data/site.json, data/charts/*.json, src/assets/*
// Output: dist/ (one .html per URL, served with cleanUrls on Vercel)
import fs from 'node:fs';
import path from 'node:path';
import { renderChart } from './src/chart.mjs';
import { chartSVG } from './src/net-chart.mjs'; // network master, copy of _network/blocks/chart.mjs
import SPN from './build/lib/sponsoring/page.js'; // sponsorships: a copy of the folder sponsoring/ of stat-sites-kit, the entries come from the CMS
import { shareBar, footerSponsors } from './build/lib/placements.mjs'; // network master _network/blocks/placements.mjs (owner rule 2026-12-15)

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const DIST = path.join(ROOT, 'dist');
const DOMAIN = 'https://testosteronestatistics.com';
// Owner 2026-12-15 (sauna chat): every page carries noindex until testosteronestatistics.com points to this Vercel
// project, and robots.txt names no sitemap. Set to true once the domain is connected, then build and deploy again.
const DOMAIN_LIVE = true;
const UPDATED_ISO = '2026-12-17'; // last round over all pages; a page corrected later carries its own "updated" date in its data file
const YEAR = '2026';
const ADVICE = 'Information only, not medical advice.';

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/^﻿/, ''));
const site = readJson('data/site.json');
const pages = fs.readdirSync(path.join(ROOT, 'data/pages')).map((f) => readJson('data/pages/' + f)).sort((a, b) => a.num - b.num);
const bySlug = Object.fromEntries(pages.map((p) => [p.slug, p]));
const charts = fs.readdirSync(path.join(ROOT, 'data/charts')).map((f) => readJson('data/charts/' + f));
const chartsByPage = {};
for (const c of readJson('tools/chart-specs.json')) {
  const ch = charts.find((x) => x.id === c.id);
  for (const pg of [c.page, ...(c.alsoOn || [])]) (chartsByPage['/' + pg] ||= []).push(ch); // alsoOn: same chart on a sister page
}
// Full citation per source URL: authors, year, title, journal or publisher, DOI/PMID/PMCID, study type, access date and
// a note on how the figures were checked (owner rule 2026-12-15). Written by hand-checked tooling into data/source-meta.json.
const SRC_META = readJson('data/source-meta.json');
const allSources = [...new Map(pages.flatMap((p) => (p.sources || []).filter((s) => s.url).map((s) => [s.url, s]))).values()];
const network = readJson('data/network.json').sites.filter((n) => n.url); // related network sites, live only
const updates = readJson('data/updates.json').updates;
const LEGAL = readJson('src/legal.json');
// Dates: a page shows its own "updated" date once that is later than the last round over all pages. The home page, /sources and
// the file versions (?v=) take the newest date on the site.
const updatedOf = (x) => (x?.updated > UPDATED_ISO ? x.updated : UPDATED_ISO);
const SITE_UPDATED = [updates[0].date, ...pages.map(updatedOf), ...LEGAL.map(updatedOf)].sort().at(-1);
// First publication according to data/updates.json: pages 2 to 30 on 2026-12-08, the twelve pages 31 to 42 on 2026-12-17.
// A page added later needs "published" in its data file.
const publishedOf = (p) => p.published || (p.num <= 30 ? '2026-12-08' : p.num <= 42 ? '2026-12-17' : updatedOf(p));
// keyword plan: live pages get their data heading from it; planned pages are drafts (never in a production build)
const plan = readJson('data/keyword-plan.json');
const planBySlug = Object.fromEntries(plan.pages.map((k) => [k.slug, k]));
const PRODUCTION = process.argv.includes('--production');
const noMeta = allSources.filter((s) => !SRC_META[s.url]);
if (noMeta.length) { // a production build (Vercel) fails rather than publish a source without its full citation
  console.error(`source-meta.json has no citation for ${noMeta.length} source(s): ${noMeta.map((s) => s.label).join('; ')}`);
  if (PRODUCTION) process.exitCode = 1;
}
const drafts = PRODUCTION ? [] : plan.pages.filter((k) => k.status === 'planned');
const LICENSE ='https://creativecommons.org/licenses/by-sa/4.0/';
const REUSE = `Charts and data are licensed under <a href="${LICENSE}" target="_blank" rel="license noopener">CC BY-SA 4.0</a> with a link back to the source page.`; // terms: /terms and /legal-notice in src/legal.json
// charts: column, horizontal bar (hbar) and donut from the network master; range, groupedBar, line, timeline from src/chart.mjs
const CHART_SITE = { domain: 'testosteronestatistics.com', brand: { accent: '#ff8a3d', license: { url: LICENSE, name: 'CC BY-SA 4.0' } } };
const NET_TYPE = { column: 'column', hbar: 'bar', donut: 'donut' };
function chartSvg(c) {
  if (!NET_TYPE[c.type]) return renderChart(c, CHART_SITE);
  const data = c.series[0].points.map((p) => ({ label: p.label, value: p.value, ...(p.muted ? { muted: true } : {}) }));
  return chartSVG({ type: NET_TYPE[c.type], title: c.title, subtitle: c.meta || '', unit: c.unit, page: c.page, note: c.note, data }, CHART_SITE, c.sourceLine);
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const slugId = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const catOf = (slug) => site.pages[slug]?.category;
const urlOf = (slug) => (slug === '/' ? DOMAIN + '/' : DOMAIN + slug);

// ---------- icons (stroke icons, 24px grid) ----------
const ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  library: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2M16 16h0"/>',
  sources: '<path d="M4 4h11l5 5v11H4z"/><path d="M15 4v5h5M8 13h8M8 17h6"/>',
  levels: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  age: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  prevalence: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 20c0-2.5 1.5-4.5 4-5"/>',
  compare: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  lifestyle: '<path d="M6.5 6.5l11 11M4 10l6-6M14 20l6-6M2 12l2 2M20 10l2 2"/>',
  trt: '<path d="M18 2l4 4M17 7l-9 9-3 1 1-3 9-9M14 4l6 6"/>',
  about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  burger: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
};
const CAT_ICON = { 'Levels and ranges': 'levels', 'Check your level': 'check', 'Age and time': 'age', Prevalence: 'prevalence', Comparisons: 'compare', 'Lifestyle and supplements': 'lifestyle', TRT: 'trt' };
const icon = (n) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const LOGO = `<svg class="brand-mark" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--accent)"/><path d="M7 22l6-7 5 4 7-9" fill="none" stroke="#0a1424" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BRAND = `<a class="brand" href="/" aria-label="testosteronestatistics.com">${LOGO}<span class="brand-name">testosterone<b>statistics</b></span></a>`;

// Home topic descriptions (approved mockup)
const TOPIC_DESC = {
  'Levels and ranges': 'Average, normal and free testosterone, for men and women',
  'Check your level': 'Calculator, percentiles, what counts as low or high',
  'Age and time': 'Peak age, daily rhythm and the decline across generations',
  Prevalence: 'How common low and high testosterone are',
  Comparisons: 'By country and by race or ethnicity',
  'Lifestyle and supplements': 'Exercise, alcohol, nicotine, boosters: what trials measured',
  TRT: 'Prescriptions, cost and results over time',
};

// ---------- layout ----------
function head({ title, desc, canonical = '', schema = [], noindex = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${canonical ? `<link rel="canonical" href="${canonical}">\n` : ''}${noindex ? '<meta name="robots" content="noindex">\n' : DOMAIN_LIVE ? '' : '<meta name="robots" content="noindex, follow">\n'}<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta name="theme-color" content="#0a1424">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Testosterone Statistics">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${canonical ? `<meta property="og:url" content="${canonical}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Testosterone Statistics updates" href="/feed.xml">
<link rel="stylesheet" href="/assets/base.css?v=${SITE_UPDATED}">
<link rel="stylesheet" href="/assets/site.css?v=${SITE_UPDATED}">
${schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
</head>`;
}

function header() {
  return `<header class="shell-header">
<button class="shell-burger" id="shell-burger" type="button" aria-label="Main menu" aria-controls="shell-side" aria-expanded="true">${icon('burger')}</button>
${BRAND}
<form class="shell-search" id="shell-search" role="search" autocomplete="off" action="/" onsubmit="return false">
<button type="button" class="shell-icon shell-search-close" id="shell-search-close" aria-label="Close search">${icon('close')}</button>
<label for="shell-q" class="sr">Search testosterone statistics</label>
<input id="shell-q" type="search" placeholder="Search statistics" aria-controls="shell-results" aria-autocomplete="list">
<kbd aria-hidden="true">/</kbd>
<button type="submit" aria-label="Search">${icon('search')}</button>
<div class="shell-results shell-scroll" id="shell-results" role="listbox" hidden></div>
</form>
<div class="header-actions"><button type="button" class="shell-icon shell-search-open" id="shell-search-open" aria-label="Search" aria-controls="shell-search">${icon('search')}</button><a class="shell-adv" href="/sponsors">Become a sponsor</a></div>
</header>`;
}

function sidebar(current) {
  const a = (href, ic, lbl, mini) => `<a href="${href}" data-path="${href}"${mini ? ' data-mini' : ''}${href === current ? ' aria-current="page"' : ''}>${icon(ic)}<span class="lbl">${esc(lbl)}</span>${mini ? `<span class="mini">${esc(mini)}</span>` : ''}</a>`;
  let s = `<aside class="shell-side shell-scroll" id="shell-side" aria-label="Site menu">
${a('/', 'home', 'Home', 'Home')}
${a('/#library', 'library', 'Statistics library', 'Library')}
${a('/testosterone-calculator', 'calc', 'Testosterone calculator', 'Calculator')}
${a('/sources', 'sources', 'Sources', 'Sources')}`;
  for (const c of site.categories) {
    s += `\n<p class="side-h">${esc(c.name)}</p>`;
    for (const slug of c.pages) { if (slug === '/testosterone-calculator') continue; s += '\n' + a(slug, CAT_ICON[c.name], bySlug[slug].h1); }
  }
  s += `\n<hr>\n${a('/about', 'about', 'About')}\n${a('/contact', 'contact', 'Contact')}\n</aside>`;
  return s;
}

function footer(updated) {
  const col = (title, links) => `<details class="fv4-col" open><summary><p class="fv4-title">${esc(title)}</p></summary><ul class="fv4-list">${links.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul></details>`;
  const levels = ['/testosterone-levels-by-age', '/average-testosterone-levels', '/normal-testosterone-levels', '/free-testosterone-levels'].map((s) => [s, bySlug[s].h1]);
  const trends = ['/testosterone-levels-over-time', '/low-testosterone-statistics', '/testosterone-levels-by-country', '/trt-statistics'].map((s) => [s, bySlug[s].h1]);
  const siteLinks = [['/sources', 'Sources and methodology'], ['/testosterone-calculator', 'Testosterone calculator'], ['/about', 'About'], ['/contact', 'Contact']];
  return `<footer class="site-footer" data-footer="v4"><div class="container">
<div class="fv4-head"><div class="fv4-id">${BRAND}<p class="fv4-tag">Independent data hub · Every figure sourced</p></div></div>
<div class="fv4-grid">${col('Levels', levels)}${col('Trends and groups', trends)}${col('Site', siteLinks)}</div>
${network.length ? `<div class="fv4-partners"><p class="fv4-title">Statistics network</p><ul class="fv4-plist">${network.map((n) => `<li><a href="${n.url}/" target="_blank" rel="noopener">${icon('ext')}<span><b>${esc(n.name)}</b><small>${esc(n.cluster)}</small></span></a></li>`).join('')}</ul></div>` : ''}
${footerSponsors(site).replace(/<li class="pl-house"[\s\S]*?<\/li>/, () => SPN.footLink())}
<p class="fv4-disclaimer"><strong>${ADVICE}</strong> Independent data hub. Published by Felix Hesse Media.</p>
<div class="fv4-bottom"><div class="fv4-legal"><span>&copy; ${YEAR} testosteronestatistics.com · Published by Felix Hesse Media</span><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/legal-notice">Legal notice</a></div><span class="fv4-updated">Last updated: ${updated}</span></div>
</div></footer>`;
}

function shell({ current, main, rail = '', updated = SITE_UPDATED }) {
  return `<body class="shell-collapsed">
${header()}
<div class="shell">
${sidebar(current)}
<div class="shell-main">
${SPN.band()}
${rail ? `<div class="watch"><div class="watch-col">${main}</div>${rail}</div>` : main}
${shareBar(site, urlOf(current || '/'), bySlug[current]?.h1 || 'Testosterone Statistics', { copy: urlOf(current || '/') })}
${footer(updated)}
</div>
</div>
<script src="/assets/site.js?v=${SITE_UPDATED}" defer></script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>`;
}

// Publisher: the full node stands on the home page, every other block refers to it by @id and name. sameAs only once profiles exist.
const ORG_REF = { '@type': 'Organization', '@id': DOMAIN + '/#organization', name: 'testosteronestatistics.com' };
const ORG = {
  ...ORG_REF, url: DOMAIN + '/', email: 'info@testosteronestatistics.com', logo: { '@type': 'ImageObject', url: DOMAIN + '/favicon.svg' },
  parentOrganization: { '@type': 'Organization', '@id': 'https://felixhessemedia.com/#organization', name: 'Felix Hesse Media', url: 'https://felixhessemedia.com/' },
  founder: { '@type': 'Person', '@id': 'https://felixhesse.com/#person', name: 'Felix Hesse', url: 'https://felixhesse.com/' },
};
const WEBSITE = { '@type': 'WebSite', '@id': DOMAIN + '/#website', name: 'Testosterone Statistics', url: DOMAIN + '/' };
const PAGE_TYPE = { '/about': 'AboutPage', '/contact': 'ContactPage' }; // other service pages: WebPage
const crumbSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

// ---------- shared blocks ----------
// key-figure value: number in the big mono face, trailing unit words small (network master rule .stat-unit, berberine 2026-12-15)
const pillValue = (v) => { const m = /^(.*[\d%])\s+([A-Za-z][A-Za-z/ ]*)$/.exec(v); return m ? `${esc(m[1])}<span class="stat-unit"> ${esc(m[2])}</span>` : esc(v); };
function pillsHtml(pills, { sources = true } = {}) {
  if (!pills?.length) return '';
  return `<div class="stat-pills" role="list">${pills.map((p) => `<div class="stat-pill${p.value ? '' : ' stat-pill-text'}" role="listitem">${p.value ? `<span class="stat-pill-value">${pillValue(p.value)}</span>` : ''}<span class="stat-pill-label">${p.label}</span>${sources && p.source ? `<span class="stat-pill-source">${esc(p.source.replace(/; /g, ' · '))}</span>` : ''}</div>`).join('')}</div>`;
}

function tableHtml(t, num) {
  const isNum = (s) => /^[\s\-–~<>]*(about |minus )?\d/.test(stripTags(s));
  const numCols = t.header.map((_, i) => t.rows.length && t.rows.every((r) => !r[i] || isNum(r[i])) && i > 0);
  // caption class tbl-cap: the network polish block keeps it in view on phones (sticky, max-width 100cqi)
  const cap = num ? `Table ${num}: ${esc(t.caption)}` : esc(t.caption.charAt(0).toUpperCase() + t.caption.slice(1));
  return `<div class="data-table-wrap"><table class="data-table"><caption class="table-cap tbl-cap">${cap}</caption>
<thead><tr>${t.header.map((h, i) => `<th scope="col"${numCols[i] ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
<tbody>${t.rows.map((r) => `<tr>${r.map((c, i) => `<td${numCols[i] ? ' class="num"' : ''}>${c || '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.note ? `<p class="table-note">${t.note}</p>` : ''}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return d ? `${d} ${MONTHS[m - 1]} ${y}` : esc(iso); };
const extLink = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
// one source as a full citation: short label (as the key figures cite it), then authors (year). title. journal. identifiers,
// then study type and access date, then the check note
function citeHtml(s) {
  const m = SRC_META[s.url];
  if (!m) return s.url ? extLink(s.url, esc(s.label)) : esc(s.label);
  const ids = [
    m.doi ? `DOI ${extLink('https://doi.org/' + m.doi, esc(m.doi))}` : '',
    m.pmid ? `PMID ${extLink('https://pubmed.ncbi.nlm.nih.gov/' + m.pmid + '/', esc(m.pmid))}` : '',
    m.pmcid ? extLink('https://pmc.ncbi.nlm.nih.gov/articles/' + m.pmcid + '/', esc(m.pmcid)) : '',
    m.fullText ? extLink(m.fullText, 'open full text') : '',
  ].filter(Boolean).join(' · ');
  const stop = (t) => (/[.?!]$/.test(t) ? '' : '.');
  return `<span class="src-label">${esc(s.label)}</span>`
    + `<span class="src-cite">${esc(m.authors)} (${esc(m.year)}). ${extLink(s.url, esc(m.title))}${stop(m.title)}${m.container ? ` <i>${esc(m.container)}</i>${stop(m.container)}` : ''}${ids ? ' ' + ids : ''}</span>`
    + `<span class="src-meta">${esc(m.type)} · accessed ${longDate(m.accessed)}</span>`
    + `<span class="src-check">${esc(m.verified)}</span>`;
}
function sourcesHtml(sources) {
  return `<ul class="sources-list">${sources.map((s, i) => `<li><span class="src-id">[${i + 1}]</span> ${citeHtml(s)}</li>`).join('')}</ul>`;
}

function faqHtml(faq) {
  if (!faq?.length) return '';
  return `<h2 id="questions">Questions people ask</h2><div class="faq-list">${faq.map((f) => `<details class="faq-item"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}</div>`;
}

// ---------- charts: markup as on the reference (hero figure, chart block with zoom pill, downloads, embed) ----------
const ZOOM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M21 21l-5.2-5.2"/><path d="M10.5 7.5v6M7.5 10.5h6"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/></svg>';
const fmtV = (v, d) => (v == null ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d ?? 0, maximumFractionDigits: d ?? 2 }));
const unitSfx = (u) => (u === '%' ? '%' : u === 'dollars' ? ' dollars' : u ? ' ' + u : '');
// one value as text: "about 50%", "409 to 558 ng/dL", "30 to 50 dollars"
const valText = (p, u, d) => (p.value != null ? `${p.approx ? 'about ' : ''}${fmtV(p.value, d)}${unitSfx(u)}`
  : p.low != null ? `${p.approx ? 'about ' : ''}${p.low === p.high ? fmtV(p.low, d) : `${fmtV(p.low, d)} to ${fmtV(p.high, d)}`}${unitSfx(u)}` : '');
function altOf(c) {
  const pt = (p) => (c.type === 'timeline' ? `${p.label}: first change ${p.start.text}, maximum ${(p.end?.text || 'not stated').replace(/^[A-Z]/, (x) => x.toLowerCase())}`
    : `${p.label} ${valText(p, c.unit, c.decimals)}${p.marker != null ? ` (${(c.markerName || '').toLowerCase()} ${p.markerApprox ? 'about ' : ''}${fmtV(p.marker, c.decimals)})` : ''}`);
  const most = Math.max(...c.series.map((s) => s.points.length));
  const text = (n) => `${c.title}. ${c.series.map((s) => (c.series.length > 1 ? s.name + ': ' : '') + s.points.slice(0, n).map(pt).join(', ')).join('; ')}${n < most ? '; more values in the data table' : ''}.`;
  let n = most; while (n > 1 && text(n).length > 700) n--; // a longer text ends after a complete value, never in mid-word
  return text(n);
}
function chartTable(c) {
  const pts = c.series[0].points;
  const head = c.type === 'timeline' ? ['Effect', 'First change', 'Maximum effect']
    : [pts.every((p) => /^(1[89]|20)\d\d$/.test(p.label)) ? 'Year' : 'Group', ...c.series.map((s) => s.name), ...(c.markerName ? [c.markerName] : [])];
  const rows = pts.map((p, i) => (c.type === 'timeline' ? [p.label, p.start?.text || 'Not stated', p.end?.text || 'Not stated']
    : [p.label, ...c.series.map((s) => valText(s.points[i], c.unit, c.decimals)), ...(c.markerName ? [p.marker != null ? `${p.markerApprox ? 'about ' : ''}${fmtV(p.marker, c.decimals)}${unitSfx(c.unit)}` : '—'] : [])]));
  return `<div class="data-table-wrap"><table class="data-table"><caption class="visually-hidden">${esc(c.title)}</caption><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td class="num">${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const embedCode = (c) => `<a href="${urlOf(c.page)}"><img src="${DOMAIN}/assets/charts/${c.id}.svg" alt="${esc(c.title)}" width="600" height="300"></a><br>Chart: <a href="${urlOf(c.page)}">testosteronestatistics.com</a>, CC BY-SA 4.0`;
const downloads = (c, sep) => ['json', 'csv', 'svg'].map((x) => `<a href="/assets/charts/${c.id}.${x}" download>${x.toUpperCase()}</a>`).join(sep);
const embedBtn = (c) => `<div class="chart-embed-cta"><button type="button" class="ofs-embed" data-copy="${esc(embedCode(c))}" aria-label="Copy embed code: ${esc(c.title)}">${SHARE}<span>Embed</span></button></div>`;
function heroFigure(c) {
  return `<figure data-chart-pills class="hero-chart-wrap"><img src="/assets/charts/${c.id}.svg" alt="${esc(altOf(c))}" loading="eager" fetchpriority="high" decoding="async" width="1200" height="600"><figcaption class="hero-chart-caption">${esc(c.title)} · ${esc(c.sourceLine)} · ${downloads(c, ' · ')}</figcaption>${embedBtn(c)}<span class="chart-pill is-zoom" aria-hidden="true">${ZOOM}<span>Click to zoom</span></span></figure>`;
}
function chartBlock(c) {
  return `<div data-chart-pills class="chart-block" id="chart-${c.id}"><div class="chart-head"><div><h3 class="chart-title">${esc(c.title)}</h3>${c.meta ? `<span class="chart-meta">${esc(c.meta)}</span>` : ''}</div><span class="chart-pill is-zoom" role="button" tabindex="0" aria-label="Click to zoom">${ZOOM}<span>Click to zoom</span></span></div>
<img class="chart-svg" src="/assets/charts/${c.id}.svg" alt="${esc(altOf(c))}" loading="lazy" decoding="async" width="1200" height="600">
<div class="chart-foot"><span>${esc(c.sourceLine)}</span><span class="chart-dl">${downloads(c, '')}</span></div>${embedBtn(c)}
<details class="chart-data"><summary>Show data table</summary>${chartTable(c)}</details></div>`;
}

function thumbFor(slug) {
  const c = chartsByPage[slug]?.[0];
  if (c) return `<img src="/assets/charts/${c.id}.svg" alt="" loading="lazy" width="600" height="300">`;
  const p = bySlug[slug];
  const v = p.pills?.find((x) => x.value)?.value;
  return `<span class="thumb-ph"><span class="thumb-ic">${icon(CAT_ICON[catOf(slug)] || 'calc')}</span>${v ? `<b>${esc(v)}</b>` : ''}</span>`;
}

function railHtml(slug) {
  const cfg = site.pages[slug];
  const items = (cfg?.related || []).map((s) => `<a class="rail-item" href="${s}"><span class="rail-thumb">${thumbFor(s)}</span><span class="rail-text"><b>${esc(bySlug[s].h1)}</b><small>${esc(catOf(s))}</small></span></a>`).join('\n');
  const calcTeaser = slug === '/testosterone-calculator' ? '' : `<a class="rail-calc" href="/testosterone-calculator"><span class="rail-calc-ic">${icon('calc')}</span><span><b>Testosterone calculator</b><small>Percentile for your result and a ng/dL, ng/mL and nmol/L converter</small></span></a>`;
  return `<aside class="rail" aria-label="Related statistics">
${calcTeaser}
<p class="rail-h">Related statistics</p>
${items}
<a class="rail-ad" href="/sponsors"><small>Support our independent work</small><b>Become a sponsor</b></a>
</aside>`;
}

function networkHtml() {
  return `<h2 id="network">More from the statistics network</h2><ul class="fv4-plist net-list">${network.map((n) => `<li><a href="${n.url}/" target="_blank" rel="noopener">${icon('ext')}<span><b>${esc(n.name)}</b><small>${esc(n.cluster)}</small></span></a></li>`).join('')}</ul>`;
}

// ---------- stat page ----------
function statPage(p) {
  const cfg = site.pages[p.slug] || {};
  const cat = cfg.category;
  const pageCharts = chartsByPage[p.slug] || [];
  const nSrc = p.sources?.length || 0;
  const firstLink = cfg.firstParagraphLink ? `<p class="first-link">Values for every age group: <a href="${cfg.firstParagraphLink}">${esc(bySlug[cfg.firstParagraphLink].h1)}</a>.</p>` : '';
  const hero = `<section class="hero hero-v2"><div class="container">
<div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow" role="navigation" aria-label="Breadcrumb"><span class="crumb-back" aria-hidden="true">←</span><a href="/">Home</a><span class="crumb-sep" aria-hidden="true">›</span><a href="/#c-${slugId(cat)}">${esc(cat)}</a></span><span class="meta-upd"><span class="pulse-dot" aria-hidden="true"></span><span class="meta-label">Last updated:</span><span class="meta-date">${longDate(updatedOf(p))}</span></span><span class="meta-src">${nSrc} source${nSrc === 1 ? '' : 's'}</span></span></div>
<h1>${esc(p.h1)}</h1>
${p.shortAnswer ? `<div class="short-answer"><p class="sa-label">The short answer</p><p>${p.shortAnswer}</p></div>` : ''}
${firstLink}
${pageCharts.length || p.pills?.length ? `<div class="hero-grid">${pageCharts[0] ? heroFigure(pageCharts[0]) : ''}${pillsHtml(p.pills)}</div>` : ''}
</div></section>`;

  const toc = [];
  let body = '';
  if (p.tables?.length || pageCharts.length > 1) {
    toc.push(['data', 'The data']);
    body += `<h2 id="data">${esc(planBySlug[p.slug]?.dataHeading || 'The data')}</h2>`;
    const used = new Set([pageCharts[0]]); // the first chart is in the hero
    (p.tables || []).forEach((t, i) => {
      const c = pageCharts.find((x) => x.tableCaption === t.caption && !used.has(x));
      if (c) { used.add(c); body += chartBlock(c); }
      body += tableHtml(t, p.tables.length > 1 ? i + 1 : 0);
    });
    for (const c of pageCharts) if (!used.has(c)) { used.add(c); body += chartBlock(c); }
  }
  for (const e of p.extras || []) {
    if (p.num === 7) continue; // calculator spec notes are rendered by the tool itself
    if (p.num === 29 && e.label === 'Note') { body += `<p class="table-note">${e.html.split('. Each figure')[0].replace(/\.?$/, '.')}</p>`; continue; }
    body += `<div class="note-box">${e.label ? `<p class="note-h">${esc(e.label)}</p>` : ''}${e.html ? `<p>${e.html}</p>` : ''}${e.items ? `<ul>${e.items.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</div>`;
  }
  if (p.plainWords) { toc.push(['plain-words', 'In plain words']); body += `<h2 id="plain-words">In plain words</h2><p>${p.plainWords}</p>`; }
  if (p.faq?.length) { toc.push(['questions', 'Questions people ask']); body += faqHtml(p.faq); }
  if (cfg.clusterLinks?.length) {
    const title = cat === 'TRT' ? 'More on TRT' : 'More on lifestyle and supplements';
    body += `<h2 id="more">${title}</h2><div class="chip-links">${cfg.clusterLinks.map((s) => `<a class="wa-btn" href="${s}">${esc(bySlug[s].h1)}</a>`).join('')}</div>`;
  }
  if (network.length) body += networkHtml();
  toc.push(['sources', 'Sources']);
  body += `<h2 id="sources">Sources</h2>${sourcesHtml(p.sources || [])}<p class="med-note"><strong>${ADVICE}</strong> The figures describe groups of people in studies. Talk to a doctor about your own results.</p>`;

  const tocHtml = `<nav class="toc-row" aria-label="On this page"><span class="toc-h">On this page</span>${toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>`;
  const main = `${hero}
<section class="section"><div class="container"><div class="article"><div class="article-body">
${tocHtml}
${p.num === 7 ? calculatorHtml() : ''}
${body}
</div></div></div></section>`;

  const schema = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, description: p.metaDescription, dateModified: updatedOf(p), datePublished: publishedOf(p), mainEntityOfPage: urlOf(p.slug), publisher: ORG_REF, author: ORG_REF,
      ...(p.sources?.length ? { citation: p.sources.filter((x) => x.url).map((x) => { const m = SRC_META[x.url] || {}; return { '@type': 'CreativeWork', name: m.title || x.label, url: x.url, ...(m.year ? { datePublished: m.year } : {}), ...(m.doi ? { identifier: 'https://doi.org/' + m.doi } : m.pmid ? { identifier: 'https://pubmed.ncbi.nlm.nih.gov/' + m.pmid + '/' } : {}) }; }) } : {}),
      ...(pageCharts.length ? { image: pageCharts.map((c) => DOMAIN + '/assets/charts/' + c.id + '.svg') } : {}) },
    ...pageCharts.map((c) => ({ '@context': 'https://schema.org', '@type': 'ImageObject', contentUrl: DOMAIN + '/assets/charts/' + c.id + '.svg', name: c.title, description: c.title + '. ' + c.sourceLine, license: LICENSE, acquireLicensePage: DOMAIN + '/terms', creditText: 'testosteronestatistics.com', creator: ORG_REF, copyrightNotice: 'Felix Hesse Media' })),
    ...(p.faq?.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map((q) => ({ '@type': 'Question', name: stripTags(q.q), acceptedAnswer: { '@type': 'Answer', text: stripTags(q.a) } })) }] : []),
    crumbSchema([['Home', DOMAIN + '/'], [cat, DOMAIN + '/#c-' + slugId(cat)], [p.h1, urlOf(p.slug)]]),
  ];
  return head({ title: p.title, desc: p.metaDescription, canonical: urlOf(p.slug), schema }) + '\n' + shell({ current: p.slug, main, rail: railHtml(p.slug), updated: updatedOf(p) });
}

// ---------- drafts from the keyword plan (mockup only) ----------
const fmtN = (v) => (v == null ? '–' : Number(v).toLocaleString('en-US'));
const kwMeta = (k) => `${fmtN(k.volume)} searches per month · KD ${k.kd ?? '–'}${k.cpc ? ' · CPC $' + k.cpc.toFixed(2) : ''}`;
function draftPage(k) {
  const ph = (t) => `<p class="draft-ph">[${t}]</p>`;
  const main = `<section class="hero hero-v2"><div class="container">
<div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow" role="navigation" aria-label="Breadcrumb"><span class="crumb-back" aria-hidden="true">←</span><a href="/">Home</a><span class="crumb-sep" aria-hidden="true">›</span><a href="/#c-${slugId(k.category)}">${esc(k.category)}</a></span><span class="draft-badge">Draft · planned page</span></span></div>
<h1>${esc(k.h1)}</h1>
<div class="short-answer"><p class="sa-label">The short answer</p>${ph('Direct answer with the key figure and its source')}</div>
<div class="stat-pills" role="list">${[1, 2, 3, 4].map((i) => `<div class="stat-pill" role="listitem"><span class="stat-pill-value">[–]</span><span class="stat-pill-label">[Key stat ${i}]</span></div>`).join('')}</div>
</div></section>
<section class="section"><div class="container"><div class="article"><div class="article-body">
<div class="note-box"><p class="note-h">Keyword plan</p><ul><li><strong>Main keyword:</strong> ${esc(k.keyword)} (${kwMeta(k)})</li>${k.secondary?.length ? `<li><strong>Also covers:</strong> ${k.secondary.map(esc).join(' · ')}</li>` : ''}<li><strong>Title:</strong> ${esc(k.title)}</li><li><strong>Priority ${k.prio}:</strong> ${esc(k.why)}</li></ul></div>
<h2>${esc(k.h1.replace(/\?$/, ''))}: statistics and data</h2>${ph('Chart from the main table, with source line')}${ph('Table with caption, values and study per row')}
<h2>In plain words</h2>${ph('Explanation in plain language')}
<h2>Questions people ask</h2>${ph('Three to five questions with sourced answers')}
<h2>Sources</h2>${ph('Primary sources with DOI or PMID')}
<p class="med-note"><strong>${ADVICE}</strong></p>
</div></div></div></section>`;
  return head({ title: k.title, desc: `Draft for the planned page ${k.h1}.`, canonical: urlOf(k.slug), noindex: true }) + '\n' + shell({ current: k.slug, main });
}

function planPage() {
  const row = (k) => `<tr><td><a href="${k.slug}">${esc(k.slug)}</a></td><td>${esc(k.keyword)}</td><td class="num">${fmtN(k.volume)}</td><td class="num">${k.kd ?? '–'}</td><td class="num">${k.cpc ? '$' + k.cpc.toFixed(2) : '–'}</td><td class="num">${k.prio}</td><td>${esc(k.overlap || k.note || k.why || '')}</td></tr>`;
  const tbl = (cap, rows) => `<div class="data-table-wrap"><table class="data-table"><caption class="table-cap">${cap}</caption><thead><tr><th scope="col">Page</th><th scope="col">Main keyword</th><th scope="col" class="num">Searches / month (US)</th><th scope="col" class="num">KD</th><th scope="col" class="num">CPC</th><th scope="col" class="num">Priority</th><th scope="col">Note</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  const live = plan.pages.filter((k) => k.status === 'live'), planned = plan.pages.filter((k) => k.status === 'planned');
  const f = plan.seedFindings;
  const rs = f.researchSeed;
  const body = `<p>${esc(f.summary)}</p>${rs ? `<p><strong>Seed "${esc(rs.seed)}" (${esc(rs.retrieved)}):</strong> ${rs.rows.map((r) => `${esc(r.keyword)} (${fmtN(r.volume)})`).join(', ')}. ${esc(rs.noise)} ${esc(rs.action)}</p>` : ''}
<div class="data-table-wrap"><table class="data-table"><caption class="table-cap">What the 100 seed terms ask for</caption><thead><tr><th scope="col">Topic</th><th scope="col" class="num">Terms</th><th scope="col">Page that answers it</th></tr></thead><tbody>${f.clusters.map((c) => `<tr><td>${esc(c.topic)}</td><td class="num">${c.terms}</td><td><a href="${c.page}">${esc(c.page)}</a></td></tr>`).join('')}</tbody></table></div>
<div class="data-table-wrap"><table class="data-table"><caption class="table-cap">Who ranks for "testosterone statistics" (US, top 10)</caption><thead><tr><th scope="col" class="num">Position</th><th scope="col">Domain</th><th scope="col" class="num">DR</th><th scope="col">Page topic</th></tr></thead><tbody>${f.serpTestosteroneStatistics.map((s) => `<tr><td class="num">${s.position}</td><td>${esc(s.domain)}</td><td class="num">${s.dr}</td><td>${esc(s.topic)}</td></tr>`).join('')}</tbody></table></div>
<h2>Existing pages (${live.length})</h2>${tbl('Existing pages and their keywords', live)}
<h2>Planned pages (${planned.length})</h2>${tbl('New pages proposed from the keyword data', planned)}
<h2>Keywords left to neighbour sites</h2><ul>${plan.neighbourSites.map((n) => `<li>${esc(n.keyword)} (${fmtN(n.volume)} per month, KD ${n.kd}): site ${esc(n.site)}</li>`).join('')}</ul>
<p class="table-note">Source: Ahrefs Keywords Explorer, US, 14 December 2026. ${fmtN(plan.ahrefsUnits.total)} of ${fmtN(plan.ahrefsUnits.budget)} units used.</p>`;
  const main = `<section class="hero hero-v2"><div class="container"><div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow"><a href="/">Home</a></span><span class="draft-badge">Internal · not published</span></span></div><h1>Keyword and page plan</h1><p class="hero-tagline">Seeds: testosterone data, testosterone statistics, testosterone stats.</p></div></section>
<section class="section"><div class="container"><div class="article"><div class="article-body legal plan">${body}</div></div></div></section>`;
  return head({ title: 'Keyword and page plan | Testosterone Statistics', desc: 'Internal keyword and page plan.', canonical: urlOf('/keyword-plan'), noindex: true }) + '\n' + shell({ current: '/keyword-plan', main });
}

// ---------- calculator (page 7) ----------
function calculatorHtml() {
  return `<div class="calc-grid" id="calc">
<section class="calc-card" aria-labelledby="calc-pct-h">
<h2 id="calc-pct-h">Percentile for your result</h2>
<p class="calc-intro">Compares a total testosterone result with the Travison 2017 percentiles for healthy, non-obese men aged 19 to 39 and, for ages 20 to 44, with the middle third of US men in your age group (Zhu 2022, morning samples).</p>
<div class="calc-row"><label for="pct-age">Age</label><input id="pct-age" type="number" inputmode="numeric" min="18" max="100" placeholder="e.g. 32"></div>
<div class="calc-row"><label for="pct-t">Total testosterone</label><div class="calc-unit"><input id="pct-t" type="number" inputmode="decimal" min="0" step="any" placeholder="e.g. 450"><select id="pct-unit" aria-label="Unit"><option>ng/dL</option><option>ng/mL</option><option>nmol/L</option></select></div></div>
<div class="calc-out" id="pct-out" aria-live="polite"><p class="calc-empty">Enter your age and result.</p></div>
</section>
<section class="calc-card" aria-labelledby="calc-conv-h">
<h2 id="calc-conv-h">Unit converter</h2>
<p class="calc-intro">1 ng/dL = 0.0347 nmol/L; 1 ng/mL = 100 ng/dL.</p>
<div class="calc-row"><label for="conv-v">Value</label><div class="calc-unit"><input id="conv-v" type="number" inputmode="decimal" min="0" step="any" placeholder="e.g. 531"><select id="conv-unit" aria-label="Unit"><option>ng/dL</option><option>ng/mL</option><option>nmol/L</option></select></div></div>
<div class="calc-out" id="conv-out" aria-live="polite"><p class="calc-empty">Enter a value.</p></div>
</section>
</div>
<p class="med-note"><strong>${ADVICE}</strong> A single test is not a diagnosis; guidelines ask for two morning measurements. The percentiles apply to lab methods calibrated to the CDC reference method; results from other methods can differ.</p>
<script type="module" src="/assets/calc-ui.js?v=${SITE_UPDATED}"></script>`;
}

// ---------- home ----------
function homePage() {
  const p = bySlug['/'];
  const libPages = pages.filter((x) => x.num >= 2);
  const featChart = charts.find((c) => c.id === 'testosterone-percentiles');
  const topics = site.categories.map((c) => `<a href="#c-${slugId(c.name)}" title="${esc(TOPIC_DESC[c.name])}">${icon(CAT_ICON[c.name])}<span class="tt"><b>${esc(c.name)}</b><small>${esc(TOPIC_DESC[c.name])}</small></span>${icon('arrow')}</a>`).join('')
    + `<a href="/testosterone-calculator" title="Percentile for your result, ng/dL to nmol/L">${icon('calc')}<span class="tt"><b>Testosterone calculator</b><small>Percentile for your result, ng/dL to nmol/L</small></span>${icon('arrow')}</a>`;
  const primary = [
    ['TR', 'Travison 2017', 'J Clin Endocrinol Metab, 2017 · Harmonized reference ranges, 9,054 men', 'https://doi.org/10.1210/jc.2016-2935'],
    ['ZH', 'Zhu 2022', 'Journal of Urology, 2022 · Age-specific cutoffs, men aged 20 to 44', 'https://doi.org/10.1097/JU.0000000000002928'],
    ['LO', 'Lokeshwar 2020', 'European Urology Focus, 2020 · Decline in young US men, 1999 to 2016', 'https://pubmed.ncbi.nlm.nih.gov/32081788/'],
    ['MU', 'Mulligan 2006', 'HIM study · 2,162 US men 45 and older, primary care', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1569444'],
  ];
  const chips = [['All', libPages.length]].concat(site.categories.map((c) => [c.name, c.pages.length]));
  const cards = libPages.map((x) => `<a class="lib-card" href="${x.slug}" data-k="${esc(catOf(x.slug))}"><span class="lib-thumb">${thumbFor(x.slug)}<span class="lib-kind">${esc(catOf(x.slug))}</span></span><span class="lib-info"><h3 class="card-h">${esc(x.h1)}</h3><small>${esc(x.metaDescription)}</small></span></a>`).join('');
  const catSections = site.categories.map((c) => `<div class="cat-anchor" id="c-${slugId(c.name)}"></div>`).join('');
  const how = [
    ['Measured, not guessed', 'Figures come from blood tests in peer-reviewed studies, national health surveys, health records and insurance claims, not from online polls. Prices come from dated price guides.'],
    ['Every figure is cited', 'Each statistic names its source, listed with authors, year, journal, DOI or PubMed number and a note on how it was checked. Sample size, age group and year are stated next to the number.'],
    ['Free to reuse', REUSE],
  ];
  const main = `<section class="brand-hero"><div class="brand-hero-in"><div class="hero-copy">
<span class="eyebrow">Independent data hub · updated ${longDate(SITE_UPDATED)}</span>
<h1>${esc(p.h1)}</h1>
<p>${p.tagline}</p>
<div class="brand-cta"><a class="wa-btn primary" href="#library">Browse all ${libPages.length} statistics</a><a class="wa-btn" href="/testosterone-calculator">Testosterone calculator</a></div></div>
<nav class="hero-topics" aria-label="Explore by topic">${topics}</nav>
<section class="cite-strip" aria-labelledby="h-primary"><p class="cite-h" id="h-primary">Primary sources</p><ul>${primary.map(([m, n, s, u]) => `<li><a href="${u}" target="_blank" rel="noopener"><span class="cite-mono" aria-hidden="true">${m}</span><span class="cite-txt"><b>${n}</b><small>${esc(s)}</small></span>${icon('ext')}</a></li>`).join('')}</ul></section>
</div>
<div class="hero-side"><a class="feat" href="/normal-testosterone-levels" aria-label="Featured statistic"><span class="feat-thumb"><img src="/assets/charts/${featChart.id}.svg" alt="${esc(featChart.title)}" width="1200" height="600" fetchpriority="high"></span>
<span class="feat-info"><span class="feat-kicker">Featured statistic</span><h2 class="feat-h">${p.featured}</h2>
${pillsHtml(p.pills, { sources: false })}
<small>Source: ${[...new Set(['Travison 2017', ...p.pills.flatMap((x) => (x.source || '').split('; ').filter(Boolean))])].join(' · ')}</small></span></a></div>
</section>
<section class="home-block" id="library" aria-labelledby="h-lib">${catSections}<div class="home-top"><h2 id="h-lib">Testosterone stats and research: statistics library</h2><span class="lib-count"><span id="lib-shown">${libPages.length}</span> of ${libPages.length} statistics</span></div>
<div class="lib-bar"><div class="lib-chips" role="group" aria-label="Filter statistics by topic">${chips.map(([k, n], i) => `<button type="button" class="lib-chip" aria-pressed="${i === 0}" data-k="${esc(k)}">${esc(k)}<span class="c">${n}</span></button>`).join('')}</div></div>
<div class="lib-grid">${cards}</div></section>
${drafts.length ? `<section class="home-block" aria-labelledby="h-plan"><div class="home-top"><h2 id="h-plan">Planned statistics</h2><a href="/keyword-plan">Keyword plan →</a></div>
<div class="lib-grid">${drafts.map((k) => `<a class="lib-card draft-card" href="${k.slug}"><span class="lib-thumb"><span class="thumb-ph"><span class="thumb-ic">${icon(CAT_ICON[k.category] || 'levels')}</span><b>${fmtN(k.volume)}</b></span><span class="lib-kind">Draft · ${esc(k.category)}</span></span><span class="lib-info"><h3 class="card-h">${esc(k.h1)}</h3><small>${esc(k.keyword)} · ${kwMeta(k)}</small></span></a>`).join('')}</div></section>` : ''}
<section class="home-block" aria-labelledby="h-upd"><div class="home-top"><h2 id="h-upd">Latest updates</h2><a href="/feed.xml">RSS →</a></div>
<ul class="upd-list">${updates.slice(0, 5).map((u) => `<li><time datetime="${u.date}">${u.date}</time><a href="${u.href || '/'}"><b>${esc(u.title)}</b></a><small>${esc(u.text || '')}</small></li>`).join('')}</ul></section>
<section class="home-block about-strip" aria-labelledby="h-how"><div class="home-top"><h2 id="h-how">How the numbers are made</h2><a href="/sources">All sources →</a></div>
<div class="how-grid">${how.map(([h, t]) => `<div class="how-card"><h3>${h}</h3><p>${t}</p></div>`).join('')}</div>
<p class="med-note"><strong>${ADVICE}</strong></p></section>`;
  const schema = [
    { '@context': 'https://schema.org', ...WEBSITE, keywords: 'testosterone statistics, testosterone stats, testosterone research, testosterone data', publisher: ORG_REF },
    { '@context': 'https://schema.org', ...ORG },
  ];
  return head({ title: p.title, desc: p.metaDescription, canonical: DOMAIN + '/', schema }) + '\n' + shell({ current: '/', main: `<div class="home">${main}</div>` });
}

// ---------- simple pages ----------
function simplePage({ slug, title, desc, h1, lead, body, noindex = false, updated }) {
  const date = updatedOf({ updated });
  const main = `<section class="hero hero-v2"><div class="container"><div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow" role="navigation" aria-label="Breadcrumb"><span class="crumb-back" aria-hidden="true">←</span><a href="/">Home</a></span><span class="meta-upd"><span class="meta-label">Last updated:</span><span class="meta-date">${longDate(date)}</span></span></span></div><h1>${esc(h1)}</h1>${lead ? `<p class="hero-tagline">${lead}</p>` : ''}</div></section>
<section class="section"><div class="container"><div class="article"><div class="article-body legal">${body}</div></div></div></section>`;
  const page = { '@context': 'https://schema.org', '@type': PAGE_TYPE[slug] || 'WebPage', name: h1, description: desc, url: urlOf(slug), inLanguage: 'en', dateModified: date, isPartOf: WEBSITE, publisher: ORG_REF };
  return head({ title, desc, canonical: urlOf(slug), noindex, schema: [page, crumbSchema([['Home', DOMAIN + '/'], [h1, urlOf(slug)]])] }) + '\n' + shell({ current: slug, main, updated: date });
}

// dist/404.html: Vercel shows it for every unknown address (status 404). Not in the sitemap, no canonical address.
function notFoundPage() {
  const main = `<section class="hero hero-v2"><div class="container"><h1>Page not found</h1><p class="hero-tagline">This address does not exist: use the search, go back to the <a href="/">statistics library</a> or open the <a href="/sources">list of sources</a>.</p></div></section>`;
  return head({ title: 'Page not found | Testosterone Statistics', desc: 'This address does not exist on testosteronestatistics.com.', noindex: true }) + '\n' + shell({ current: null, main });
}

function sourcesPage() {
  const byCat = site.categories.map((c) => {
    const urls = new Set(); const list = [];
    for (const s of c.pages) for (const src of bySlug[s].sources || []) if (src.url && !urls.has(src.url)) { urls.add(src.url); list.push(src); }
    return `<h2 id="s-${slugId(c.name)}">${esc(c.name)}</h2>${sourcesHtml(list)}`;
  }).join('');
  const body = `<p>Every number on this site is tied to a source listed on its page: a study, survey, guideline or official notice, or for prices a dated price guide. This page collects all ${allSources.length} sources in one place, grouped by topic. Values are given in ng/dL; 1 ng/dL = 0.0347 nmol/L.</p>
<h2>How the numbers are made</h2><ul><li><strong>Measured, not guessed.</strong> Figures come from blood tests in peer-reviewed studies, national health surveys, health records and insurance claims, not from online polls. Prices come from dated price guides.</li><li><strong>Every figure is cited.</strong> Each statistic names its source. The lists give authors, year, title, journal or publisher, DOI or PubMed number, study type and the date the source was accessed. Sample size, age group and year are stated next to the number.</li><li><strong>Checked by hand.</strong> Each source carries a note on what was checked (full text, abstract or web page) and when. Where only an abstract or a summary was available, the note says so. Retracted studies are marked and cited only to explain where a claim comes from.</li><li><strong>Free to reuse.</strong> ${REUSE}</li></ul>
${byCat}<p class="med-note"><strong>${ADVICE}</strong></p>`;
  return simplePage({ slug: '/sources', title: 'Sources and Methodology | Testosterone Statistics', desc: `All ${allSources.length} studies, surveys and guidelines behind the figures on testosteronestatistics.com, grouped by topic.`, h1: 'Sources and methodology', lead: 'Where every number on this site comes from.', body, updated: SITE_UPDATED });
}

// ---------- write ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets/charts'), { recursive: true });
const out = (slug, html) => fs.writeFileSync(path.join(DIST, slug === '/' ? 'index.html' : slug.slice(1) + '.html'), html);

out('/', homePage());
for (const p of pages.filter((x) => x.num >= 2)) out(p.slug, statPage(p));
out('/sources', sourcesPage());
for (const l of LEGAL) out(l.slug, simplePage(l));
out('/404', notFoundPage());
// Sponsorships (owner, 2027-01-02): texts and booking form are in build/lib/sponsoring/page.js; noindex, so the page count of tools/check.mjs stays
const SPONSORS = SPN.META({ domain: 'testosteronestatistics.com' });
out('/sponsors', simplePage({ slug: '/sponsors', title: SPONSORS.title, desc: SPONSORS.description, h1: SPONSORS.h1, lead: SPONSORS.tagline, body: SPN.page({ name: 'Testosterone Statistics', domain: 'testosteronestatistics.com', adult: false, publisher: { company: 'Felix Hesse Media', address: 'Wiener Str. 46a, 01069 Dresden, Germany' } }, { asset: (name) => `/assets/${name}?v=${SITE_UPDATED}` }), noindex: true, updated: '2027-01-02' }));
for (const k of drafts) out(k.slug, draftPage(k));
if (!PRODUCTION) out('/keyword-plan', planPage());

for (const c of charts) fs.writeFileSync(path.join(DIST, 'assets/charts', c.id + '.svg'), chartSvg(c));
// chart data as JSON (internal fields cite/raw/muted left out)
for (const c of charts) fs.writeFileSync(path.join(DIST, 'assets/charts', c.id + '.json'), JSON.stringify({ id: c.id, title: c.title, description: c.meta || '', unit: c.unit, source: c.sourceLine.replace(/^Source: /, ''), page: urlOf(c.page), license: LICENSE, credit: 'testosteronestatistics.com', ...(c.markerName ? { markerName: c.markerName } : {}), ...(c.note ? { note: c.note } : {}), series: c.series.map((s) => ({ name: s.name, points: s.points.map(({ cite, raw, muted, ...pt }) => pt) })) }, null, 2) + '\n');
// stylesheets go out without comments: the source files carry work notes that are not meant for the public. Quoted strings stay as they are.
const cssPublic = (css) => css.replace(/("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|\/\*[\s\S]*?\*\//g, (m, str) => str || '').replace(/(\r?\n)\s*\n/g, '$1').trimStart();
for (const f of fs.readdirSync(path.join(ROOT, 'src/assets'))) {
  const from = path.join(ROOT, 'src/assets', f), to = path.join(DIST, 'assets', f);
  if (f.endsWith('.css')) fs.writeFileSync(to, cssPublic(fs.readFileSync(from, 'utf8'))); else fs.copyFileSync(from, to);
}
const sx = (name) => fs.readFileSync(path.join(ROOT, 'build/lib/sponsoring', name), 'utf8');
fs.appendFileSync(path.join(DIST, 'assets/site.css'), '\n' + cssPublic(sx('site.css')));
fs.appendFileSync(path.join(DIST, 'assets/site.js'), '\n' + sx('site.js'));
fs.writeFileSync(path.join(DIST, 'assets/badge.js'), sx('art.js')); // draws certificate and badge on /sponsors
fs.writeFileSync(path.join(DIST, 'favicon.svg'), LOGO.replace('class="brand-mark" ', 'xmlns="http://www.w3.org/2000/svg" ').replace('var(--accent)', '#ff8a3d'));

// search index + calculator data for the browser
fs.writeFileSync(path.join(DIST, 'assets/search.json'), JSON.stringify(pages.filter((x) => x.num >= 2).map((x) => ({ u: x.slug, t: x.h1, c: catOf(x.slug) }))));

// chart data as CSV
const csvCell = (v) => (/[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? ''));
for (const c of charts) {
  const rows = [['series', 'label', 'value', 'low', 'high', 'marker', 'first_change', 'maximum_effect', 'approximate', 'unit', 'source']];
  for (const sr of c.series) for (const pt of sr.points) rows.push([sr.name, pt.label, pt.value ?? '', pt.low ?? '', pt.high ?? '', pt.marker ?? '', pt.start?.text ?? '', pt.end?.text ?? '', pt.approx ? 'yes' : '', c.unit, c.sourceLine.replace(/^Source: /, '')]);
  fs.writeFileSync(path.join(DIST, 'assets/charts', c.id + '.csv'), rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n');
}
// update feed + llms.txt
const rfc = (d) => new Date(d + 'T00:00:00Z').toUTCString();
fs.writeFileSync(path.join(DIST, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Testosterone Statistics updates</title><link>${DOMAIN}/</link><description>${esc(bySlug['/'].metaDescription)}</description><language>en</language><lastBuildDate>${rfc(updates[0].date)}</lastBuildDate>\n${updates.slice(0, 30).map((u) => `<item><title>${esc(u.title)}</title><link>${urlOf(u.href || '/')}</link><guid isPermaLink="false">${esc(u.date + ':' + (u.href || u.title))}</guid><pubDate>${rfc(u.date)}</pubDate><description>${esc(u.text || '')}</description></item>`).join('\n')}\n</channel></rss>\n`);
fs.writeFileSync(path.join(DIST, 'llms.txt'), `# Testosterone Statistics (testosteronestatistics.com)\n\n> ${bySlug['/'].metaDescription}\n\n## About\n\nIndependent data hub published by Felix Hesse Media. Every figure names its source: a study, survey, guideline or official notice, or for prices a dated price guide. ${ADVICE}\n\n## Pages\n\n${pages.filter((x) => x.num >= 2).map((x) => `- [${x.h1}](${urlOf(x.slug)}): ${x.metaDescription}`).join('\n')}\n\n## Data\n\n- All sources: ${DOMAIN}/sources\n- Charts as SVG and CSV: ${DOMAIN}/assets/charts/<chart-id>.svg and .csv\n- Update feed: ${DOMAIN}/feed.xml\n- Sitemap: ${DOMAIN}/sitemap.xml\n\n## Citation\n\nCite as: testosteronestatistics.com (${YEAR}). Page title. URL. Please also cite the primary source named on the page.\n`);

// sitemap + robots
const urls = [['/', SITE_UPDATED], ...pages.filter((x) => x.num >= 2).map((x) => [x.slug, updatedOf(x)]), ['/sources', SITE_UPDATED], ...LEGAL.map((l) => [l.slug, updatedOf(l)])];
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, d]) => `  <url><loc>${urlOf(u)}</loc><lastmod>${d}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), DOMAIN_LIVE ? `User-agent: *\nAllow: /\nDisallow: /supporters.json\n\nSitemap: ${DOMAIN}/sitemap.xml\n` : `User-agent: *\nAllow: /\n\n# Domain not connected yet: every page carries noindex until it is (DOMAIN_LIVE in build.mjs).\n`);
if (!DOMAIN_LIVE) console.log('Domain not connected yet: every page noindex, no sitemap line in robots.txt.');
console.log(`built ${urls.length} pages, ${charts.length} charts -> dist/`);
