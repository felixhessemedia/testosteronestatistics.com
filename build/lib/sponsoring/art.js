/* What a sponsor can be proud of: the badge for the own website and the certificate (owner, 2 Jan 2027: "eine kleine
   Auszeichnung oder Urkunde ..., die sie auf ihrer eigenen Seite dann einbinden koennen", and both stay for good).
   Two functions that return an SVG as text. They run in the CMS (badge and certificate of a real sponsor) and in the
   browser (the preview next to the booking form), so both always look the same. An SVG inside <img> cannot load a font,
   so only fonts that every system has are named, and long names are fitted to the room they have.

     badge({ site, from, to, founding, light })       site = 'goldstatistics.org', from and to = '2027-01-02'
     certificate({ site, name, from, to, no, founding, publisher })                                                      */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.SponsorArt = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SERIF = "Georgia,'Times New Roman',Times,serif", SANS = "'Segoe UI',Roboto,'Helvetica Neue',Helvetica,Arial,sans-serif";
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var part = function (iso) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso || '')); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
  var month = function (iso) { var p = part(iso); return p ? MONTHS[p.m] + ' ' + p.y : ''; };
  var day = function (iso) { var p = part(iso); return p ? MONTHS[p.m] + ' ' + p.d + ', ' + p.y : ''; };
  /** the years or months a sponsorship ran: "since January 2027", "January to May 2027", "November 2027 to March 2028" */
  function span(from, to) {
    var a = part(from), b = part(to);
    if (!a) return '';
    if (!b) return 'since ' + month(from);
    if (a.y === b.y && a.m === b.m) return month(from);
    return a.y === b.y ? MONTHS[a.m] + ' to ' + month(to) : month(from) + ' to ' + month(to);
  }

  /** roughly how wide a text gets, as a part of its font size. Only used to choose a size that fits */
  function wide(s, bold) {
    var n = 0, t = String(s);
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      n += /[iljtf.,:;'|!I ]/.test(c) ? 0.31 : /[mwMW@%]/.test(c) ? 0.9 : /[A-Z0-9&]/.test(c) ? 0.68 : t.charCodeAt(i) > 0x2e80 ? 1 : 0.55;
    }
    return n * (bold ? 1.06 : 1);
  }
  var fit = function (s, size, room, bold) { return Math.min(size, Math.floor((room / wide(s, bold)) * 10) / 10); };

  // ───────── the medal: a laurel wreath around a star, drawn once for the badge and for the seal of the certificate ─────────
  function star(cx, cy, r) {
    var p = [];
    for (var i = 0; i < 10; i++) { var a = (Math.PI / 5) * i - Math.PI / 2, q = i % 2 ? r * 0.42 : r; p.push((cx + q * Math.cos(a)).toFixed(2) + ',' + (cy + q * Math.sin(a)).toFixed(2)); }
    return p.join(' ');
  }
  function laurel(cx, cy, r, fill) {
    var s = '';
    for (var side = -1; side <= 1; side += 2) for (var i = 0; i < 6; i++) {
      var deg = 90 + side * (22 + i * 24), a = (deg * Math.PI) / 180;
      var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      s += '<ellipse cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" rx="' + (r * 0.19).toFixed(2) + '" ry="' + (r * 0.085).toFixed(2) + '" fill="' + fill + '" transform="rotate(' + (deg + side * 62).toFixed(1) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')"/>';
    }
    return s;
  }

  function badge(o) {
    var light = Boolean(o.light), W = 264, H = 80;
    var c = light
      ? { a: '#ffffff', b: '#f7f1e1', line: '#c89b3c', eye: '#8a6414', ink: '#16202f', soft: '#5d6675', ring: '#c89b3c', core: '#fffdf7' }
      : { a: '#0c1729', b: '#1a2c49', line: '#d9b25f', eye: '#ecca80', ink: '#ffffff', soft: '#b7c3d8', ring: '#d9b25f', core: '#0c1729' };
    var site = String(o.site || ''), eye = (o.founding ? 'Founding sponsor of' : 'Proud sponsor of').toUpperCase(), when = span(o.from, o.to);
    var room = W - 88 - 16, size = fit(site, 17, room, true), id = light ? 'l' : 'd';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc((o.founding ? 'Founding sponsor of ' : 'Proud sponsor of ') + site + (when ? ', ' + when : '')) + '">' +
      '<defs><linearGradient id="bg-' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c.a + '"/><stop offset="1" stop-color="' + c.b + '"/></linearGradient>' +
      '<linearGradient id="au-' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dfa0"/><stop offset=".5" stop-color="#d3a546"/><stop offset="1" stop-color="#a87820"/></linearGradient></defs>' +
      '<rect x=".75" y=".75" width="' + (W - 1.5) + '" height="' + (H - 1.5) + '" rx="13" fill="url(#bg-' + id + ')" stroke="' + c.line + '" stroke-width="1.5"/>' +
      '<circle cx="45" cy="40" r="27" fill="' + c.core + '" stroke="url(#au-' + id + ')" stroke-width="2"/>' +
      laurel(45, 40, 19.5, 'url(#au-' + id + ')') +
      '<polygon points="' + star(45, 39, 10.5) + '" fill="url(#au-' + id + ')"/>' +
      '<text x="88" y="26" font-family="' + SANS + '" font-size="9.6" font-weight="700" letter-spacing="1.25" fill="' + c.eye + '">' + esc(eye) + '</text>' +
      '<text x="88" y="46" font-family="' + SANS + '" font-size="' + size + '" font-weight="700" fill="' + c.ink + '">' + esc(site) + '</text>' +
      '<text x="88" y="63" font-family="' + SANS + '" font-size="10.5" fill="' + c.soft + '">' + esc(when || 'Independent statistics') + '</text></svg>';
  }

  function certificate(o) {
    var W = 1123, H = 794, mid = W / 2;
    var name = String(o.name || 'Your brand'), site = String(o.site || ''), when = part(o.to) ? 'Sponsor from ' + day(o.from) + ' to ' + day(o.to) : o.from ? 'Sponsor since ' + day(o.from) : '';
    var text = function (y, size, s, more) { return '<text x="' + mid + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" ' + more + '>' + esc(s) + '</text>'; };
    var corner = function (x, y, turn) {
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')" fill="none" stroke="#c39a45" stroke-width="2"><path d="M0 62V14A14 14 0 0 1 14 0H62"/><path d="M12 48C12 28 28 12 48 12"/><circle cx="20" cy="20" r="4.5" fill="#c39a45" stroke="none"/></g>';
    };
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('Certificate of sponsorship: ' + name + ', ' + site) + '">' +
      '<defs><radialGradient id="c-bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#f6ecd2"/></radialGradient>' +
      '<linearGradient id="c-au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4da96"/><stop offset=".5" stop-color="#cf9f3f"/><stop offset="1" stop-color="#9c6d1a"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#c-bg)"/>' +
      '<rect x="26" y="26" width="' + (W - 52) + '" height="' + (H - 52) + '" fill="none" stroke="url(#c-au)" stroke-width="5"/>' +
      '<rect x="38" y="38" width="' + (W - 76) + '" height="' + (H - 76) + '" fill="none" stroke="#c39a45" stroke-width="1"/>' +
      corner(56, 56, 0) + corner(W - 56, 56, 90) + corner(W - 56, H - 56, 180) + corner(56, H - 56, 270) +
      '<circle cx="' + mid + '" cy="142" r="60" fill="#101d33" stroke="url(#c-au)" stroke-width="4"/>' + laurel(mid, 142, 43, 'url(#c-au)') +
      '<polygon points="' + star(mid, 139, 23) + '" fill="url(#c-au)"/>' +
      '<g font-family="' + SERIF + '" fill="#17202e">' +
      text(258, 42, 'Certificate of Sponsorship', 'font-weight="700" letter-spacing="1.5"') +
      text(300, 18, 'This certificate is proudly presented to', 'font-style="italic" fill="#5b5443"') +
      text(376, fit(name, 62, 860, true), name, 'font-weight="700" fill="#8a5f12"') +
      '<path d="M' + (mid - 210) + ' 402H' + (mid + 210) + '" stroke="url(#c-au)" stroke-width="2"/>' +
      text(446, 21, (o.founding ? 'a founding sponsor' : 'a sponsor') + ' whose support keeps the independent work of', 'fill="#3b3a36"') +
      text(494, fit(site, 36, 820, true), site, 'font-weight="700"') +
      text(532, 21, 'free to read, free to cite and true to its sources.', 'fill="#3b3a36"') +
      text(588, 19, when, 'font-style="italic" fill="#5b5443"') + '</g>' +
      '<g font-family="' + SERIF + '" fill="#17202e" font-size="17"><text x="226" y="672" text-anchor="middle" font-weight="700">' + esc(o.publisher || 'Felix Hesse Media') + '</text><path d="M116 684H336" stroke="#b9a87c"/><text x="226" y="706" text-anchor="middle" font-size="14" fill="#6b6350">Publisher</text>' +
      '<text x="' + (W - 226) + '" y="672" text-anchor="middle" font-weight="700">' + esc(o.no || 'No. 1') + '</text><path d="M' + (W - 336) + ' 684H' + (W - 116) + '" stroke="#b9a87c"/><text x="' + (W - 226) + '" y="706" text-anchor="middle" font-size="14" fill="#6b6350">Certificate</text></g></svg>';
  }

  return { badge: badge, certificate: certificate, span: span, month: month, day: day };
});
