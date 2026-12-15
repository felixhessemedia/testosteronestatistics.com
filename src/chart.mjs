// Chart types the network master does not have, drawn in its flat reference style (master Pass 3, 2026-12-15):
//   range       low-to-high bars per group, optional marker (median, average); orient 'h' for long labels
//   groupedBar  several series side by side; a series with muted: true (comparison group) is grey
//   line        one or more series; x proportional to the year when every label is a four-digit year
//   timeline    rows of effects on a log time axis: first change and maximum effect, worded as in the table
// Column, horizontal bar and donut come from the master (src/net-chart.mjs = _network/blocks/chart.mjs).
// Same frame as the master: 1200x600 panel, title and subtitle top left, 1-2-5 axis from zero, source bottom
// left, domain bottom right, value labels with a halo in the panel colour.
import { esc } from './util.mjs';

const SANS = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const MONO = '"JetBrains Mono",ui-monospace,SFMono-Regular,Consolas,monospace';
const PX = { title: 24, subtitle: 15, axis: 14, value: 15, legend: 16, footer: 13, note: 12, small: 13 };
const STYLE = `<style>
.bg{fill:#0f1c30}.grid{stroke:rgba(255,255,255,.06);stroke-width:1}.axis{stroke:rgba(255,255,255,.14);stroke-width:1}.conn{stroke:rgba(232,238,249,.3);stroke-width:2}.dash{stroke:rgba(232,238,249,.4);stroke-width:2;stroke-dasharray:5 6}
.ink{fill:#e8eef9;font-family:${SANS}}.ink2{fill:#b8c5db;font-family:${SANS}}.ink3{fill:#7c8aa3;font-family:${SANS}}
.num{font-family:${MONO};font-feature-settings:"tnum"}
.title{font-size:${PX.title}px;font-weight:700}.subtitle{font-size:${PX.subtitle}px}.axislabel{font-size:${PX.axis}px}.valuelabel{font-size:${PX.value}px;font-weight:700;paint-order:stroke;stroke:#0f1c30;stroke-width:4px;stroke-linejoin:round}.inbar{stroke:none}
.small{font-size:${PX.small}px;paint-order:stroke;stroke:#0f1c30;stroke-width:4px;stroke-linejoin:round}
.legend{font-size:${PX.legend}px}.footer{font-size:${PX.footer}px}.note{font-size:${PX.note}px}
</style>`;
const GREY = '#7c8aa3', BLUE = '#5fb8ff', VIOLET = '#b48cff', WHITE = '#e8eef9';
const W = 1200, H = 600, L = 80, R = 1160;

// text fitting, as in the master
const tw = (s, px, mono) => String(s ?? '').length * px * (mono ? 0.62 : 0.55);
const cut = (s, px, max, mono) => { s = String(s ?? ''); if (tw(s, px, mono) <= max) return s; const n = Math.max(1, Math.floor(max / (px * (mono ? 0.62 : 0.55))) - 1); return s.slice(0, n).replace(/[\s,;:·-]+$/, '') + '…'; };
function wrap(s, px, max, lines = 2) {
  const words = String(s ?? '').split(/\s+/).filter(Boolean), out = [];
  let cur = '';
  for (const w of words) { const next = cur ? cur + ' ' + w : w; if (tw(next, px) <= max || !cur) cur = next; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  if (out.length <= lines) return out;
  return [...out.slice(0, lines - 1), cut(out.slice(lines - 1).join(' '), px, max)];
}
// axis with a 1/2/5 step from zero, as in the master
const niceStep = (r) => { const p = Math.pow(10, Math.floor(Math.log10(r || 1))); const n = r / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const axis = (m) => { const step = niceStep((m || 1) / 5); const n = Math.ceil((m || 1) / step); return [step * n, n]; };

let DEC = null; // chart.decimals: fixed decimals as printed in the source (13.0, not 13)
const fmtN = (v) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : DEC != null ? (+v).toFixed(DEC) : String(+(+v).toFixed(2)));
const fmt = (v, unit, approx) => (approx ? '~' : '') + (unit === '%' ? `${fmtN(v)}%` : unit === 'dollars' ? `$${fmtN(v)}` : fmtN(v));
const rangeText = (p, unit) => (p.low === p.high ? fmt(p.low, unit, p.approx) : `${fmt(p.low, unit, p.approx)}–${unit === 'dollars' ? fmtN(p.high) : fmt(p.high, unit)}`);
const isYear = (s) => /^(1[89]|20)\d\d$/.test(String(s));
const bar = (x, y, w, h) => { const r = Math.min(6, w / 2, h); return `M${x.toFixed(1)} ${(y + h).toFixed(1)}V${(y + r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + w - r).toFixed(1)}Q${(x + w).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${(y + r).toFixed(1)}V${(y + h).toFixed(1)}Z`; };
const seriesColors = (c, acc) => { const pal = [acc, BLUE, VIOLET]; let k = 0; return c.series.map((s) => (s.muted ? GREY : pal[k++ % pal.length])); };

function metadata(c, site) {
  const page = `https://${site.domain}${c.page || '/'}`, lic = site.brand.license || {}, year = new Date().getFullYear();
  return `<metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"><rdf:Description rdf:about="${esc(page)}" xmpRights:Marked="True" xmpRights:WebStatement="${esc(lic.url || '')}" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/dataDrivenMedia"><dc:title>${esc(c.title)}</dc:title><dc:description>${esc([c.title, c.meta].filter(Boolean).join(': '))}</dc:description><dc:creator>${esc(site.domain)}</dc:creator><dc:rights>© ${year} ${esc(site.domain)} · ${esc(lic.name || '')}</dc:rights><dc:source>${esc(page)}</dc:source><xmpRights:UsageTerms>Free to reuse under ${esc(lic.name || 'the site licence')}: credit ${esc(site.domain)} and link to the source page.</xmpRights:UsageTerms><cc:license rdf:resource="${esc(lic.url || '')}"/><cc:attributionName>${esc(site.domain)}</cc:attributionName><cc:attributionURL>${esc(page)}</cc:attributionURL></rdf:Description></rdf:RDF></metadata>`;
}

function legend(items) {
  const widths = items.map((it) => tw(it.name, PX.legend) + 26);
  const width = widths.reduce((a, b) => a + b, 0) + 22 * Math.max(0, items.length - 1);
  const svg = (xr, y) => {
    let x = xr - width, s = '';
    items.forEach((it, i) => {
      s += it.line ? `<rect x="${x.toFixed(1)}" y="${y - 7}" width="18" height="4" rx="2" fill="${it.color}"/>` : `<rect x="${x.toFixed(1)}" y="${y - 13}" width="16" height="16" rx="4" fill="${it.color}"/>`;
      s += `<text x="${(x + 26).toFixed(1)}" y="${y + 1}" class="ink2 legend">${esc(it.name)}</text>`;
      x += widths[i] + 22;
    });
    return s;
  };
  return { width, svg };
}

// vertical value axis shared by range, groupedBar and line; word units once above the axis, like the master
function vAxis(c, values, top) {
  const x0 = 124, x1 = 1124, bottom = 474;
  const [hi, ticks] = axis(Math.max(0, ...values));
  const yOf = (v) => bottom - ((v ?? 0) / hi) * (bottom - top);
  let g = '';
  for (let i = 0; i <= ticks; i++) {
    const tv = (hi * i) / ticks, y = yOf(tv);
    g += `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" class="${i ? 'grid' : 'axis'}"/><text x="${x0 - 12}" y="${(y + 5).toFixed(1)}" text-anchor="end" class="num ink3 axislabel">${esc(fmt(tv, c.unit))}</text>`;
  }
  if (c.unit && c.unit !== '%' && c.unit !== 'dollars') g += `<text x="${x0 - 12}" y="${top - 22}" text-anchor="end" class="ink3 axislabel">${esc(c.unit)}</text>`;
  return { x0, x1, bottom, top, yOf, g };
}
const catLabels = (labels, xs, width, y) => labels.map((lab, i) => {
  const ls = wrap(lab, PX.axis, width, 2);
  return `<text x="${xs[i].toFixed(1)}" y="${y}" text-anchor="middle" class="ink2 axislabel">${esc(ls[0])}${ls[1] ? `<tspan x="${xs[i].toFixed(1)}" dy="17">${esc(ls[1])}</tspan>` : ''}</text>`;
}).join('');

function rangeV(c, F, cols) {
  const labels = c.series[0].points.map((p) => p.label), n = labels.length, k = c.series.length;
  const slot = (F.x1 - F.x0) / n, gap = k > 1 ? 10 : 0, bw = Math.min(116, (slot * 0.7 - gap * (k - 1)) / k), inner = bw * k + gap * (k - 1);
  let g = '';
  c.series.forEach((s, si) => s.points.forEach((p, i) => {
    const x = F.x0 + slot * i + (slot - inner) / 2 + (bw + gap) * si;
    const yH = F.yOf(p.high), yL = F.yOf(p.low), thin = yL - yH < 6, h = thin ? 6 : yL - yH, y = thin ? (yL + yH) / 2 - 3 : yH;
    g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(6, h / 2).toFixed(1)}" fill="${cols[si]}"/>`;
    const t = rangeText(p, c.unit);
    g += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" class="num ink valuelabel"${tw(t, PX.value, true) > bw + gap + 8 ? ' style="font-size:13px"' : ''}>${esc(t)}</text>`;
    if (p.marker != null) {
      const my = F.yOf(p.marker);
      g += `<rect x="${(x - 6).toFixed(1)}" y="${(my - 2).toFixed(1)}" width="${(bw + 12).toFixed(1)}" height="4" rx="2" fill="${WHITE}"/><text x="${(x + bw + 14).toFixed(1)}" y="${(my + 5).toFixed(1)}" class="num ink valuelabel">${esc(fmt(p.marker, c.unit, p.markerApprox))}</text>`;
    }
  }));
  return g + catLabels(labels, labels.map((_, i) => F.x0 + slot * i + slot / 2), slot - 12, F.bottom + 26);
}

// horizontal ranges for long labels (prices by form): label left, bar from low to high, value after the bar
function rangeH(c, top, cols) {
  const pts = c.series[0].points, n = pts.length, bottom = 496, xl = 330, xr = 1040;
  const [hi, ticks] = axis(Math.max(...pts.flatMap((p) => [p.high, p.marker ?? 0])));
  const xOf = (v) => xl + ((v ?? 0) / hi) * (xr - xl);
  const slot = (bottom - top) / n, bh = Math.min(38, slot * 0.6);
  let g = '';
  for (let i = 0; i <= ticks; i++) {
    const tv = (hi * i) / ticks, x = xOf(tv);
    g += `<line x1="${x.toFixed(1)}" y1="${top - 8}" x2="${x.toFixed(1)}" y2="${bottom}" class="${i ? 'grid' : 'axis'}"/><text x="${x.toFixed(1)}" y="${bottom + 24}" text-anchor="middle" class="num ink3 axislabel">${esc(fmt(tv, c.unit))}</text>`;
  }
  pts.forEach((p, i) => {
    const y = top + slot * i + (slot - bh) / 2, mid = y + bh / 2;
    const a = xOf(p.low), b = xOf(p.high), thin = b - a < 8, w = thin ? 8 : b - a, bx = thin ? (a + b) / 2 - 4 : a;
    g += `<rect x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="${Math.min(6, w / 2).toFixed(1)}" fill="${cols[0]}"/>`;
    const ls = wrap(p.label, PX.axis, xl - 42, bh >= 30 ? 2 : 1);
    g += ls.length === 1
      ? `<text x="${xl - 16}" y="${(mid + 5).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(ls[0])}</text>`
      : `<text x="${xl - 16}" y="${(mid - 4).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(ls[0])}<tspan x="${xl - 16}" dy="17">${esc(ls[1])}</tspan></text>`;
    let end = bx + w, t = rangeText(p, c.unit);
    if (p.marker != null) {
      const mx = xOf(p.marker);
      g += `<rect x="${(mx - 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="4" height="${(bh + 12).toFixed(1)}" rx="2" fill="${WHITE}"/>`;
      end = Math.max(end, mx + 2);
      t += `  ·  ${p.markerLabel ? p.markerLabel + ' ' : ''}${fmt(p.marker, c.unit, p.markerApprox)}`;
    }
    const vw = tw(t, PX.value, true);
    g += end + 12 + vw > R - 8
      ? `<text x="${(bx + w - 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" text-anchor="end" class="num valuelabel inbar" style="fill:#0a1424">${esc(t)}</text>`
      : `<text x="${(end + 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" class="num ink valuelabel">${esc(t)}</text>`;
  });
  return g;
}

function grouped(c, F, cols) {
  const labels = c.series[0].points.map((p) => p.label), n = labels.length, k = c.series.length;
  const slot = (F.x1 - F.x0) / n, gap = 8, bw = Math.min(96, (slot * 0.76 - gap * (k - 1)) / k), inner = bw * k + gap * (k - 1);
  let g = '';
  c.series.forEach((s, si) => s.points.forEach((p, i) => {
    const x = F.x0 + slot * i + (slot - inner) / 2 + (bw + gap) * si, y = F.yOf(p.value), h = F.bottom - y;
    g += `<path d="${bar(x, y, bw, h)}" fill="${cols[si]}"/>`;
    const t = fmt(p.value, c.unit, p.approx);
    g += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" class="num ink valuelabel"${tw(t, PX.value, true) > bw + gap ? ' style="font-size:13px"' : ''}>${esc(t)}</text>`;
  }));
  return g + catLabels(labels, labels.map((_, i) => F.x0 + slot * i + slot / 2), slot - 12, F.bottom + 26);
}

function lines(c, F, cols) {
  const labels = c.series[0].points.map((p) => p.label), n = labels.length;
  const years = labels.every(isYear) ? labels.map(Number) : null, span = years ? Math.max(1, years[n - 1] - years[0]) : 1;
  const xOf = (i) => (years ? F.x0 + 40 + ((years[i] - years[0]) / span) * (F.x1 - F.x0 - 80) : F.x0 + ((F.x1 - F.x0) / n) * (i + 0.5));
  let g = `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cols[0]}" stop-opacity=".28"/><stop offset="1" stop-color="${cols[0]}" stop-opacity=".02"/></linearGradient></defs>`;
  c.series.forEach((s, si) => {
    const pts = s.points.map((p, i) => [xOf(i), F.yOf(p.value)]);
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    if (si === 0) g += `<path d="${d}L${pts[n - 1][0].toFixed(1)} ${F.bottom}L${pts[0][0].toFixed(1)} ${F.bottom}Z" fill="url(#area)"/>`;
    g += `<path d="${d}" fill="none" stroke="${cols[si]}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  });
  // dots and values after all lines; the lower series at a year gets its value below the dot
  c.series.forEach((s, si) => s.points.forEach((p, i) => {
    const x = xOf(i), y = F.yOf(p.value), t = fmt(p.value, c.unit, p.approx);
    g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${cols[si]}" stroke="#0f1c30" stroke-width="2"/>`;
    const below = c.series.some((o, oi) => oi !== si && o.points[i].value > p.value);
    g += !below ? `<text x="${x.toFixed(1)}" y="${(y - 14).toFixed(1)}" text-anchor="middle" class="num ink valuelabel">${esc(t)}</text>`
      : y + 28 < F.bottom - 4 ? `<text x="${x.toFixed(1)}" y="${(y + 28).toFixed(1)}" text-anchor="middle" class="num ink valuelabel">${esc(t)}</text>`
      : `<text x="${(x + 12).toFixed(1)}" y="${(y + 5).toFixed(1)}" class="num ink valuelabel">${esc(t)}</text>`;
  }));
  return g + labels.map((lab, i) => `<text x="${xOf(i).toFixed(1)}" y="${F.bottom + 26}" text-anchor="middle" class="ink2 axislabel">${esc(lab)}</text>`).join('');
}

// "3 weeks", "3 to 6 weeks", "6 to 12 months", "Up to 6 months", "Continues for at least 3 years", "Later"
const WEEKS = { week: 1, month: 4.345, year: 52.18 };
function when(text) {
  if (!text) return null;
  const s = text.toLowerCase().trim();
  if (s === 'later') return { later: true };
  const u = /year/.test(s) ? WEEKS.year : /month/.test(s) ? WEEKS.month : WEEKS.week;
  const n = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (!n.length) return null;
  if (/up to/.test(s)) return { from: null, to: n[0] * u };
  if (/at least/.test(s)) return { from: n[0] * u, to: null };
  return { from: n[0] * u, to: (n[1] ?? n[0]) * u };
}
function timeline(c, top, cols) {
  const pts = c.series[0].points, n = pts.length, bottom = 486, xl = 360, xa = 384, xb = 1124, wMin = 1, wMax = 260;
  const xOf = (w) => xa + (Math.log(Math.min(Math.max(w, wMin), wMax) / wMin) / Math.log(wMax / wMin)) * (xb - xa);
  let g = '';
  for (const [w, t] of [[1, '1 week'], [4.345, '1 month'], [13.04, '3 months'], [26.07, '6 months'], [52.18, '1 year'], [156.5, '3 years']]) {
    const x = xOf(w);
    g += `<line x1="${x.toFixed(1)}" y1="${top - 6}" x2="${x.toFixed(1)}" y2="${bottom}" class="grid"/><text x="${x.toFixed(1)}" y="${bottom + 24}" text-anchor="middle" class="ink3 axislabel">${t}</text>`;
  }
  g += `<line x1="${xa}" y1="${bottom}" x2="${xb}" y2="${bottom}" class="axis"/>`;
  const slot = (bottom - top) / n, bh = 12;
  const label = (t, cx, y) => { const w = tw(t, PX.small); const x = Math.min(Math.max(cx, L + w / 2), R - w / 2); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" class="ink2 small">${esc(t)}</text>`; };
  // a span (or a dot when from = to); open ends run to the axis edge, faded
  const span = (r, col, mid) => {
    const a = r.from == null ? xa : xOf(r.from), b = r.to == null ? xb : xOf(r.to), open = r.from == null || r.to == null;
    if (b - a < 4) return { a, b: a, svg: `<circle cx="${a.toFixed(1)}" cy="${mid.toFixed(1)}" r="7" fill="${col}"/>` };
    return { a, b, svg: `<rect x="${a.toFixed(1)}" y="${(mid - bh / 2).toFixed(1)}" width="${(b - a).toFixed(1)}" height="${bh}" rx="6" fill="${col}"${open ? ' fill-opacity=".5"' : ''}/>` + (r.to == null ? `<path d="M${(b - 2).toFixed(1)} ${(mid - 9).toFixed(1)}L${(b + 8).toFixed(1)} ${mid.toFixed(1)}L${(b - 2).toFixed(1)} ${(mid + 9).toFixed(1)}Z" fill="${col}" fill-opacity=".5"/>` : '') };
  };
  pts.forEach((p, i) => {
    const mid = top + slot * i + slot / 2;
    const ls = wrap(p.label, PX.axis, xl - L - 8, 2);
    g += ls.length === 1
      ? `<text x="${xl}" y="${(mid + 5).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(ls[0])}</text>`
      : `<text x="${xl}" y="${(mid - 3).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(ls[0])}<tspan x="${xl}" dy="16">${esc(ls[1])}</tspan></text>`;
    const st = when(p.start?.text), en = when(p.end?.text);
    const s = st && !st.later ? span(st, cols[0], mid) : null;
    const e = en && !en.later ? span(en, cols[1], mid) : null;
    if (s && e) g += `<line x1="${s.b.toFixed(1)}" y1="${mid.toFixed(1)}" x2="${e.a.toFixed(1)}" y2="${mid.toFixed(1)}" class="conn"/>`;
    if (s && en?.later) g += `<line x1="${s.b.toFixed(1)}" y1="${mid.toFixed(1)}" x2="${(xb - 6).toFixed(1)}" y2="${mid.toFixed(1)}" class="dash"/>`;
    if (s) g += s.svg + label(p.start.text, (s.a + s.b) / 2, mid - 12);
    if (e) g += e.svg + label(p.end.text, (e.a + e.b) / 2, mid - 12);
    if (en?.later) g += label(p.end.text, xb - 30, mid - 12);
  });
  return g;
}

export function renderChart(c, site) {
  DEC = c.decimals ?? null;
  const acc = site.brand.accent || '#ff8a3d';
  const cols = c.type === 'timeline' ? [acc, BLUE] : seriesColors(c, acc);
  const multi = c.series.length > 1;
  const items = [];
  if (c.type === 'timeline') items.push({ color: acc, name: 'First change' }, { color: BLUE, name: 'Maximum effect' });
  else {
    if (multi || c.markerName) c.series.forEach((s, i) => items.push({ color: cols[i], name: s.name }));
    if (c.markerName) items.push({ color: WHITE, name: c.markerName, line: true });
  }
  const lg = legend(items);
  const row = !items.length ? 0 : L + tw(c.meta || '', PX.subtitle) + 40 + lg.width <= R ? 1 : 2;
  const top = row === 2 ? 168 : 140;
  let body;
  if (c.type === 'timeline') body = timeline(c, top, cols);
  else if (c.type === 'range' && c.orient === 'h') body = rangeH(c, top, cols);
  else {
    const vals = c.series.flatMap((s) => s.points.flatMap((p) => [p.value, p.high, p.marker])).filter((v) => typeof v === 'number');
    const F = vAxis(c, vals, top);
    body = F.g + (c.type === 'range' ? rangeV(c, F, cols) : c.type === 'groupedBar' ? grouped(c, F, cols) : lines(c, F, cols));
  }
  const noteLines = c.note ? wrap(c.note, PX.note, R - L, 2) : [];
  const note = noteLines.map((t, i) => `<text x="${L}" y="${552 - (noteLines.length - 1 - i) * 15}" class="ink3 note">${esc(t)}</text>`).join('');
  const src = cut(c.sourceLine, PX.footer, R - L - tw(site.domain, PX.footer) - 32);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(c.title)}">${metadata(c, site)}<title>${esc(c.title)}</title><desc>${esc(c.meta || '')}</desc>${STYLE}
<rect width="100%" height="100%" class="bg" rx="14"/>
<text x="${L}" y="62" class="ink title">${esc(cut(c.title, PX.title, R - L))}</text>
<text x="${L}" y="90" class="ink3 subtitle">${esc(cut(c.meta || '', PX.subtitle, row === 1 ? R - L - lg.width - 40 : R - L))}</text>
${row ? lg.svg(R, row === 1 ? 90 : 122) : ''}
${body}
${note}
<text x="${L}" y="580" class="ink3 footer">${esc(src)}</text>
<text x="${R}" y="580" text-anchor="end" class="ink3 footer">${esc(site.domain)}</text>
</svg>`;
}
