/* Sponsoring in the browser (sponsoring/page.js): fills the band under the header on every page and drives the booking form
   and the list on /sponsors. Entries are plain text and plain links, nothing is loaded from a sponsor. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var okUrl = function (u) { return /^https:\/\/[^\s"<>]+\.[^\s"<>]+/i.test(String(u || '')); };
  var get = function (url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); }); };
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var here = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';

  /* ── the band ── */
  var band = $('[data-sx]');
  if (band && window.fetch) {
    var view = $('[data-sx-view]', band), row = $('.sx-row', band), tag = $('[data-sx-tag]', band), items = [];
    var copy = function (h) { return h.replace(/<li/g, '<li aria-hidden="true"').replace(/<a /g, '<a tabindex="-1" '); };
    var draw = function () {
      band.classList.remove('is-run', 'is-scroll');
      band.classList.toggle('is-alone', !items.length);
      view.hidden = tag.hidden = !items.length;
      if (!items.length) return;
      var html = items.map(function (it) {
        return '<li><a href="' + esc(it.url) + '" target="_blank" rel="sponsored noopener"><b>' + esc(it.name) + '</b>' + (it.line ? '<span>' + esc(it.line) + '</span>' : '') + '</a></li>';
      }).join('');
      row.innerHTML = html;
      var w = row.scrollWidth;
      if (w <= view.clientWidth + 1) return;                     // everything fits: the band stands still
      if (reduce) { band.classList.add('is-scroll'); return; }
      row.innerHTML = html + copy(html);                         // a second copy for a loop without a seam
      row.style.setProperty('--sx-dur', Math.max(14, Math.round(w / 46)) + 's');
      band.classList.add('is-run');
    };
    var fill = function (j) {
      // an entry can stay off certain pages: no offer next to deaths or illness
      items = ((j && j.band) || []).filter(function (it) { return it && it.name && okUrl(it.url) && (it.skip || []).indexOf(here) < 0; });
      draw();
    };
    get(band.getAttribute('data-sx')).then(fill).catch(function () { fill(null); });
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 160); });
    var pause = $('.sx-pause', band);
    pause.addEventListener('click', function () {
      var on = band.classList.toggle('is-paused');
      pause.setAttribute('aria-pressed', on ? 'true' : 'false');
      pause.setAttribute('aria-label', on ? 'Run the band' : 'Pause the running band');
    });
  }

  /* ── /sponsors ── */
  var page = $('[data-sx-page]');
  if (!page) return;
  var cfg = JSON.parse(page.getAttribute('data-sx-page')), form = $('[data-sx-form]', page), f = form.elements, art = window.SponsorArt;
  var today = new Date().toISOString().slice(0, 10), next = 1, KEY = 'sx-booking';
  var show = function () {
    var name = f.brand.value.trim(), line = f.line.value.trim(), first = next <= cfg.founding;
    $('[data-sx-mini]', page).innerHTML = '<b>' + esc(name || 'Your brand') + '</b> ' + esc(line || 'What you offer, in a few words');
    ['brand', 'line'].forEach(function (k) { $('[data-sx-n="' + k + '"]', page).textContent = f[k].value.length + ' / ' + f[k].maxLength; });
    if (!art) return;
    $('[data-sx-cert]', page).innerHTML = art.certificate({ site: cfg.site, name: name || 'Your brand', from: today, no: 'No. ' + next, founding: first, publisher: cfg.publisher });
    $('[data-sx-badge]', page).innerHTML = art.badge({ site: cfg.site, from: today, founding: first });
  };
  var fault = function (key, text) {
    var box = $('[data-sx-err="' + key + '"]', page), input = f[key];
    if (box) { box.textContent = text || ''; box.hidden = !text; }
    if (input && input.type !== 'checkbox') { if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  };
  var fail = function (text) { var box = $('[data-sx-fail]', page); box.textContent = text || ''; box.hidden = !text; };
  var link = function () { var v = f.url.value.trim(); return v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? 'https://' + v : v; };
  var check = function () {
    var bad = [];
    if (!f.brand.value.trim()) bad.push(['brand', 'Please enter your brand.']);
    if (!f.line.value.trim()) bad.push(['line', 'Please write one line about you.']);
    if (!okUrl(link())) bad.push(['url', 'Please enter a full link that starts with https://']);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) bad.push(['email', 'Please enter a valid e-mail address.']);
    if (!f.ok.checked) bad.push(['ok', 'Please accept the sponsor rules.']);
    ['brand', 'line', 'url', 'email', 'ok'].forEach(function (k) { fault(k, ''); });
    bad.forEach(function (b) { fault(b[0], b[1]); });
    if (bad.length) f[bad[0][0]].focus();
    return !bad.length;
  };
  // the entries survive the way to PayPal and back, in this tab only
  var keep = function () { try { sessionStorage.setItem(KEY, JSON.stringify({ brand: f.brand.value, line: f.line.value, url: f.url.value, email: f.email.value })); } catch (e) { /* private mode */ } };
  try { var old = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (old) ['brand', 'line', 'url', 'email'].forEach(function (k) { if (!f[k].value && old[k]) f[k].value = old[k]; }); } catch (e) { /* private mode */ }
  if (/[?&]back=1/.test(location.search)) { $('[data-sx-back]', page).hidden = false; try { $('#book').scrollIntoView(); } catch (e) { /* old browser */ } }

  form.addEventListener('input', function (e) { if (e.target.name) fault(e.target.name, ''); show(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    fail('');
    if (!check()) return;
    var go = $('.sx-go', form), label = $('[data-sx-go]', form), was = label.innerHTML;
    var again = function (text) { go.disabled = false; label.innerHTML = was; fail(text); };
    f.url.value = link();
    keep();
    go.disabled = true;
    label.textContent = 'Opening PayPal…';
    fetch(cfg.api + '/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: f.brand.value, line: f.line.value, url: f.url.value, email: f.email.value, ok: f.ok.checked, fax: f.fax.value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        if (j.go && /^https?:\/\//.test(j.go)) { location.assign(j.go); setTimeout(function () { again(''); }, 8000); return; }
        again(j.field ? '' : j.error || 'That did not work. Please try again in a few minutes.');
        if (j.field && f[j.field]) { fault(j.field, j.error); f[j.field].focus(); }
      })
      .catch(function () { again('No connection to our server. Please try again in a few minutes.'); });
  });

  /* who supports the site, today and before */
  var people = function (list, past) {
    return '<ul class="sx-people' + (past ? ' sx-past' : '') + '">' + list.map(function (p) {
      var when = art ? art.span(p.from, p.to) : '';
      return '<li id="' + esc(p.id) + '"><a href="' + esc(p.url) + '" target="_blank" rel="sponsored noopener"><b>' + esc(p.name) + '</b>' + (!past && p.line ? '<span>' + esc(p.line) + '</span>' : '') +
        '<small>' + (p.founding ? '<span class="sx-f1">Founding sponsor</span>, ' : '') + esc(p.founding ? when : when.charAt(0).toUpperCase() + when.slice(1)) + '</small></a></li>';
    }).join('') + '</ul>';
  };
  var clean = function (list) { return (list || []).filter(function (p) { return p && p.name && okUrl(p.url); }); };
  get(cfg.api + '/list.json').then(function (j) {
    var now = clean(j.current), past = clean(j.past), titles, shut;
    next = j.next || next;
    titles = Math.max(0, cfg.founding - next + 1);
    titles = titles && next > 1 ? titles + ' of the ' + cfg.founding + ' <b>Founding Sponsor</b> titles ' + (titles === 1 ? 'is' : 'are') + ' still free.' : '';
    if (j.price && j.price !== cfg.price) $$('[data-sx-price]').forEach(function (n) { n.textContent = j.price; });
    if (now.length) $('[data-sx-list]', page).innerHTML = people(now) + (titles ? '<p class="sx-small">' + titles + '</p>' : '');
    else if (past.length) $('[data-sx-list]', page).innerHTML = '<p class="sx-first">A place is free right now: your name could stand here. ' + titles + '</p>';
    if (past.length) { var box = $('[data-sx-past]', page); box.innerHTML = '<h2 id="past">Past sponsors</h2><p>They helped to build this site. Thank you.</p>' + people(past, true); box.hidden = false; }
    shut = j.open === false ? ['Bookings open soon. ', 'it starts'] : j.free === 0 ? ['All places are taken at the moment. ', 'one is free'] : null;
    if (shut) {
      var note = $('[data-sx-shut]', page);
      note.innerHTML = shut[0] + '<a href="' + esc(cfg.contact) + '">Write to us</a>, and we tell you when ' + shut[1] + '.';
      note.hidden = false;
      form.classList.add('is-shut');
    } else if (j.free > 0 && j.free < 4) { var left = $('[data-sx-places]', page); left.textContent = ' Only ' + j.free + (j.free === 1 ? ' place' : ' places') + ' left.'; left.hidden = false; }
    show();
    var hit = location.hash && document.getElementById(location.hash.slice(1));
    if (hit && page.contains(hit)) { var h = location.hash; history.replaceState(null, '', location.pathname + location.search); location.hash = h; }
  }).catch(function () { /* the page as it was built */ });
  show();
})();
