(function () {
  'use strict';
  var body = document.body, burger = document.getElementById('shell-burger');
  var mobile = function () { return window.matchMedia('(max-width: 900px)').matches; };
  try { if (!mobile() && localStorage.getItem('ts-side') === 'open') body.classList.remove('shell-collapsed'); } catch (e) {}
  if (burger) burger.addEventListener('click', function () {
    if (mobile()) { body.classList.toggle('shell-open'); return; }
    body.classList.toggle('shell-collapsed');
    try { localStorage.setItem('ts-side', body.classList.contains('shell-collapsed') ? 'closed' : 'open'); } catch (e) {}
  });
  // search
  var q = document.getElementById('shell-q'), res = document.getElementById('shell-results'), idx = null;
  var form = document.getElementById('shell-search');
  function load(cb) { if (idx) return cb(); fetch('/assets/search.json').then(function (r) { return r.json(); }).then(function (j) { idx = j; cb(); }).catch(function () {}); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render() {
    var v = q.value.trim().toLowerCase();
    if (!v) { res.hidden = true; return; }
    var words = v.split(/\s+/);
    var hits = idx.filter(function (x) { var s = (x.t + ' ' + x.c).toLowerCase(); return words.every(function (w) { return s.indexOf(w) >= 0; }); }).slice(0, 8);
    res.innerHTML = hits.length ? hits.map(function (x) { return '<a href="' + x.u + '"><span><b>' + esc(x.t) + '</b><br><small>' + esc(x.c) + '</small></span></a>'; }).join('') : '<h5>No statistics found</h5>';
    res.hidden = false;
  }
  if (q) {
    q.addEventListener('input', function () { load(render); });
    q.addEventListener('focus', function () { load(function () {}); });
    form.addEventListener('submit', function () { var a = res.querySelector('a'); if (a) location.href = a.getAttribute('href'); });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) res.hidden = true; });
    document.addEventListener('keydown', function (e) { if (e.key === '/' && document.activeElement !== q && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
  }
  var so = document.getElementById('shell-search-open'), sc = document.getElementById('shell-search-close');
  if (so) so.addEventListener('click', function () { body.classList.add('search-open'); q && q.focus(); });
  if (sc) sc.addEventListener('click', function () { body.classList.remove('search-open'); });
  // library filter
  var chips = document.querySelectorAll('.lib-chip'), cards = document.querySelectorAll('.lib-card'), shown = document.getElementById('lib-shown');
  function filter(k) {
    var n = 0;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-k') === k)); });
    cards.forEach(function (c) { var on = k === 'All' || c.getAttribute('data-k') === k; c.hidden = !on; if (on) n++; });
    if (shown) shown.textContent = n;
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { filter(c.getAttribute('data-k')); }); });
  // category anchors (#c-...) filter the library
  var names = {}; chips.forEach(function (c) { names['c-' + c.getAttribute('data-k').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')] = c.getAttribute('data-k'); });
  function fromHash() { var h = location.hash.slice(1); if (names[h]) { filter(names[h]); var lib = document.getElementById('library'); if (lib) lib.scrollIntoView(); } }
  window.addEventListener('hashchange', fromHash); fromHash();
  // charts: click a chart (or its zoom pill) for the lightbox, as on the reference; Escape or a click closes it
  var back = null;
  function closeBox() { var b = document.querySelector('.chart-lightbox'); if (b) b.remove(); document.removeEventListener('keydown', onKey); if (back) { back.focus(); back = null; } }
  function onKey(e) { if (e.key === 'Escape') closeBox(); }
  function openBox(img) {
    back = document.activeElement;
    var box = document.createElement('div'); box.className = 'chart-lightbox'; box.tabIndex = -1;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', img.getAttribute('alt') || 'Chart');
    var big = document.createElement('img'); big.src = img.currentSrc || img.src; big.alt = img.getAttribute('alt') || ''; box.appendChild(big);
    box.addEventListener('click', closeBox); document.body.appendChild(box); document.addEventListener('keydown', onKey); box.focus();
  }
  function chartOf(el) { var host = el.closest('.hero-chart-wrap, .chart-block'); return host && host.querySelector('img[src*="/assets/charts/"]'); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var pill = t.closest('.chart-pill.is-zoom'); if (pill) { var im = chartOf(pill); if (im) { e.preventDefault(); openBox(im); } return; }
    var img = t.closest('img');
    if (img && (img.getAttribute('src') || '').indexOf('/assets/charts/') > -1 && !img.closest('a') && !img.closest('.chart-lightbox')) { e.preventDefault(); openBox(img); return; }
    var cp = t.closest('[data-copy]'); if (!cp) return;
    var txt = cp.getAttribute('data-copy'), lbl = cp.querySelector('span') || cp, old = lbl.textContent;
    var done = function () { cp.classList.add('copied'); lbl.textContent = 'Copied'; setTimeout(function () { cp.classList.remove('copied'); lbl.textContent = old; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { window.prompt('Copy the embed code:', txt); });
    else window.prompt('Copy the embed code:', txt);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.chart-pill.is-zoom')) { var im = chartOf(e.target); if (im) { e.preventDefault(); openBox(im); } }
  });
})();

// placements:start (master _network/blocks/placements.js, 2026-12-15): booking dates, house links, share buttons
(function () {
  'use strict';
  var d = document, today = new Date().toISOString().slice(0, 10), all = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  // A booking shows from its start date to its end date, also when the pages were built before.
  all('[data-pl]').forEach(function (el) {
    var f = el.getAttribute('data-from'), u = el.getAttribute('data-until');
    el.hidden = !!((f && f > today) || (u && u < today));
  });
  // House link: in the top band only while no booking runs, in the footer while places are free.
  all('.pl-top, .pl-foot').forEach(function (box) {
    var live = all('[data-pl]', box).filter(function (x) { return !x.hidden; }).length, cap = +(box.getAttribute('data-cap') || 1);
    var h = box.querySelector('[data-pl-house]');
    if (h) h.hidden = box.classList.contains('pl-top') ? live > 0 : live >= cap;
  });
  // Share: the phone's share sheet where there is one, otherwise the share bar at the end of the page.
  var coarse = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
  if (navigator.share) all('[data-share-native]').forEach(function (x) { x.hidden = false; });
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-share],[data-share-native]');
    if (!t) return;
    if (navigator.share && (coarse || t.hasAttribute('data-share-native'))) { navigator.share({ title: d.title, url: location.href.split('#')[0] }).catch(function () {}); return; }
    var bar = d.getElementById('share');
    if (bar) { bar.scrollIntoView({ behavior: 'smooth', block: 'center' }); bar.classList.add('pl-flash'); setTimeout(function () { bar.classList.remove('pl-flash'); }, 1400); }
  });
})();
// placements:end
