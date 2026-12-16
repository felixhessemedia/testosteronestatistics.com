// Chart SVGs in the reference style of onlyfansstatistics.com: 1200×600, flat dark panel, solid fills.
// Master copy: _network/blocks/chart.mjs. Same file in every site (build/lib/chart.mjs); roll out with
// `node _network/tools/apply-data-polish.mjs all`.
//
// History
// 2026-12-14 testosterone: network version (gradient bars, glow on the largest value, rails, title marker).
// 2026-12-14 berberine: types 'line' (area trend) and 'donut' (shares).
// 2026-12-15 probiotics, pass 3 (owner order: aesthetics of the reference): back to the reference look after a
//   side-by-side check of the reference SVGs. Flat solid fills (rx 6) instead of gradients, no glow, no rails,
//   no halo, no title marker, footer like the reference (source left, domain right). New, all optional and
//   backward compatible (same data fields, same types column | bar (default) | line | donut):
//   - Comparison groups in grey: a label that starts with control / placebo / untreated / no treatment / without /
//     median / comparison, or whose last part after ":", ",", "·", "|", "–" or "(" starts with one ("Children: placebo").
//     Not: "vs placebo", "placebo-controlled", "untreated hypertension" (2026-12-15, hint omega-3). d.muted: true forces
//     grey, d.muted: false forces the accent colour.
//   - chart.ref: dashed reference line, e.g. ref: 1 for ratios (RR, OR, HR), with label chart.refLabel.
//   - line: x positions proportional to the year when every label is a four-digit year (gaps stay visible).
//   - Text fitting (sauna findings): long bar labels wrap to two lines or end in "…" (two lines up to 12 bars and for
//     column labels since 2026-12-15, omega-3), note wraps to two lines,
//     source line is cut before the domain, axis ticks drop word units and use k/M/B, donut centre shows the share.
//   - Value labels carry a halo in the panel colour so a reference line never cuts through them (multivitamin).
//   - Slightly larger type than the reference for phones (the SVG is shown about 0.3× at 375 px).
// 2026-12-16 sauna (owner order: every chart at the level of the reference; measured on all 564 charts of the network,
//   32 had a visible flaw, 22 of them a title or subtitle that ended in "…"):
//   - Header as a flow: a title that does not fit shrinks to 22 or 21 px, then wraps to two balanced lines; the subtitle
//     wraps to two lines. Each extra line moves the plot down. A title is no longer cut.
//   - Note: up to three lines (was two, then "…"); the third line takes its height from the plot.
//   - Horizontal bars like the reference: no scale under the bars (every bar carries its value), the longest bar spans
//     the full width, a zero line only when a value is negative. The reference line and its label stay.
//   - Word units follow the number: "1 study", "1 record" (13 charts read "1 studies", "1 records").
//   - A single source whose journal name carries a subtitle after " : " is shown with its main title when the full
//     name does not fit (2 charts ended in "…").
//   - Bar labels: the label column grows from 330 up to 400 px when a label would otherwise be cut, or would wrap in a
//     dense chart (9 or more bars), so labels of up to about 46 characters stay on one line. Donut legend: a long
//     label wraps to two lines while the rows are high enough.
import { esc } from './util.mjs';

const SANS = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const MONO = '"JetBrains Mono",ui-monospace,SFMono-Regular,Consolas,monospace';
const PX = { title: 24, subtitle: 15, axis: 14, value: 15, legend: 16, footer: 13, note: 12 };
const STYLE = `<style>
.bg{fill:#0f1c30}.grid{stroke:rgba(255,255,255,.06);stroke-width:1}.axis{stroke:rgba(255,255,255,.14);stroke-width:1}.refl{stroke:#e8eef9;stroke-opacity:.55;stroke-width:1.5;stroke-dasharray:6 6}
.ink{fill:#e8eef9;font-family:${SANS}}.ink2{fill:#b8c5db;font-family:${SANS}}.ink3{fill:#7c8aa3;font-family:${SANS}}
.num{font-family:${MONO};font-feature-settings:"tnum"}
.title{font-size:${PX.title}px;font-weight:700}.subtitle{font-size:${PX.subtitle}px}.axislabel{font-size:${PX.axis}px}.valuelabel{font-size:${PX.value}px;font-weight:700;paint-order:stroke;stroke:#0f1c30;stroke-width:4px;stroke-linejoin:round}.inbar{stroke:none}
.legend{font-size:${PX.legend}px}.footer{font-size:${PX.footer}px}.note{font-size:${PX.note}px}
.wm{font-size:64px;font-weight:800;fill:rgba(251,191,36,.10);font-family:${SANS};letter-spacing:.08em}
</style>`;

const GREY = '#7c8aa3';
const MUTED_TERM = '(?:control|controls|placebo|untreated|no treatment|without|median|comparison)\\b(?!-)';
const MUTED_START = new RegExp('^\\s*' + MUTED_TERM, 'i');
const MUTED_LAST = new RegExp('[:,·|–—(]\\s*' + MUTED_TERM + '[^:,·|–—(]*$', 'i');
const isMuted = (d) => d.muted ?? (MUTED_START.test(String(d.label)) || MUTED_LAST.test(String(d.label)));

// Text width estimate (px) for fitting; sans ≈ .55 em, mono ≈ .62 em per character.
const tw = (s, px, mono) => String(s ?? '').length * px * (mono ? 0.62 : 0.55);
const cut = (s, px, max, mono) => { s = String(s ?? ''); if (tw(s, px, mono) <= max) return s; const n = Math.max(1, Math.floor(max / (px * (mono ? 0.62 : 0.55))) - 1); return s.slice(0, n).replace(/[\s,;:·-]+$/, '') + '…'; };
// Source lines that do not fit: whole source names plus "and others" instead of a cut inside a name; a name that
// repeats is listed once. Splits only at ", " outside brackets before a capital or digit, so names such as
// "Prostaglandins, leukotrienes, and essential fatty acids" stay whole. Lines that fit stay as they are
// (omega-3 2026-12-15, after berberine's hint: 35 cut source lines on 4 sites).
function fitSources(s, px, max, site) {
  s = String(s ?? '');
  if (tw(s, px) <= max) return s;
  const m = s.match(/^((?:Sources?|Quellen?):\s*)([\s\S]+)$/);
  if (!m) return cut(s, px, max);
  const items = [];
  let depth = 0, cur = '';
  for (let i = 0; i < m[2].length; i++) {
    const c = m[2][i];
    if (c === '(' || c === '[') depth++;
    else if ((c === ')' || c === ']') && depth) depth--;
    if (c === ',' && !depth && m[2][i + 1] === ' ' && /[A-Z0-9ÄÖÜ]/.test(m[2][i + 2] || '')) { items.push(cur.trim()); cur = ''; i++; continue; }
    cur += c;
  }
  if (cur.trim()) items.push(cur.trim());
  const names = [...new Set(items)], more = /^de/i.test((site && site.lang) || '') ? ' und weitere' : ' and others';
  if (names.length < 2) { const main = m[1] + m[2].split(' : ')[0].trim(); return tw(main, px) <= max ? main : cut(s, px, max); }
  const all = m[1] + names.join(', ');
  if (tw(all, px) <= max) return all;
  // Keep the order, skip a name that no longer fits and try the next ones, so a single long name does not end the list.
  const picked = [];
  for (const n of names) if (tw(m[1] + [...picked, n].join(', ') + more, px) <= max) picked.push(n);
  return picked.length ? m[1] + picked.join(', ') + more : cut(m[1] + names[0], px, max - tw(more, px)) + more;
}

// Split into at most `lines` lines that each fit `max` px; the last line is cut with "…".
function wrap(s, px, max, lines = 2) {
  const words = String(s ?? '').split(/\s+/).filter(Boolean), out = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (tw(next, px) <= max || !cur) cur = next;
    else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length <= lines) return out;
  const head = out.slice(0, lines - 1);
  return [...head, cut(out.slice(lines - 1).join(' '), px, max)];
}
// Two balanced lines (dense bar charts, omega-3 2026-12-15): the split that keeps the longer line shortest, so the second
// line is not a lone word; falls back to wrap() when no split fits.
function wrap2(s, px, max) {
  const words = String(s ?? '').split(/\s+/).filter(Boolean), all = words.join(' ');
  if (tw(all, px) <= max) return [all];
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(tw(a, px), tw(b, px));
    if (m <= max && (!best || m < best.m)) best = { a, b, m };
  }
  return best ? [best.a, best.b] : wrap(s, px, max, 2);
}

// Currency units (shilajit 2026-12-15): "$", "€" or "£", alone or before a word unit ("$ per gram"), go in front of the
// number as in running text: "$0.25 per gram", "-$3", "$1,200"; one decimal gets a second ("$0.40"). Was "0.25 $ per gram".
const currency = (u) => { const m = typeof u === 'string' && u.match(/^([$€£])\s*(.*)$/); return m ? { sym: m[1], rest: m[2] } : null; };
const money = (s, c) => {
  const neg = s.startsWith('-'), body = (neg ? s.slice(1) : s).replace(/^\d+\.\d$/, (x) => x + '0');
  return `${neg ? '-' : ''}${c.sym}${body}${c.rest ? ' ' + c.rest : ''}`;
};
// "1 study", "1 record": a plural word unit after exactly one (units of letters, spaces and hyphens, no rate such as "per day").
const one = (u) => (/^[A-Za-z][A-Za-z -]*[a-z]s$/.test(u) && !/\bper\b/.test(u) && !/(ss|us|is)$/.test(u) ? (/ies$/.test(u) ? u.slice(0, -3) + 'y' : u.slice(0, -1)) : u);
const fmt = (v, unit) => {
  if (v == null) return '[ ]';
  if (Math.abs(v) === 1 && typeof unit === 'string') unit = one(unit);
  const s = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-US') : String(+(+v).toFixed(2));
  const c = currency(unit);
  return c ? money(s, c) : unit === '%' ? `${s}%` : unit ? `${s} ${unit}` : s;
};
// Axis ticks: compact numbers, symbol units only (%, $, °C …); word units live in the subtitle.
const symbolUnit = (u) => u && u.length <= 3 && !/^[a-z]{2,}$/i.test(u);
const fmtTick = (v, unit) => {
  const a = Math.abs(v);
  const n = a >= 1e9 ? `${+(v / 1e9).toFixed(1)}B` : a >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : a >= 1e4 ? `${+(v / 1e3).toFixed(0)}k` : a >= 1000 ? Math.round(v).toLocaleString('en-US') : String(+(+v).toFixed(2));
  const c = currency(unit);
  return c ? money(n, { sym: c.sym, rest: '' }) : unit === '%' ? `${n}%` : symbolUnit(unit) ? `${n} ${unit}` : n;
};
// Axis: about 5 ticks with a 1/2/5 step; returns [max, tickCount].
const niceStep = (r) => { const p = Math.pow(10, Math.floor(Math.log10(r || 1))); const n = r / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const axis = (m) => { const step = niceStep((m || 1) / 5); const n = Math.ceil((m || 1) / step); return [step * n, n]; };
// Range with negatives: [lo, hi, ticks]; lo is 0 unless a value is below zero (zero line then sits inside the plot).
const range = (vals) => { const mn = Math.min(0, ...vals), mx = Math.max(0, ...vals); if (mn >= 0) { const [m, n] = axis(mx); return [0, m, n]; } const step = niceStep((mx - mn || 1) / 5); const lo = Math.floor(mn / step) * step, hi = Math.ceil(mx / step) * step || 0; return [lo, hi, Math.round((hi - lo) / step)]; };

// Darker shade of the accent (second donut colour, like the reference's deep cyan).
const deep = (hex) => { const h = hex.replace('#', ''); const c = (i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.68).toString(16).padStart(2, '0'); return h.length === 6 ? `#${c(0)}${c(2)}${c(4)}` : hex; };

// Header flow (2026-12-16): title lines, title size, subtitle lines and the height they add beyond the standard header.
// Bold text runs wider than tw() estimates, hence the factor.
function header(chart, max) {
  const t = String(chart.title ?? ''), bold = 1.05;
  let tpx = PX.title, tl = [t];
  if (tw(t, tpx) * bold > max) {
    if (tw(t, 21) * bold <= max) tpx = tw(t, 22) * bold <= max ? 22 : 21;
    else { tpx = 22; tl = wrap2(t, tpx * bold, max); }
  }
  const sl = chart.subtitle ? wrap(chart.subtitle, PX.subtitle, max, 2) : [''];
  const gap = tpx + 6;
  return { tl, tpx, sl, gap, shift: (tl.length - 1) * gap + (sl.length - 1) * 19 };
}

function metadata(chart, site) {
  const page = `https://${site.domain}${chart.page || '/charts'}`, lic = site.brand.license || {}, year = new Date().getFullYear();
  return `<metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"><rdf:Description rdf:about="${esc(page)}" xmpRights:Marked="True" xmpRights:WebStatement="${esc(lic.url || '')}" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/dataDrivenMedia"><dc:title>${esc(chart.title)}</dc:title><dc:description>${esc([chart.title, chart.subtitle].filter(Boolean).join(': '))}</dc:description><dc:creator>${esc(site.domain)}</dc:creator><dc:rights>© ${year} ${esc(site.domain)} · ${esc(lic.name || '')}</dc:rights><dc:source>${esc(page)}</dc:source><xmpRights:UsageTerms>Free to reuse under ${esc(lic.name || 'the site licence')}: credit ${esc(site.domain)} and link to the source page.</xmpRights:UsageTerms><cc:license rdf:resource="${esc(lic.url || '')}"/><cc:attributionName>${esc(site.domain)}</cc:attributionName><cc:attributionURL>${esc(page)}</cc:attributionURL></rdf:Description></rdf:RDF></metadata>`;
}

export function chartSVG(chart, site, sourceLine) {
  const acc = site.brand.accent || '#36e1ff';
  const W = 1200, H = 600, L = 80, R = 1160;
  const data = chart.data;
  const values = data.map((d) => d.value ?? 0);
  const peak = values.indexOf(Math.max(...values));
  const fill = (d) => d.color || (isMuted(d) ? GREY : acc);
  const refVal = typeof chart.ref === 'number' ? chart.ref : null;
  const refLabel = chart.refLabel || (refVal === 1 ? '1 = no difference' : `${fmt(refVal, chart.unit)}`);
  let body = '', defs = '';
  const head = header(chart, R - L), S = head.shift;
  const noteLines = chart.note ? wrap(chart.note, PX.note, R - L, 3) : [], lift = Math.max(0, noteLines.length - 2) * 15;

  if (chart.type === 'column' || chart.type === 'line') {
    const top = 140 + S, bottom = 474 - lift, x0 = 124, x1 = 1124;
    const [lo, hi, ticks] = range([...values, refVal ?? 0]);
    for (let i = 0; i <= ticks; i++) {
      const y = bottom - (bottom - top) * (i / ticks), tv = lo + ((hi - lo) * i) / ticks;
      body += `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" class="${Math.abs(tv) < 1e-9 ? 'axis' : 'grid'}"/><text x="${x0 - 12}" y="${(y + 5).toFixed(1)}" text-anchor="end" class="num ink3 axislabel">${esc(fmtTick(tv, chart.unit))}</text>`;
    }
    const n = data.length, yOf = (v) => bottom - (((v ?? 0) - lo) / (hi - lo)) * (bottom - top), y0 = yOf(0);
    // Word units (records, studies …) go once above the axis instead of onto every value, like the reference.
    // Currency: the symbol goes onto the values ("$12"), a word rest ("per gram") once above the axis.
    const cu = currency(chart.unit);
    const colUnit = cu ? cu.sym : chart.unit === '%' || symbolUnit(chart.unit) ? chart.unit : '';
    const axisUnit = cu ? cu.rest : chart.unit && !colUnit ? chart.unit : '';
    if (axisUnit) body += `<text x="${x0 - 12}" y="${top - 22}" text-anchor="end" class="ink3 axislabel">${esc(axisUnit)}</text>`;
    if (chart.type === 'column') {
      const slot = (x1 - x0) / n, bw = Math.min(116, slot * 0.66), every = Math.ceil(n / 14);
      const small = slot < 44; // many columns: smaller value labels, every other year label
      data.forEach((d, i) => {
        const y = yOf(d.value), neg = (d.value ?? 0) < 0, h = Math.abs(y0 - y), x = x0 + slot * i + (slot - bw) / 2, r = Math.min(6, bw / 2, h);
        body += neg
          ? `<path d="M${x.toFixed(1)} ${y0.toFixed(1)}V${(y - r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + bw - r).toFixed(1)}Q${(x + bw).toFixed(1)} ${y.toFixed(1)} ${(x + bw).toFixed(1)} ${(y - r).toFixed(1)}V${y0.toFixed(1)}Z" fill="${fill(d)}"/>`
          : `<path d="M${x.toFixed(1)} ${y0.toFixed(1)}V${(y + r).toFixed(1)}Q${x.toFixed(1)} ${y.toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)}H${(x + bw - r).toFixed(1)}Q${(x + bw).toFixed(1)} ${y.toFixed(1)} ${(x + bw).toFixed(1)} ${(y + r).toFixed(1)}V${y0.toFixed(1)}Z" fill="${fill(d)}"/>`;
        const v = fmt(d.value, colUnit);
        body += `<text x="${(x + bw / 2).toFixed(1)}" y="${(neg ? y + 22 : y - 9).toFixed(1)}" text-anchor="middle" class="num ink valuelabel"${small ? ' style="font-size:12px"' : ''}>${esc(v)}</text>`;
        // Column labels wrap to two lines before they are cut (omega-3 2026-12-15; sauna had three charts with "…").
        if (i % every === 0 || i === n - 1) { const ls = wrap(d.label, PX.axis, slot * every - 6, 2), cx = (x + bw / 2).toFixed(1); body += `<text x="${cx}" y="${bottom + 26}" text-anchor="middle" class="ink2 axislabel">${esc(ls[0])}${ls[1] ? `<tspan x="${cx}" dy="17">${esc(ls[1])}</tspan>` : ""}</text>`; }
      });
    } else {
      // Line: proportional x for year labels, flat area like the reference cumulative charts.
      const years = data.every((d) => /^(1[89]|20)\d\d$/.test(String(d.label))) ? data.map((d) => +d.label) : null;
      const span = years ? Math.max(1, years[n - 1] - years[0]) : 1;
      const xOf = (i) => (years ? x0 + 20 + ((years[i] - years[0]) / span) * (x1 - x0 - 40) : x0 + ((x1 - x0) / n) * (i + 0.5));
      const pts = data.map((d, i) => [xOf(i), yOf(d.value)]);
      const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      defs += `<linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${acc}" stop-opacity=".32"/><stop offset="1" stop-color="${acc}" stop-opacity=".02"/></linearGradient>`;
      body += `<path d="${line}L${pts[n - 1][0].toFixed(1)} ${y0.toFixed(1)}L${pts[0][0].toFixed(1)} ${y0.toFixed(1)}Z" fill="url(#area)"/><path d="${line}" fill="none" stroke="${acc}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      const showAll = n <= 12, every = Math.ceil(n / 12);
      data.forEach((d, i) => {
        const [x, y] = pts[i];
        body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${acc}" stroke="#0f1c30" stroke-width="2"/>`;
        if (showAll || i === 0 || i === n - 1 || i === peak) body += `<text x="${x.toFixed(1)}" y="${((d.value ?? 0) < 0 ? y + 26 : y - 14).toFixed(1)}" text-anchor="middle" class="num ink valuelabel">${esc(fmt(d.value, colUnit))}</text>`;
        if (i % every === 0 || i === n - 1) body += `<text x="${x.toFixed(1)}" y="${bottom + 26}" text-anchor="middle" class="ink2 axislabel">${esc(d.label)}</text>`;
      });
    }
    if (refVal != null) { const y = yOf(refVal); body += `<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" class="refl"/><text x="${x1}" y="${(y - 8).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(refLabel)}</text>`; }
  } else if (chart.type === 'donut') {
    // Shares of a whole, annular sectors like the reference (outer 180, inner 104), legend on the right.
    const cx = 330, cy = 330 + (S - lift) / 2, ro = 180 - (S + lift) / 2, ri = Math.round((ro * 104) / 180);
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const pal = [acc, deep(acc), GREY, '#fbbf24', '#4ade80', '#f87171', '#b18cff', '#ffb59e'];
    const col = (d, i) => d.color || pal[i % pal.length];
    const pt = (r, a) => `${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`;
    let a0 = 0;
    data.forEach((d, i) => {
      const a1 = a0 + ((d.value ?? 0) / total) * 2 * Math.PI, gap = data.length > 1 ? 0.012 : 0;
      if (a1 - a0 > gap * 2) {
        const s = a0 + gap, e = a1 - gap, big = e - s > Math.PI ? 1 : 0;
        body += e - s >= 2 * Math.PI - 0.001
          ? `<circle cx="${cx}" cy="${cy}" r="${(ro + ri) / 2}" fill="none" stroke="${col(d, i)}" stroke-width="${ro - ri}"/>`
          : `<path d="M${pt(ro, s)}A${ro} ${ro} 0 ${big} 1 ${pt(ro, e)}L${pt(ri, e)}A${ri} ${ri} 0 ${big} 0 ${pt(ri, s)}Z" fill="${col(d, i)}"/>`;
      }
      a0 = a1;
    });
    const p = data[peak], pShare = ((p.value ?? 0) / total) * 100;
    body += `<text x="${cx}" y="${cy + 6}" text-anchor="middle" class="num ink" style="font-size:40px;font-weight:700">${esc(chart.unit === '%' ? fmt(p.value, '%') : `${pShare.toFixed(pShare < 10 ? 1 : 0)}%`)}</text><text x="${cx}" y="${cy + 34}" text-anchor="middle" class="ink3 subtitle">${esc(cut(p.label, PX.subtitle, ri * 2 - 16))}</text>`;
    const rowH = Math.min(44, (380 - S - lift) / data.length), ly = 140 + S;
    data.forEach((d, i) => {
      const y = ly + rowH * i, share = ((d.value ?? 0) / total) * 100;
      const val = chart.unit === '%' ? fmt(d.value, '%') : `${fmt(d.value, '')}  ${share.toFixed(share < 10 ? 1 : 0)}%`;
      const lmax = 1160 - 672 - tw(val, PX.legend, true) - 24, ll = rowH >= 40 ? wrap(d.label, PX.legend, lmax, 2) : [cut(d.label, PX.legend, lmax)];
      body += `<rect x="640" y="${y.toFixed(1)}" width="20" height="20" rx="4" fill="${col(d, i)}"/><text x="672" y="${(y + (ll[1] ? 6 : 16)).toFixed(1)}" class="ink legend">${esc(ll[0])}${ll[1] ? `<tspan x="672" dy="19">${esc(ll[1])}</tspan>` : ''}</text>`;
      body += `<text x="${R}" y="${(y + 16).toFixed(1)}" text-anchor="end" class="num ink2 legend">${esc(val)}</text>`;
    });
  } else {
    // Horizontal bars (rankings): solid bars, labels left, values at the bar end, scale at the bottom.
    const top = 128 + S, bottom = 516 - lift, xr = 1040;
    const slot = (bottom - top) / data.length, bh = Math.min(42, slot * 0.66), two = slot >= 30, dense = slot < 46, dy = +Math.min(17, Math.max(13.5, slot - 22)).toFixed(1);
    // Label column: 330 px; wider (up to 400 px) when the longest label would be cut, or would wrap in a dense chart.
    const longest = Math.max(...data.map((d) => tw(d.label, PX.axis))), room = dense || !two ? 1 : 1.84;
    const xl = longest <= (330 - 42) * room ? 330 : Math.min(400, Math.ceil(longest / room) + 42);
    // No scale (reference): the bars run from the smallest to the largest value, so the longest bar spans the full width.
    const lo = Math.min(0, ...values, refVal ?? 0), mx = Math.max(0, ...values, refVal ?? 0), hi = mx > lo ? mx : lo + 1;
    const xOf = (v) => xl + (((v ?? 0) - lo) / (hi - lo)) * (xr - xl), xz = xOf(0);
    // Two-line labels while two lines fit the row (up to 12 bars). In rows under 46 px (9 to 12 bars) the two lines are
    // balanced and their gap shrinks from 17 to 13.5 px, so a label stays visibly one block apart from its neighbours
    // (omega-3 2026-12-15: with 9 to 12 bars long labels ended in "…", and two different labels could read the same).
    if (lo < 0) body += `<line x1="${xz.toFixed(1)}" y1="${top - 8}" x2="${xz.toFixed(1)}" y2="${bottom}" class="axis"/>`;
    const lw = xl - 18 - 24, rows = data.map((d) => (two && dense ? wrap2(d.label, PX.axis, lw) : wrap(d.label, PX.axis, lw, two ? 2 : 1)));
    // Rows under 33 px (12 bars): two neighbouring two-line labels would touch, so the later one is cut to one line.
    if (slot < 33) for (let i = 1; i < rows.length; i++) if (rows[i].length > 1 && rows[i - 1].length > 1) rows[i] = [cut(data[i].label, PX.axis, lw)];
    data.forEach((d, i) => {
      const neg = (d.value ?? 0) < 0, w = Math.max(Math.abs(xOf(d.value) - xz), 2), bx = neg ? xz - w : xz, y = top + slot * i + (slot - bh) / 2, mid = y + bh / 2;
      body += `<rect x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="${Math.min(6, w / 2).toFixed(1)}" fill="${fill(d)}"/>`;
      const lines = rows[i];
      body += lines.length === 1
        ? `<text x="${xl - 16}" y="${(mid + 5).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(lines[0])}</text>`
        : `<text x="${xl - 16}" y="${(mid - 4 + (17 - dy) / 2).toFixed(1)}" text-anchor="end" class="ink2 axislabel">${esc(lines[0])}<tspan x="${xl - 16}" dy="${dy}">${esc(lines[1])}</tspan></text>`;
      const v = fmt(d.value, chart.unit), vw = tw(v, PX.value, true);
      if (neg) { body += w > vw + 24 ? `<text x="${(bx + 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" class="num valuelabel inbar" style="fill:#0a1424">${esc(v)}</text>` : `<text x="${(xz + 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" class="num ink valuelabel">${esc(v)}</text>`; return; }
      body += xz + w + 12 + vw > W - 24
        ? `<text x="${(xz + w - 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" text-anchor="end" class="num valuelabel inbar" style="fill:#0a1424">${esc(v)}</text>`
        : `<text x="${(xz + w + 12).toFixed(1)}" y="${(mid + 5).toFixed(1)}" class="num ink valuelabel">${esc(v)}</text>`;
    });
    if (refVal != null) { const x = xOf(refVal); body += `<line x1="${x.toFixed(1)}" y1="${top - 8}" x2="${x.toFixed(1)}" y2="${bottom}" class="refl"/><text x="${(x + 8).toFixed(1)}" y="${top - 12}" class="ink2 axislabel">${esc(refLabel)}</text>`; }
  }

  const wm = chart.demo ? `<text x="600" y="330" text-anchor="middle" class="wm" transform="rotate(-12 600 330)">PLACEHOLDER DATA</text>` : '';
  const note = noteLines.map((t, i) => `<text x="${L}" y="${552 - (noteLines.length - 1 - i) * 15}" class="ink3 note">${esc(t)}</text>`).join('');
  const domW = tw(site.domain, PX.footer);
  const src = fitSources(sourceLine, PX.footer, R - L - domW - 32, site);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(chart.title)}">${metadata(chart, site)}<title>${esc(chart.title)}</title><desc>${esc(chart.subtitle || '')}</desc>${STYLE}${defs ? `<defs>${defs}</defs>` : ''}
<rect width="100%" height="100%" class="bg" rx="14"/>
<text x="${L}" y="62" class="ink title"${head.tpx === PX.title ? '' : ` style="font-size:${head.tpx}px"`}>${esc(head.tl[0])}${head.tl[1] ? `<tspan x="${L}" dy="${head.gap}">${esc(head.tl[1])}</tspan>` : ''}</text>
<text x="${L}" y="${90 + (head.tl.length - 1) * head.gap}" class="ink3 subtitle">${esc(head.sl[0])}${head.sl[1] ? `<tspan x="${L}" dy="19">${esc(head.sl[1])}</tspan>` : ''}</text>
${body}${wm}
${note}
<text x="${L}" y="580" class="ink3 footer">${esc(src)}</text>
<text x="${R}" y="580" text-anchor="end" class="ink3 footer">${esc(site.domain)}</text>
</svg>`;
}

export function chartCSV(chart) {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  return ['label,value,unit', ...chart.data.map((d) => `${q(d.label)},${d.value ?? ''},${q(chart.unit)}`)].join('\n') + '\n';
}
