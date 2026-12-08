// Static site generator for testosteronestatistics.com
// Input: data/pages/*.json (verbatim doc content), data/site.json, data/charts/*.json, src/assets/*
// Output: dist/ (one .html per URL, served with cleanUrls on Vercel)
import fs from 'node:fs';
import path from 'node:path';
import { renderChart } from './src/chart.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const DIST = path.join(ROOT, 'dist');
const DOMAIN = 'https://testosteronestatistics.com';
const UPDATED_ISO = '2026-12-08';
const UPDATED_LONG = '8 December 2026';
const YEAR = '2026';
const ADVICE = 'Information only, not medical advice.';

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/^﻿/, ''));
const site = readJson('data/site.json');
const pages = fs.readdirSync(path.join(ROOT, 'data/pages')).map((f) => readJson('data/pages/' + f)).sort((a, b) => a.num - b.num);
const bySlug = Object.fromEntries(pages.map((p) => [p.slug, p]));
const charts = fs.readdirSync(path.join(ROOT, 'data/charts')).map((f) => readJson('data/charts/' + f));
const chartsByPage = {};
for (const c of readJson('tools/chart-specs.json')) { (chartsByPage['/' + c.page] ||= []).push(charts.find((x) => x.id === c.id)); }
const allSources = readJson('data/sources.json');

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
function head({ title, desc, canonical, schema = [], noindex = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta name="theme-color" content="#0a1424">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Testosterone Statistics">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/base.css?v=${UPDATED_ISO}">
<link rel="stylesheet" href="/assets/site.css?v=${UPDATED_ISO}">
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
<div class="header-actions"><button type="button" class="shell-icon shell-search-open" id="shell-search-open" aria-label="Search" aria-controls="shell-search">${icon('search')}</button><a class="shell-adv" href="/contact">Advertise</a></div>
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

const PARTNERS = [
  { url: 'https://penisstatistics.com/', name: 'Penis Statistics', note: 'Penis size and male anatomy' },
  { url: 'https://sexstatisticshub.com/', name: 'Sex Statistics Hub', note: 'Sex and relationships' },
  { url: 'https://onlyfansstatistics.com/', name: 'OnlyFans Statistics', note: 'OnlyFans data hub' },
];

function footer() {
  const col = (title, links) => `<details class="fv4-col" open><summary><p class="fv4-title">${esc(title)}</p></summary><ul class="fv4-list">${links.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}</ul></details>`;
  const levels = ['/testosterone-levels-by-age', '/average-testosterone-levels', '/normal-testosterone-levels', '/free-testosterone-levels'].map((s) => [s, bySlug[s].h1]);
  const trends = ['/testosterone-levels-over-time', '/low-testosterone-statistics', '/testosterone-levels-by-country', '/trt-statistics'].map((s) => [s, bySlug[s].h1]);
  const siteLinks = [['/sources', 'Sources and methodology'], ['/testosterone-calculator', 'Testosterone calculator'], ['/about', 'About'], ['/contact', 'Contact']];
  return `<footer class="site-footer" data-footer="v4"><div class="container">
<div class="fv4-head"><div class="fv4-id">${BRAND}<p class="fv4-tag">Independent data hub · Every figure sourced</p></div></div>
<div class="fv4-grid">${col('Levels', levels)}${col('Trends and groups', trends)}${col('Site', siteLinks)}</div>
<div class="fv4-partners"><p class="fv4-title">Partner sites</p><ul class="fv4-plist">${PARTNERS.map((p) => `<li><a href="${p.url}" target="_blank" rel="noopener">${icon('ext')}<span><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span></a></li>`).join('')}</ul></div>
<p class="fv4-disclaimer"><strong>${ADVICE}</strong> Independent data hub. Published by Felix Hesse Media.</p>
<div class="fv4-bottom"><div class="fv4-legal"><span>&copy; ${YEAR} testosteronestatistics.com · Published by Felix Hesse Media</span><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/legal-notice">Legal notice</a></div><span class="fv4-updated">Last updated: ${UPDATED_ISO}</span></div>
</div></footer>`;
}

function shell({ current, main, rail = '' }) {
  return `<body class="shell-collapsed">
${header()}
<div class="shell">
${sidebar(current)}
<div class="shell-main">
${rail ? `<div class="watch"><div class="watch-col">${main}</div>${rail}</div>` : main}
${footer()}
</div>
</div>
<script src="/assets/site.js?v=${UPDATED_ISO}" defer></script>
<script defer src="/_vercel/insights/script.js"></script>
</body>
</html>`;
}

const ORG = { '@type': 'Organization', name: 'Felix Hesse Media', url: DOMAIN + '/' };
const crumbSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

// ---------- shared blocks ----------
function pillsHtml(pills) {
  if (!pills?.length) return '';
  return `<div class="stat-pills" role="list">${pills.map((p) => `<div class="stat-pill${p.value ? '' : ' stat-pill-text'}" role="listitem">${p.value ? `<span class="stat-pill-value">${esc(p.value)}</span>` : ''}<span class="stat-pill-label">${p.label}</span></div>`).join('')}</div>`;
}

function tableHtml(t, num) {
  const isNum = (s) => /^[\s\-–~<>]*(about |minus )?\d/.test(stripTags(s));
  const numCols = t.header.map((_, i) => t.rows.length && t.rows.every((r) => !r[i] || isNum(r[i])) && i > 0);
  return `<h3 class="table-h">${num ? `Table ${num}: ${esc(t.caption)}` : esc(t.caption.charAt(0).toUpperCase() + t.caption.slice(1))}</h3>
<div class="data-table-wrap"><table class="data-table"><caption class="visually-hidden">${esc(t.caption)}</caption>
<thead><tr>${t.header.map((h, i) => `<th scope="col"${numCols[i] ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
<tbody>${t.rows.map((r) => `<tr>${r.map((c, i) => `<td${numCols[i] ? ' class="num"' : ''}>${c || '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.note ? `<p class="table-note">${t.note}</p>` : ''}`;
}

function sourcesHtml(sources) {
  return `<ul class="sources-list">${sources.map((s, i) => `<li><span class="src-id">[${i + 1}]</span> ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)}</li>`).join('')}</ul>`;
}

function faqHtml(faq) {
  if (!faq?.length) return '';
  return `<h2 id="questions">Questions people ask</h2><div class="faq-list">${faq.map((f) => `<details class="faq-item"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}</div>`;
}

function chartFigure(c, eager) {
  return `<figure class="hero-chart-wrap"><img src="/assets/charts/${c.id}.svg" alt="${esc(c.title)}" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async" width="1200" height="600"><figcaption class="hero-chart-caption">${esc(c.title)} · ${esc(c.sourceLine)}</figcaption></figure>`;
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
<a class="rail-ad" href="/contact"><small>Partner space</small><b>Advertise on testosteronestatistics.com</b></a>
</aside>`;
}

// ---------- stat page ----------
function statPage(p) {
  const cfg = site.pages[p.slug] || {};
  const cat = cfg.category;
  const pageCharts = chartsByPage[p.slug] || [];
  const nSrc = p.sources?.length || 0;
  const firstLink = cfg.firstParagraphLink ? `<p class="first-link">Values for every age group: <a href="${cfg.firstParagraphLink}">${esc(bySlug[cfg.firstParagraphLink].h1)}</a>.</p>` : '';
  const hero = `<section class="hero hero-v2"><div class="container">
<div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow" role="navigation" aria-label="Breadcrumb"><span class="crumb-back" aria-hidden="true">←</span><a href="/">Home</a><span class="crumb-sep" aria-hidden="true">›</span><a href="/#c-${slugId(cat)}">${esc(cat)}</a></span><span class="meta-upd"><span class="pulse-dot" aria-hidden="true"></span><span class="meta-label">Last updated:</span><span class="meta-date">${UPDATED_LONG}</span></span><span class="meta-src">${nSrc} source${nSrc === 1 ? '' : 's'}</span></span></div>
<h1>${esc(p.h1)}</h1>
${p.shortAnswer ? `<div class="short-answer"><p class="sa-label">The short answer</p><p>${p.shortAnswer}</p></div>` : ''}
${firstLink}
${pageCharts.length || p.pills?.length ? `<div class="hero-grid">${pageCharts[0] ? chartFigure(pageCharts[0], true) : ''}${pillsHtml(p.pills)}</div>` : ''}
</div></section>`;

  const toc = [];
  let body = '';
  if (p.tables?.length || pageCharts.length > 1) {
    toc.push(['data', 'The data']);
    body += `<h2 id="data">The data</h2>`;
    p.tables.forEach((t, i) => {
      const c = pageCharts.find((x) => x.tableCaption === t.caption && x !== pageCharts[0]);
      if (c) body += chartFigure(c, false);
      body += tableHtml(t, p.tables.length > 1 ? i + 1 : 0);
    });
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
    { '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, description: p.metaDescription, dateModified: UPDATED_ISO, datePublished: UPDATED_ISO, mainEntityOfPage: urlOf(p.slug), publisher: ORG, author: ORG },
    crumbSchema([['Home', DOMAIN + '/'], [cat, DOMAIN + '/#c-' + slugId(cat)], [p.h1, urlOf(p.slug)]]),
  ];
  return head({ title: p.title, desc: p.metaDescription, canonical: urlOf(p.slug), schema }) + '\n' + shell({ current: p.slug, main, rail: railHtml(p.slug) });
}

// ---------- calculator (page 7) ----------
function calculatorHtml() {
  return `<div class="calc-grid" id="calc">
<section class="calc-card" aria-labelledby="calc-pct-h">
<h2 id="calc-pct-h">Percentile for your result</h2>
<p class="calc-intro">Compares a total testosterone result with the Travison 2017 percentiles for healthy, non-obese men aged 19 to 39 and, for ages 20 to 44, with the Zhu 2022 typical range for your age group.</p>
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
<p class="med-note"><strong>${ADVICE}</strong> A single test is not a diagnosis; guidelines ask for two morning measurements.</p>
<script type="module" src="/assets/calc-ui.js?v=${UPDATED_ISO}"></script>`;
}

// ---------- home ----------
function homePage() {
  const p = bySlug['/'];
  const libPages = pages.filter((x) => x.num >= 2);
  const featChart = charts.find((c) => c.id === 'testosterone-percentiles');
  const topics = site.categories.map((c) => `<a href="#c-${slugId(c.name)}" title="${esc(TOPIC_DESC[c.name])}">${icon(CAT_ICON[c.name])}<span class="tt"><b>${esc(c.name)}</b><small>${esc(TOPIC_DESC[c.name])}</small></span>${icon('arrow')}</a>`).join('')
    + `<a href="/testosterone-calculator" title="Percentile for your age, ng/dL to nmol/L">${icon('calc')}<span class="tt"><b>Testosterone calculator</b><small>Percentile for your age, ng/dL to nmol/L</small></span>${icon('arrow')}</a>`;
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
    ['Measured, not guessed', 'Figures come from blood tests in peer-reviewed studies and national health surveys, not from online polls.'],
    ['Every figure is cited', 'Each statistic links to its study with a DOI. Sample size, age group and year are stated next to the number.'],
    ['Free to reuse', 'Charts and tables can be quoted with a link back.'],
  ];
  const main = `<section class="brand-hero"><div class="brand-hero-in"><div class="hero-copy">
<span class="eyebrow">Independent data hub · updated ${UPDATED_LONG}</span>
<h1>${esc(p.h1)}</h1>
<p>${p.tagline}</p>
<div class="brand-cta"><a class="wa-btn primary" href="#library">Browse all ${libPages.length} statistics</a><a class="wa-btn" href="/testosterone-calculator">Testosterone calculator</a></div></div>
<nav class="hero-topics" aria-label="Explore by topic">${topics}</nav>
<section class="cite-strip" aria-labelledby="h-primary"><p class="cite-h" id="h-primary">Primary sources</p><ul>${primary.map(([m, n, s, u]) => `<li><a href="${u}" target="_blank" rel="noopener"><span class="cite-mono" aria-hidden="true">${m}</span><span class="cite-txt"><b>${n}</b><small>${esc(s)}</small></span>${icon('ext')}</a></li>`).join('')}</ul></section>
</div>
<div class="hero-side"><a class="feat" href="/normal-testosterone-levels" aria-label="Featured statistic"><span class="feat-thumb"><img src="/assets/charts/${featChart.id}.svg" alt="${esc(featChart.title)}" width="1200" height="600" fetchpriority="high"></span>
<span class="feat-info"><span class="feat-kicker">Featured statistic</span><h2 class="feat-h">${p.featured}</h2>
${pillsHtml(p.pills)}
<small>Source: Travison 2017 · Zhu 2022 · Lokeshwar 2020 · Mulligan 2006</small></span></a></div>
</section>
<section class="home-block" id="library" aria-labelledby="h-lib">${catSections}<div class="home-top"><h2 id="h-lib">Statistics library</h2><span class="lib-count"><span id="lib-shown">${libPages.length}</span> of ${libPages.length} statistics</span></div>
<div class="lib-bar"><div class="lib-chips" role="group" aria-label="Filter statistics by topic">${chips.map(([k, n], i) => `<button type="button" class="lib-chip" aria-pressed="${i === 0}" data-k="${esc(k)}">${esc(k)}<span class="c">${n}</span></button>`).join('')}</div></div>
<div class="lib-grid">${cards}</div></section>
<section class="home-block about-strip" aria-labelledby="h-how"><div class="home-top"><h2 id="h-how">How the numbers are made</h2><a href="/sources">All sources →</a></div>
<div class="how-grid">${how.map(([h, t]) => `<div class="how-card"><h3>${h}</h3><p>${t}</p></div>`).join('')}</div>
<p class="med-note"><strong>${ADVICE}</strong></p></section>`;
  const schema = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Testosterone Statistics', url: DOMAIN + '/', publisher: ORG },
    { '@context': 'https://schema.org', ...ORG },
  ];
  return head({ title: p.title, desc: p.metaDescription, canonical: DOMAIN + '/', schema }) + '\n' + shell({ current: '/', main: `<div class="home">${main}</div>` });
}

// ---------- simple pages ----------
function simplePage({ slug, title, desc, h1, lead, body }) {
  const main = `<section class="hero hero-v2"><div class="container"><div class="hero-meta-row"><span class="hero-meta-pill"><span class="meta-eyebrow" role="navigation" aria-label="Breadcrumb"><span class="crumb-back" aria-hidden="true">←</span><a href="/">Home</a></span><span class="meta-upd"><span class="meta-label">Last updated:</span><span class="meta-date">${UPDATED_LONG}</span></span></span></div><h1>${esc(h1)}</h1>${lead ? `<p class="hero-tagline">${lead}</p>` : ''}</div></section>
<section class="section"><div class="container"><div class="article"><div class="article-body legal">${body}</div></div></div></section>`;
  return head({ title, desc, canonical: urlOf(slug), schema: [crumbSchema([['Home', DOMAIN + '/'], [h1, urlOf(slug)]])] }) + '\n' + shell({ current: slug, main });
}

function sourcesPage() {
  const byCat = site.categories.map((c) => {
    const urls = new Set(); const list = [];
    for (const s of c.pages) for (const src of bySlug[s].sources || []) if (src.url && !urls.has(src.url)) { urls.add(src.url); list.push(src); }
    return `<h2 id="s-${slugId(c.name)}">${esc(c.name)}</h2>${sourcesHtml(list)}`;
  }).join('');
  const body = `<p>Every number on this site is tied to the study, survey or guideline listed on its page. This page collects all ${allSources.length} sources in one place, grouped by topic. Values are given in ng/dL; 1 ng/dL = 0.0347 nmol/L.</p>
<h2>How the numbers are made</h2><ul><li><strong>Measured, not guessed.</strong> Figures come from blood tests in peer-reviewed studies and national health surveys, not from online polls.</li><li><strong>Every figure is cited.</strong> Each statistic links to its study with a DOI. Sample size, age group and year are stated next to the number.</li><li><strong>Free to reuse.</strong> Charts and tables can be quoted with a link back.</li></ul>
${byCat}<p class="med-note"><strong>${ADVICE}</strong></p>`;
  return simplePage({ slug: '/sources', title: 'Sources and Methodology | Testosterone Statistics', desc: `All ${allSources.length} studies, surveys and guidelines behind the figures on testosteronestatistics.com, grouped by topic.`, h1: 'Sources and methodology', lead: 'Where every number on this site comes from.', body });
}

const LEGAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/legal.json'), 'utf8'));

// ---------- write ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets/charts'), { recursive: true });
const out = (slug, html) => fs.writeFileSync(path.join(DIST, slug === '/' ? 'index.html' : slug.slice(1) + '.html'), html);

out('/', homePage());
for (const p of pages.filter((x) => x.num >= 2)) out(p.slug, statPage(p));
out('/sources', sourcesPage());
for (const l of LEGAL) out(l.slug, simplePage(l));

for (const c of charts) fs.writeFileSync(path.join(DIST, 'assets/charts', c.id + '.svg'), renderChart(c));
for (const f of fs.readdirSync(path.join(ROOT, 'src/assets'))) fs.copyFileSync(path.join(ROOT, 'src/assets', f), path.join(DIST, 'assets', f));
fs.writeFileSync(path.join(DIST, 'favicon.svg'), LOGO.replace('class="brand-mark" ', 'xmlns="http://www.w3.org/2000/svg" ').replace('var(--accent)', '#ff8a3d'));

// search index + calculator data for the browser
fs.writeFileSync(path.join(DIST, 'assets/search.json'), JSON.stringify(pages.filter((x) => x.num >= 2).map((x) => ({ u: x.slug, t: x.h1, c: catOf(x.slug) }))));

// sitemap + robots
const urls = ['/', ...pages.filter((x) => x.num >= 2).map((x) => x.slug), '/sources', ...LEGAL.map((l) => l.slug)];
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${urlOf(u)}</loc><lastmod>${UPDATED_ISO}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);
console.log(`built ${urls.length} pages, ${charts.length} charts -> dist/`);
