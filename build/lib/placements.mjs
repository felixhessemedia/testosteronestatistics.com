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

export const PLACEMENTS_VERSION = '2026-12-15';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    ['X', `https://x.com/intent/post?url=${u}&amp;text=${t}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&amp;title=${t}`],
    ['Bluesky', `https://bsky.app/intent/compose?text=${both}`],
    ['WhatsApp', `https://wa.me/?text=${both}`],
  ];
  return `<div class="share-bar" id="share" role="group" aria-label="Share this page"><span class="share-bar-label">Share</span>
${nets.map(([n, h]) => `<a class="share-bar-btn" href="${h}" rel="noopener nofollow" target="_blank">${n}</a>`).join('\n')}
<a class="share-bar-btn" href="mailto:?subject=${t}&amp;body=${both}">E-mail</a>
<button class="share-bar-btn" type="button" data-copy="${esc(opts.copy || 'url')}">Copy link</button>
<button class="share-bar-btn" type="button" data-share-native hidden>More</button></div>`;
}

// Directly under the header, on every page. Booked entries side by side; the house link only while none runs.
export function topBand(site) {
  const list = booked('top'), live = list.filter(started).length;
  const item = (b) => `<li class="pl-item" data-pl${dates(b)}${started(b) ? '' : ' hidden'}><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><span class="ad-label pl-tag">Sponsored</span><b>${esc(b.name)}</b>${b.line ? `<span class="pl-line">${esc(b.line)}</span>` : ''}</a></li>`;
  const house = `<li class="pl-house" data-pl-house${live ? ' hidden' : ''}><a href="/advertise"><span class="pl-tag">Advertise</span><b>Your brand here</b><span class="pl-line">Your line and link under the header of every page${price('top') ? `, from ${price('top')} a month` : ''}</span></a></li>`;
  return `<aside class="pl-top" data-cap="${cap('top')}" aria-label="Sponsored placement"><ul class="pl-list">${list.map(item).join('')}${house}</ul></aside>`;
}

// Footer partner block, on every page. The house link stays while places are free.
export function footerSponsors(site) {
  const list = booked('footer'), live = list.filter(started).length;
  const item = (b) => `<li class="pl-item" data-pl${dates(b)}${started(b) ? '' : ' hidden'}><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><span class="ad-label pl-tag">Sponsored</span><b>${esc(b.name)}</b>${b.line ? `<small>${esc(b.line)}</small>` : ''}</a></li>`;
  const house = `<li class="pl-house" data-pl-house${live >= cap('footer') ? ' hidden' : ''}><a href="/advertise"><span class="pl-tag">Advertise</span><b>Your link here</b><small>A partner link in the footer of every page${price('footer') ? `, from ${price('footer')} a month` : ''}</small></a></li>`;
  return `<div class="fv4-partners pl-foot" data-cap="${cap('footer')}"><p class="fv4-title">Partners</p><ul class="fv4-plist">${list.map(item).join('')}${house}</ul></div>`;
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
<div class="data-table-wrap"><table class="data-table"><caption>Placements on ${esc(nameOf(site))}</caption><thead><tr><th>Placement</th><th>Where it appears</th><th>Places</th><th>Price</th></tr></thead><tbody>
<tr><td>Top placement</td><td>Your brand, one line and a link directly under the header, on every page</td><td>${cap('top')}</td><td>${cell('top')}</td></tr>
<tr><td>Partner link</td><td>Your brand, a short note and a link in the partner block of the footer, on every page</td><td>${cap('footer')}</td><td>${cell('footer')}</td></tr>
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
