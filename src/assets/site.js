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
})();
