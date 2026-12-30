(function () {
  'use strict';
  var body = document.body, burger = document.getElementById('shell-burger');
  var mobile = function () { return window.matchMedia('(max-width: 900px)').matches; };
  try { if (!mobile() && localStorage.getItem('ts-side') === 'open') body.classList.remove('shell-collapsed'); } catch (e) {}
  function menuState() { if (burger) burger.setAttribute('aria-expanded', String(mobile() ? body.classList.contains('shell-open') : !body.classList.contains('shell-collapsed'))); }
  if (burger) burger.addEventListener('click', function () {
    if (mobile()) { body.classList.toggle('shell-open'); menuState(); return; }
    body.classList.toggle('shell-collapsed');
    try { localStorage.setItem('ts-side', body.classList.contains('shell-collapsed') ? 'closed' : 'open'); } catch (e) {}
    menuState();
  });
  menuState();
  window.addEventListener('resize', menuState);
  // phone menu and search: Escape or a tap outside closes them
  function closeMenu() { if (body.classList.contains('shell-open')) { body.classList.remove('shell-open'); menuState(); return true; } return false; }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (closeMenu()) { if (burger) burger.focus(); } body.classList.remove('search-open'); });
  document.addEventListener('click', function (e) { var t = e.target; if (!t.closest || t.closest('#shell-burger')) return; if (t.closest('#shell-side')) { if (t.closest('a')) closeMenu(); return; } closeMenu(); });
  // search
  var q = document.getElementById('shell-q'), res = document.getElementById('shell-results'), idx = null;
  var form = document.getElementById('shell-search');
  function load(cb) { if (idx) return cb(); fetch('/assets/search.json').then(function (r) { return r.json(); }).then(function (j) { idx = j; cb(); }).catch(function () {}); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render() {
    var v = q.value.trim().toLowerCase();
    if (!v) { res.hidden = true; return; }
    var words = v.split(/\s+/);
    // every word must be found; a word in the title counts more than one in the category or the page's key terms
    var hits = idx.map(function (x, i) {
      var t = x.t.toLowerCase(), c = x.c.toLowerCase(), k = x.k || '', score = 0;
      for (var j = 0; j < words.length; j++) { var w = words[j]; if (t.indexOf(w) >= 0) score += 4; else if (c.indexOf(w) >= 0) score += 2; else if (k.indexOf(w) >= 0) score += 1; else return null; }
      return { x: x, s: score, i: i };
    }).filter(Boolean).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).slice(0, 8).map(function (h) { return h.x; });
    res.innerHTML = hits.length ? hits.map(function (x) { return '<a href="' + x.u + '"><span><b>' + esc(x.t) + '</b><br><small>' + esc(x.c) + '</small></span></a>'; }).join('') : '<h5>No statistics found</h5>';
    res.hidden = false;
  }
  if (q) {
    q.addEventListener('input', function () { load(render); });
    q.addEventListener('focus', function () { load(function () {}); });
    form.addEventListener('submit', function () { load(function () { render(); var a = res.querySelector('a'); if (a) location.href = a.getAttribute('href'); }); });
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
  // cite this page: APA 7, MLA 9, Chicago 17 (web page); a click shows the text and copies it
  var cb = document.querySelector('.cite-block');
  if (cb) {
    var cd = cb.dataset, co = cb.querySelector('.cite-out'), up = cd.updated.split('-').map(Number), now = new Date();
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var MLA = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
    var end = /[.?!]$/.test(cd.title) ? '' : '.', us = MON[up[1] - 1] + ' ' + up[2] + ', ' + up[0];
    var cites = {
      APA: 'Testosterone Statistics. (' + up[0] + ', ' + MON[up[1] - 1] + ' ' + up[2] + '). ' + cd.title + end + ' ' + cd.url,
      MLA: '\u201C' + cd.title + end + '\u201D Testosterone Statistics, Felix Hesse Media, ' + up[2] + ' ' + MLA[up[1] - 1] + ' ' + up[0] + ', ' + cd.url.replace(/^https?:\/\//, '') + '. Accessed ' + now.getDate() + ' ' + MLA[now.getMonth()] + ' ' + now.getFullYear() + '.',
      Chicago: 'Testosterone Statistics. \u201C' + cd.title + end + '\u201D Last modified ' + us + '. ' + cd.url + '.',
      Link: cd.url
    };
    cb.querySelectorAll('.cite-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        co.textContent = cites[btn.getAttribute('data-style')]; co.classList.add('visible');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(co.textContent).then(function () { btn.classList.add('copied'); setTimeout(function () { btn.classList.remove('copied'); }, 1600); }, function () {});
      });
    });
  }
  // charts: click a chart (or its zoom pill) for the enlarged view, as in the network script; phones get the phone drawing and can
  // scroll it; the close button, Escape or a click closes it
  var back = null;
  function closeBox() { var b = document.querySelector('.chart-lightbox'); if (b) b.remove(); document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = ''; if (back) { back.focus({ preventScroll: true }); back = null; } }
  function onKey(e) { if (e.key === 'Escape') closeBox(); else if (e.key === 'Tab') { e.preventDefault(); document.querySelector('.lightbox-x').focus(); } }
  function openBox(img) {
    back = document.activeElement;
    var box = document.createElement('div'); box.className = 'chart-lightbox lightbox';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', img.getAttribute('alt') || 'Chart');
    box.innerHTML = '<button type="button" class="lightbox-x" aria-label="Close enlarged chart">\u00d7</button><img alt="">';
    var big = box.querySelector('img'); big.src = img.currentSrc || img.src; big.alt = img.getAttribute('alt') || '';
    box.addEventListener('click', closeBox); body.appendChild(box); document.addEventListener('keydown', onKey); document.documentElement.style.overflow = 'hidden'; box.querySelector('button').focus();
  }
  // the topic picture of the home page opens the same way, with a click, Enter or Space
  document.querySelectorAll('img[data-zoom]').forEach(function (i) { i.tabIndex = 0; i.setAttribute('role', 'button'); i.setAttribute('aria-label', 'Enlarge picture: ' + i.alt); });
  function chartOf(el) { var host = el.closest('.hero-chart-wrap, .chart-block'); return host && host.querySelector('img[src*="/assets/charts/"]'); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var pill = t.closest('.chart-pill.is-zoom'); if (pill) { var im = chartOf(pill); if (im) { e.preventDefault(); openBox(im); } return; }
    var img = t.closest('img');
    if (img && (img.hasAttribute('data-zoom') || (img.getAttribute('src') || '').indexOf('/assets/charts/') > -1) && !img.closest('a') && !img.closest('.chart-lightbox')) { e.preventDefault(); openBox(img); return; }
    var cp = t.closest('[data-copy]'); if (!cp) return;
    // the word changes, an icon in the button stays
    var txt = cp.getAttribute('data-copy'), lbl = cp.querySelector('span') || [].filter.call(cp.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0] || cp, old = lbl.textContent;
    var done = function () { cp.classList.add('copied'); lbl.textContent = 'Copied'; setTimeout(function () { cp.classList.remove('copied'); lbl.textContent = old; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { window.prompt('Copy the embed code:', txt); });
    else window.prompt('Copy the embed code:', txt);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' || !e.target.closest) return;
    var im = e.target.closest('.chart-pill.is-zoom') ? chartOf(e.target) : e.target.closest('img[data-zoom]');
    if (im) { e.preventDefault(); openBox(im); }
  });
  // wide tables: a fade at the edge while more columns follow (class has-more), reachable with the keyboard (as in the network script)
  document.querySelectorAll('.data-table-wrap').forEach(function (w) {
    var cap = w.querySelector('caption');
    function check() {
      var more = w.scrollWidth - w.clientWidth;
      w.classList.toggle('has-more', more - Math.abs(w.scrollLeft) > 6);
      if (more > 6 && !w.hasAttribute('tabindex')) { w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', (cap ? cap.textContent.trim() : 'Table') + ' (scrolls sideways)'); }
      else if (more <= 6 && w.hasAttribute('tabindex')) ['tabindex', 'role', 'aria-label'].forEach(function (a) { w.removeAttribute(a); });
    }
    check(); w.addEventListener('scroll', check, { passive: true }); window.addEventListener('resize', check); window.addEventListener('load', check);
    var box = w.closest('details'); if (box) box.addEventListener('toggle', check);
  });
  // print: closed answers are opened for the printout and closed again afterwards
  window.addEventListener('beforeprint', function () { document.querySelectorAll('.faq-list details:not([open])').forEach(function (x) { x.open = true; x.setAttribute('data-print', ''); }); });
  window.addEventListener('afterprint', function () { document.querySelectorAll('details[data-print]').forEach(function (x) { x.open = false; x.removeAttribute('data-print'); }); });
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

// infographic:start (master _network/blocks/infographic.js, 2026-12-23): share the topic picture itself where the device can
(function () {
  'use strict';
  var d = document, btn = d.querySelector('[data-ig-share]');
  if (!btn || !navigator.share) return;
  btn.hidden = false;
  btn.addEventListener('click', function () {
    var title = btn.getAttribute('data-title'), url = location.origin + '/', plain = { title: title, text: title, url: url };
    var link = function () { return navigator.share(plain); };
    if (!window.File || !navigator.canShare) { link().catch(function () {}); return; }
    fetch(btn.getAttribute('data-ig-share')).then(function (r) { return r.blob(); }).then(function (x) {
      var o = { files: [new File([x], 'infographic.png', { type: 'image/png' })], title: title, text: title + ' ' + url };
      return navigator.canShare(o) ? navigator.share(o) : link();
    }).catch(function (e) { if (!e || e.name !== 'AbortError') link().catch(function () {}); });
  });
})();
// infographic:end
