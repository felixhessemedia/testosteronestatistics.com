/* Sponsoring on every statistics site (owner, 2 Jan 2027: "Das muss wirklich heissen, support our independent work and
   become a sponsor. Das ist extrem wichtig"). One file for all generators: the kit requires it, the other sites keep
   a copy of this folder as build/lib/sponsoring (build-in.js puts it there). It returns HTML only, with the class prefix sx- (ad blockers hide whatever carries
   "sponsor" or "ad-" in a class or an id, so neither may appear there).

     band(opts)        directly under the header of every page: who supports the site right now, and the invitation
     page(site, opts)  the body of /sponsors: what a sponsor gets, the booking form, the sponsors of today and before
     footLink(opts)    the invitation as an entry of the partner block in the footer
     PRIVACY(site)     what the privacy page has to say about a booking

   Everything that changes comes from the CMS while the page is open (site.js): who stands in the band, the list, the price.
   What is written here is the state on the day of the build and what a visitor without scripts sees.

   site: { name, domain, adult, publisher: { company, address } }
   opts: { price, link: (slug) => address of a page of this site, feed, api }                                              */
'use strict';
const ART = require('./art.js');

const VERSION = '2027-01-02';
const PHRASE = 'Support our independent work and become a sponsor';
const PRICE = 49;
const MAX = { name: 30, line: 60 };
const FOUNDING = 5; // the first sponsors of a site carry the title for good
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (slug) => '/' + slug;
const STAR = '<svg class="sx-star" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>';
const PAUSE = '<button type="button" class="sx-pause" aria-label="Pause the running band" aria-pressed="false"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path class="sx-i-pause" d="M3 2h2v8H3zM7 2h2v8H7z"/><path class="sx-i-play" d="M3.5 2l6.5 4-6.5 4z"/></svg></button>';

/** who stands in the band comes from the feed, the invitation is an ordinary link and always there */
function band({ link = clean, feed = '/supporters.json' } = {}) {
  return `<aside class="sx" data-sx="${esc(feed)}" aria-label="Sponsors"><div class="sx-in">
<span class="sx-tag" data-sx-tag hidden>Sponsored</span><div class="sx-view" data-sx-view hidden><ul class="sx-row"></ul></div>${PAUSE}
<a class="sx-cta" href="${esc(link('sponsors'))}">${STAR}<span>${PHRASE}</span></a>
</div></aside>`;
}

const footLink = ({ link = clean } = {}) => `<li class="sx-foot"><a href="${esc(link('sponsors'))}">${STAR}<span><b>Become a sponsor</b><small>Support our independent work</small></span></a></li>`;

const ICON = {
  band: '<path d="M3 7h18v4H3z"/><path d="M6 15h12M9 19h6"/>',
  medal: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
  list: '<path d="M4 5h16v15H4z"/><path d="M8 3v4M16 3v4M8 12l2.5 2.5L16 10"/>',
  price: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2C14.5 8 13.4 7.5 12 7.5c-1.700 0-3 .8-3 2.2 0 3 6 1.5 6 4.5 0 1.5-1.4 2.3-3 2.3-1.5 0-2.7-.6-3.2-1.9M12 5.8v12.4"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

/** what we do not accept. The CMS checks a booking against a list of words, see WORDS in platform/sponsors.js */
const declined = (site) => (site.adult
  ? 'anything illegal, anything that involves minors, escort services, gambling, weapons, drugs and promises to heal or cure'
  : 'adult content, gambling, weapons, drugs, anything illegal, offers aimed at minors and promises to heal or cure');

function page(site, { price = PRICE, link = clean, api = '/sponsors', asset = (name) => '/assets/' + name } = {}) {
  const d = esc(site.domain), P = site.publisher || {};
  const today = new Date().toISOString().slice(0, 10);
  const usd = `$<span data-sx-price>${price}</span>`;
  const gives = [
    ['band', 'Your name on every page', 'Your brand, one line and your link stand in the band under the header, on all pages of the site.'],
    ['medal', 'A certificate and a badge', `A certificate with your name, and a badge for your own website: “Proud sponsor of ${d}”.`],
    ['list', 'A place that stays', 'You are listed on this page for good. Even when your sponsorship has ended, your name, your certificate and your badge stay.'],
    ['price', `${usd} a month`, 'One fixed price, paid through PayPal. No setup fee and no minimum term. Cancel whenever you want.'],
  ];
  const field = (id, label, attrs, hint, count) => `<label class="sx-f" for="sx-${id}"><span>${label}</span><input id="sx-${id}" name="${id}" ${attrs}>${hint || count ? `<small>${hint || ''}${count ? `<i data-sx-n="${id}">0 / ${count}</i>` : ''}</small>` : ''}<em class="sx-err" data-sx-err="${id}" hidden></em></label>`;
  const ask = [
    ['Do sponsors influence the numbers?', `No. Sponsors have no say in figures, sources or texts. That is what makes our work independent, and it is the reason why your support is worth something.`],
    ['How does the payment work?', `PayPal charges ${usd} once a month and sends you a receipt every time. To cancel, use the private link you get from us, or your PayPal account. Your place then stays until the end of the month you have paid for.`],
    ['What happens when I stop?', 'You move to our past sponsors. Your name, your link and your dates stay there, and you keep your certificate and your badge.'],
    ['Will the price change?', 'It can rise as the site grows. We write to you at least 30 days before, and you decide: continue at the new price or pause. A new price is never charged without your yes.'],
    ['How many people read the site?', `The site is young and growing. If the current numbers matter to you, <a href="${esc(link('contact'))}">ask us</a> before you book.`],
    ['Who can become a sponsor?', `Businesses and organizations with a legal offer that fits our readers. We decline ${declined(site)}.`],
    ['How are sponsors marked?', 'The band carries the word Sponsored, and the links are marked for search engines. In free places we also show partner links that can earn us a commission.'],
  ];
  return `<div class="sx-page" data-sx-page="${esc(JSON.stringify({ api, site: site.domain, price, max: MAX, founding: FOUNDING, publisher: P.company || '', contact: link('contact') }))}">
<div class="sx-gives">${gives.map(([k, t, s]) => `<div class="sx-give">${icon(k)}<b>${t}</b><p>${s}</p></div>`).join('')}</div>

<h2 id="book">Become a sponsor</h2>
<div class="sx-book">
<form class="sx-form" method="post" action="${esc(api)}/book" data-sx-form novalidate>
<p class="sx-note" data-sx-back hidden>Your booking is not finished and nothing was charged. Your entries are still here.</p>
<p class="sx-note" data-sx-shut hidden></p>
${field('brand', 'Your brand', `type="text" maxlength="${MAX.name}" autocomplete="organization" required`, '', MAX.name)}
${field('line', 'One line about you', `type="text" maxlength="${MAX.line}" autocomplete="off" placeholder="What you offer, in a few words" required`, '', MAX.line)}
${field('url', 'Your link', 'type="url" inputmode="url" autocomplete="url" placeholder="https://" maxlength="300" required', '')}
${field('email', 'Your e-mail', 'type="email" autocomplete="email" maxlength="120" required', 'For your certificate and your private link. We never show it.')}
<label class="sx-hp" aria-hidden="true">Leave this field empty<input name="fax" type="text" tabindex="-1" autocomplete="off"></label>
<label class="sx-ok" for="sx-ok"><input id="sx-ok" name="ok" type="checkbox" value="1" required><span>I book for a business or an organization and accept the <a href="#rules">sponsor rules</a>.</span></label><em class="sx-err" data-sx-err="ok" hidden></em>
<button class="wa-btn primary sx-go" type="submit"><span data-sx-go>Become a sponsor for ${usd} a month</span></button>
<p class="sx-small">You pay on PayPal. Your name goes live right after the payment. Cancel any time.<b data-sx-places hidden></b></p>
<p class="sx-err sx-fail" data-sx-fail role="alert" hidden></p>
</form>
<div class="sx-show" aria-label="Preview">
<p class="sx-cap">Your line on every page</p>
<div class="sx-mini"><span class="sx-tag">Sponsored</span><span class="sx-mini-t" data-sx-mini><b>Your brand</b> What you offer, in a few words</span></div>
<p class="sx-cap">Your certificate</p>
<div class="sx-cert" data-sx-cert>${ART.certificate({ site: site.domain, name: 'Your brand', from: today, no: 'No. 1', founding: true, publisher: P.company })}</div>
<p class="sx-cap">Your badge for your own website</p>
<div class="sx-badge" data-sx-badge>${ART.badge({ site: site.domain, from: today, founding: true })}</div>
</div>
</div>

<h2 id="list">Our sponsors</h2>
<div data-sx-list><p class="sx-first">The first place in this list is still free. The first ${FOUNDING} sponsors of ${d} carry the title <b>Founding Sponsor</b> for good.</p></div>
<div data-sx-past hidden></div>

<h2 id="rules">Good to know</h2>
<div class="sx-ask">${ask.map(([q, a]) => `<div><h3>${q}</h3><p>${a}</p></div>`).join('')}</div>
<p class="sx-small">Your contract partner is ${esc([P.company, P.address].filter(Boolean).join(', '))}. If an entry breaks these rules, we take it down and return the payment for the current month.</p>
</div>
<script src="${esc(asset('badge.js'))}"></script>`;
}

/** the addresses that lead from a site to the CMS, which knows a site by its domain: who stands in the band, the badge, and
    everything below /sponsors (the booking, the list, the certificate and the private page of a sponsor). Vercel looks for a file
    first, so /sponsors itself stays static */
const rewrites = (domain, origin = 'https://fhm-stats-cms.vercel.app') => [
  { source: '/supporters.json', destination: `${origin}/api/ads/${domain}` },
  { source: '/badge/:file', destination: `${origin}/api/sponsors/${domain}/badge/:file` },
  { source: '/sponsors/:path+', destination: `${origin}/api/sponsors/${domain}/:path+` },
];

/** for the service pages of a site: the title and what stands under it. Without the price: the CMS can change it at any time,
    and only what carries data-sx-price follows */
const META = (site) => ({
  h1: PHRASE,
  title: `Become a Sponsor of ${site.domain}`,
  description: `Support our independent work and become a sponsor of ${site.domain}: your name on every page, a certificate and a badge for your site.`,
  tagline: `${site.domain} is free to read and free to cite. Your support goes into the research, the updates and the servers that keep it that way.`,
});

/** one paragraph for the privacy page */
const PRIVACY = () => 'If you become a sponsor, we store your brand, your line, your link and your e-mail address to run your sponsorship (Art. 6 (1) (b) GDPR), and PayPal tells us about your payments. Your brand, your line, your link and your dates are shown on the site, your e-mail address never is. PayPal processes the payment under its own privacy policy. A booking that is not paid is deleted after 14 days. When a sponsorship has ended, its brand, line, link and dates stay in the list of past sponsors; write to us if you want yours removed.';

module.exports = { VERSION, PHRASE, PRICE, MAX, FOUNDING, band, page, footLink, rewrites, META, PRIVACY, declined, STAR };
