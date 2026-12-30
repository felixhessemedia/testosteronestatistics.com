// Share buttons and paid placements for every statistics site (owner rule 2026-12-15, sauna chat):
//   - share buttons on every page (bar at the end of the page; the "Share" button at the top of each statistics page
//     opens the phone's share sheet or scrolls to the bar),
//   - a top placement directly under the header and a partner block in the footer, both booked by the month.
// Low maintenance by design: static links only, no ad network, no third-party script, no tracking. Bookings sit in
// src/data/placements.json, which _network/tools/placements-adopt.mjs <site> --data writes from the one network file
// _network/placements.json. Every booking has an end date and leaves by itself: an ended booking is dropped at build
// time, and in the browser (data-from / data-until) a booking appears and ends on its dates without a new build.
// An empty place shows the house link to /advertise, so the places can be booked without anyone being asked.
// Paid links carry rel="sponsored" and the label "Sponsored" (Google link rules, labelling duty for advertising).
//
// Master copy: _network/blocks/placements.mjs. A site keeps a copy in build/lib/placements.mjs; change the master and
// run the adopt tool again instead of editing the copy. CSS: placements.css, browser part: placements.js (both appended
// to the site files between markers by the adopt tool).
import { readFileSync, existsSync } from 'node:fs';

export const PLACEMENTS_VERSION = '2026-12-23';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Network icons of the share buttons, as in the share bar of onlyfansstatistics.com (checked there on 2026-12-16): 14 px, in the
// colour of the button text; X, LinkedIn, Facebook, Reddit and Bluesky are the glyphs used there, WhatsApp is drawn to match.
const ICON = {
  x: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z\"/></svg>",
  linkedin: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z\"/></svg>",
  facebook: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z\"/></svg>",
  reddit: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z\"/></svg>",
  bluesky: "<svg viewBox=\"0 0 64 64\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M13.873 3.805C21.21 9.332 29.103 20.537 32 26.55v15.882c0-.338-.13.044-.41.867-1.512 4.456-7.418 21.847-20.923 7.944-7.111-7.32-3.819-14.64 9.125-16.85-7.405 1.264-15.73-.825-18.014-9.015C1.12 23.022 0 8.51 0 6.55 0-3.268 8.579-.182 13.873 3.805zm36.254 0C42.79 9.332 34.897 20.537 32 26.55v15.882c0-.338.13.044.41.867 1.512 4.456 7.418 21.847 20.923 7.944 7.111-7.32 3.819-14.64-9.125-16.85 7.405 1.264 15.73-.825 18.014-9.015C62.88 23.022 64 8.51 64 6.55c0-9.818-8.578-6.732-13.873-2.745z\"/></svg>",
  whatsapp: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"currentColor\"><path d=\"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z\"/></svg>",
  email: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z\"/><polyline points=\"22,6 12,13 2,6\"/></svg>",
  link: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/></svg>",
  share: "<svg viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12v7h16v-7\"/><path d=\"M12 15V3\"/><path d=\"M8 7l4-4 4 4\"/></svg>",
};
const FILE = new URL('../../src/data/placements.json', import.meta.url);
const P = (() => { try { return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; } catch { return {}; } })();
const today = new Date().toISOString().slice(0, 10);
const cap = (slot) => Math.max(1, Number(P.slots?.[slot]) || (slot === 'top' ? 3 : 8));
const price = (slot) => (P.prices && P.prices[slot] != null && P.prices[slot] !== '' ? `${P.currency || '€'}${P.prices[slot]}` : '');
// Bookings that have not ended, in start order, at most as many as the slot has places.
const booked = (slot) => (P.bookings || [])
  .filter((b) => b.slot === slot && b.name && /^https?:\/\//.test(b.url || '') && (!b.until || b.until >= today))
  .sort((a, b) => String(a.from || '').localeCompare(String(b.from || '')))
  .slice(0, cap(slot));
const started = (b) => !b.from || b.from <= today;
const dates = (b) => `${b.from ? ` data-from="${esc(b.from)}"` : ''}${b.until ? ` data-until="${esc(b.until)}"` : ''}`;

// opts.copy: what "Copy link" copies; default "url" (the site script copies the address in the browser), a
// generator whose script copies the attribute as it is passes the page address (testosterone).
export function shareBar(site, pageUrl, title, opts = {}) {
  const u = encodeURIComponent(pageUrl), t = encodeURIComponent(title), both = encodeURIComponent(`${title} ${pageUrl}`);
  const nets = [
    ['x', 'X', `https://x.com/intent/post?url=${u}&amp;text=${t}`],
    ['linkedin', 'LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['reddit', 'Reddit', `https://www.reddit.com/submit?url=${u}&amp;title=${t}`],
    ['bluesky', 'Bluesky', `https://bsky.app/intent/compose?text=${both}`],
    ['whatsapp', 'WhatsApp', `https://wa.me/?text=${both}`],
  ];
  return `<div class="share-bar" id="share" role="group" aria-label="Share this page"><span class="share-bar-label">Share</span>
${nets.map(([k, n, h]) => `<a class="share-bar-btn" href="${h}" rel="noopener nofollow" target="_blank">${ICON[k]}<span>${n}</span></a>`).join('\n')}
<a class="share-bar-btn" href="mailto:?subject=${t}&amp;body=${both}">${ICON.email}<span>E-mail</span></a>
<button class="share-bar-btn" type="button" data-copy="${esc(opts.copy || 'url')}">${ICON.link}<span>Copy link</span></button>
<button class="share-bar-btn" type="button" data-share-native hidden>${ICON.share}<span>More</span></button></div>`;
}

// Directly under the header, on every page. Booked entries side by side; the house link only while none runs.
export function topBand(site) {
  const list = booked('top'), live = list.filter(started).length;
  const item = (b) => `<li class="pl-item" data-pl${dates(b)}${started(b) ? '' : ' hidden'}><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><span class="ad-label pl-tag">Sponsored</span><b>${esc(b.name)}</b>${b.line ? `<span class="pl-line">${esc(b.line)}</span>` : ''}</a></li>`;
  const house = `<li class="pl-house" data-pl-house${live ? ' hidden' : ''}><a href="/advertise"><span class="pl-tag">Advertise</span><b>Your brand here</b><span class="pl-line">Your line and link under the header of every page${price('top') ? `, from ${price('top')} a month` : ''}</span></a></li>`;
  return `<aside class="pl-top" data-cap="${cap('top')}" aria-label="Sponsored placement"><ul class="pl-list">${list.map(item).join('')}${house}</ul></aside>`;
}

// Footer block, on every page. Until partner links are sold it lists topic-related statistics sites of the network
// (owner rule 2026-12-16): "network" in placements.json, written by placements-adopt --data from
// _network/footer-network.json. Ordinary links between sites of one publisher, never rel="sponsored". A site without
// a domain is a placeholder without a link. Booked partner links follow; the house link stays while places are free.
export function footerSponsors(site) {
  const list = booked('footer'), live = list.filter(started).length;
  const net = (Array.isArray(P.network) ? P.network : []).filter((n) => n && n.name).slice(0, 6);
  // the site's logo mark, drawn by the backend's logos.js and carried in the data file
  const mark = (n) => (typeof n.mark === 'string' && /^<svg [^]*<\/svg>$/.test(n.mark) && !/<script|\son[a-z]+\s*=|javascript:/i.test(n.mark) ? n.mark : '');
  const netItem = (n) => (n.domain && !/\.invalid$/i.test(n.domain)
    ? `<li class="pl-net"><a href="https://${esc(n.domain)}/" target="_blank" rel="noopener">${mark(n)}<span><b>${esc(n.name)}</b>${n.note ? `<small>${esc(n.note)}</small>` : ''}</span></a></li>`
    : `<li class="pl-net pl-soon"><span class="pl-soon-in">${mark(n)}<span><b>${esc(n.name)}</b><small>Coming soon</small></span></span></li>`);
  const item = (b) => `<li class="pl-item" data-pl${dates(b)}${started(b) ? '' : ' hidden'}><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><span class="ad-label pl-tag">Sponsored</span><b>${esc(b.name)}</b>${b.line ? `<small>${esc(b.line)}</small>` : ''}</a></li>`;
  const house = `<li class="pl-house" data-pl-house${live >= cap('footer') ? ' hidden' : ''}><a href="/advertise"><span class="pl-tag">Advertise</span><b>Your link here</b><small>A partner link in the footer of every page${price('footer') ? `, from ${price('footer')} a month` : ''}</small></a></li>`;
  return `<div class="fv4-partners pl-foot" data-cap="${cap('footer')}"><p class="fv4-title">${net.length ? 'Partner sites' : 'Partners'}</p><ul class="fv4-plist">${net.map(netItem).join('')}${list.map(item).join('')}${house}</ul></div>`;
}

// Body of the /advertise page (helper page of the generator).
// The site is named by its brand, not its domain: most sites have no domain yet (placeholder .example in site.config).
const nameOf = (site) => site?.brand?.name || site?.name || site?.domain || 'this site';

export function advertiseHTML(site) {
  const cell = (slot) => price(slot) ? `${price(slot)} a month` : 'On request';
  const how = P.bookingUrl
    ? `<p>Book and pay online: <a href="${esc(P.bookingUrl)}" rel="noopener">${esc(P.bookingUrl.replace(/^https?:\/\//, ''))}</a>. The placement goes live on the start date you choose.</p>`
    : `<p>Send the placement, your brand name, one line of text, the link and the month you want via the <a href="/contact">contact page</a>. You get a confirmation with the price and the start date.</p>`;
  return `<p>Two places on ${esc(nameOf(site))} can be booked by the month. Both appear on every page and are clearly marked as sponsored.</p>
<div class="data-table-wrap"><table class="data-table"><caption class="tbl-cap">Placements on ${esc(nameOf(site))}</caption><thead><tr><th scope="col">Placement</th><th scope="col">Where it appears</th><th scope="col" class="num">Places</th><th scope="col">Price</th></tr></thead><tbody>
<tr><th scope="row">Top placement</th><td class="tx">Your brand, one line and a link directly under the header, on every page</td><td class="num">${cap('top')}</td><td>${cell('top')}</td></tr>
<tr><th scope="row">Partner link</th><td class="tx">Your brand, a short note and a link in the partner block of the footer, on every page</td><td class="num">${cap('footer')}</td><td>${cell('footer')}</td></tr>
</tbody></table></div>
<h2>Rules</h2><ul>
<li>Every placement carries the label “Sponsored”. Its link opens in a new tab and is marked rel="sponsored".</li>
<li>Sponsors do not influence any figure, source or text on this site.</li>
<li>We decline ads with health claims that the evidence on this site does not support, and ads aimed at minors.</li>
<li>A booking runs for the months booked and ends by itself. There is nothing to cancel.</li>
</ul>
<h2>How to book</h2>
${how}`;
}
