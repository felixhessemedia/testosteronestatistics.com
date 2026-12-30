// Topic picture (infographic) at the top of the homepage, for every statistics site (owner 2026-12-23: every homepage gets an
// infographic in the look of its own topic, good enough that people want to share it).
// The pictures are drawn by _network/infographic/ (specs/<site key>.mjs) and lie as files in src/infographic/ of the site:
//   home.webp / home.png (1440 x 1200, computers), phone.webp / phone.png (1080 x 1350, phones and social feeds), picture.json
//   (title, text for screen readers, every figure in the picture with its id in stats.json or charts.json, sources).
// Safety: the build compares every figure in picture.json with the data of the site. If one was corrected since, the picture
// is NOT shown (the featured report takes its place) and the build says which figure changed: draw it again, never leave an
// old number on the page.
//
// Master copy: _network/blocks/infographic.mjs. A site keeps a copy in build/lib/; change the master and run
// `node _network/tools/infographic-adopt.mjs <site-folder>` again. CSS: infographic.css, browser part: infographic.js.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { shareBar } from './placements.mjs';

export const INFOGRAPHIC_VERSION = '2026-12-23';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DIR = 'assets/infographic';
const PIN = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor"><path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026z"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/></svg>';
const CODE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.500 7 4 12l4.500 5M15.500 7l4.500 5-4.500 5"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.500 12.500V19h15v-6.500M12 15V4M8 8l4-4 4 4"/></svg>';

// Current value of a figure in the data of the site; undefined when the data does not have it (any more).
function now(D, id) {
  const [a, ...rest] = String(id).split('#');
  if (!rest.length) return D.statById?.[a]?.value;
  return D.chartById?.[a]?.data?.find((d) => d.label === rest.join('#'))?.value;
}

// Reads src/infographic/, writes the files to dist and returns { home, <other names> } for the templates.
export function loadInfographics(root, D, out) {
  const src = join(root, 'src/infographic'), all = {};
  if (!existsSync(src)) return all;
  for (const file of readdirSync(src).filter((f) => f.endsWith('.json'))) {
    const pic = JSON.parse(readFileSync(join(src, file), 'utf8')), name = file === 'picture.json' ? 'home' : file.slice(0, -5);
    const old = (pic.figures || []).filter((f) => f.id && String(now(D, f.id)) !== String(f.v)).map((f) => `${f.id}: ${f.v} in the picture, ${now(D, f.id) ?? 'missing'} in the data`);
    if (old.length) { console.log(`infographic "${name}" not shown, figures changed: ${old.join('; ')}. Draw it again: node ../_network/infographic/render.mjs ${pic.key}`); continue; }
    const files = name === 'home' ? ['home', 'phone'] : [name], h = createHash('sha1');
    if (files.some((f) => !existsSync(join(src, f + '.webp')) || !existsSync(join(src, f + '.png')))) { console.log(`infographic "${name}": picture files missing`); continue; }
    for (const f of files) for (const x of ['webp', 'png']) { const b = readFileSync(join(src, `${f}.${x}`)); h.update(b); out(`${DIR}/${f}.${x}`, b); }
    all[name] = { ...pic, name, v: h.digest('hex').slice(0, 8) };
  }
  return all;
}

const val = (f) => `${typeof f.v === 'number' && f.v >= 10000 ? f.v.toLocaleString('en-US') : f.v}${f.unit === '%' ? '%' : f.unit ? ' ' + f.unit : ''}`;
// The figures of the picture as text: for screen readers, search engines and everyone who wants to check a source.
export function figureList(D, pic, sources = '/sources') {
  const ref = (k) => (D.sourceByKey?.[k] ? `<a href="${sources}#src-${esc(k)}">[${esc(k)}]</a>` : esc(k || ''));
  return `<ul>${(pic.figures || []).map((f) => `<li><b>${esc(val(f))}</b> ${esc(f.label)}${f.population ? ` <small>${esc([f.population, f.year].filter(Boolean).join(' · '))}</small>` : ''} ${(f.sources?.length ? f.sources : [f.source]).filter(Boolean).map(ref).join(' ')}</li>`).join('')}</ul>${pic.note ? `<p>${esc(pic.note)}</p>` : ''}`;
}

// Right column of the homepage hero: picture, share row, figures with sources, link to the featured report.
export function homeInfographic(D, feat) {
  const { site } = D, pic = D.infographics.home, base = `https://${site.domain}`, q = `?v=${pic.v}`, page = `${base}/`, slug = pic.key.replace(/[^a-z0-9-]/g, '');
  const embed = `<a href="${page}"><img src="${base}/${DIR}/home.webp" alt="${esc(pic.alt)}" width="720" height="600" style="max-width:100%;height:auto"></a><br>Source: <a href="${page}">${site.domain}</a>`;
  const pin = `<a class="share-bar-btn" href="https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(page)}&amp;media=${encodeURIComponent(`${base}/${DIR}/phone.png`)}&amp;description=${encodeURIComponent(pic.title)}" rel="noopener nofollow" target="_blank">${PIN}<span>Pinterest</span></a>`;
  const nets = shareBar(site, page, pic.title).replace(' id="share"', '').replace('aria-label="Share this page"', 'aria-label="Share this infographic"').replace(/<button[^>]*data-share-native[\s\S]*?<\/button>/, '').replace(/(<a class="share-bar-btn" href="mailto:)/, `${pin}\n$1`);
  return `<div class="hero-side hero-ig" id="infographic"><figure class="ig">
<picture><source media="(max-width:760px)" type="image/webp" srcset="/${DIR}/phone.webp${q}" width="1080" height="1350"><img class="ig-img" src="/${DIR}/home.webp${q}" width="1440" height="1200" alt="${esc(pic.alt)}" fetchpriority="high" data-zoom></picture>
<figcaption><div class="ig-bar"><button class="wa-btn primary" type="button" data-ig-share="/${DIR}/phone.png${q}" data-title="${esc(pic.title)}" hidden>${SHARE}Share picture</button><a class="wa-btn" href="/${DIR}/home.png${q}" download="${slug}-infographic.png">${DOWN}Download</a><button class="wa-btn" type="button" data-copy="${esc(embed)}">${CODE}Embed</button>${nets}</div>
<details class="ig-src"><summary>Figures and sources in this picture</summary>${figureList(D, pic)}</details></figcaption></figure>
${feat ? `<a class="ig-feat" href="${esc(feat.slug)}"><span>Featured report</span><b>${esc(feat.h1)}</b><i aria-hidden="true">→</i></a>` : ''}</div>`;
}

// Structured data: image search and AI answers get author, license and caption of the picture.
export function infographicLd(D) {
  const { site } = D, pic = D.infographics?.home; if (!pic) return null;
  const base = `https://${site.domain}`;
  return { '@context': 'https://schema.org', '@type': 'ImageObject', '@id': `${base}/#infographic`, name: pic.title, description: pic.alt, contentUrl: `${base}/${DIR}/home.png`, thumbnailUrl: `${base}/${DIR}/home.webp`, url: `${base}/`, width: 2160, height: 1800, encodingFormat: 'image/png', datePublished: pic.made, inLanguage: site.lang, representativeOfPage: true, license: site.brand.license?.url, acquireLicensePage: `${base}/terms`, creditText: site.domain, copyrightNotice: site.domain, creator: { '@id': `${base}/#org` } };
}
