// Chart types the network master does not have, drawn with its kit (chart master version 3.3, 2026-12-30), so frame, colours, type
// sizes, bar material and phone drawing are the same as on every other chart (src/net-chart.mjs = _network/blocks/chart.mjs).
// Grid lines go through p.grid(): it leaves out every number, so no line runs behind one (owner rule 2026-12-30).
//   range       low-to-high bars per group, optional marker (median, average); orient 'h' for long labels
//   groupedBar  several series side by side; muted: true (comparison group) is grey; lo / hi per point: 95% interval
//   line        several series over the years
//   timeline    rows of effects on a log time axis: first change and maximum effect, worded as in the table
//   forest      estimates with their 95% interval against the line of no difference (ref); log: true for odds ratios
// renderChart(c, site) -> svg, 1200x600. renderPhone(c, site) -> { w, h, svg }, 400 px wide, as high as its content, for <picture>.
import { kit } from './net-chart.mjs';

const { picture, frame, phoneHead, phoneFoot, tw, wrap, fits, parts, partsW, tick, range: niceRange, clamp } = kit;
const f1 = (v) => +(+v).toFixed(1);

// ---------- colours ----------
// Second and third series: checked against the accent on the dark ground for normal and colour-blind vision (dataviz validator,
// 2026-12-23: worst pair 15.2; blue next to violet, used until then, had 3.5). Ordered series (age groups): one hue, light to dark.
const BLUE = '#5fb8ff', YELLOW = '#f6e08a', STEPS = ['#ffd9bd', '#ff8a3d', '#b5601f'];
const tonesOf = (c) => {
  if (c.type === 'timeline') return ['a', BLUE];
  if (c.ordered) return STEPS;
  const pal = ['a', BLUE, YELLOW];
  let k = 0;
  return c.series.map((s) => (s.muted ? 'm' : pal[k++ % 3]));
};
const hex = (p, tone) => (tone === 'm' ? p.t.grey : tone[0] === '#' ? tone : p.t.accent);
// one series with rows for both sexes: women in blue, as in the charts with one series per sex
const rowTone = (c, q, tone) => (c.series.length === 1 && /^Women\b/.test(q.label) && c.series[0].points.some((x) => /^Men\b/.test(x.label)) ? BLUE : tone);

// ---------- numbers ----------
const unitOf = (c) => (c.unit === 'dollars' ? '$' : c.unit || '');
const wordUnit = (c) => (c.unit && c.unit !== '%' && c.unit !== 'dollars' ? c.unit : '');
const num = (c, v, approx) => { const q = parts(v, unitOf(c), c.decimals, true); return { n: (approx ? '~' : '') + (v === 0 ? '0' : q.n), u: q.u }; };
const spanText = (c, q) => { const a = num(c, q.low, q.approx); if (q.low === q.high) return a; const b = num(c, q.high); return { n: `${a.n}–${b.n.replace('$', '')}${q.over ? '+' : ''}`, u: b.u }; };
const numbersOf = (c) => c.series.flatMap((s) => s.points.flatMap((q) => [q.value, q.low, q.high, q.marker, q.lo, q.hi])).filter((v) => typeof v === 'number');
const largest = (from, to, ok) => { for (let s = from; s > to; s -= 0.5) if (ok(s)) return s; return to; };
const axisOf = (c, vals, px) => {
  const [lo, hi, n] = niceRange(vals), t = Array.from({ length: n + 1 }, (_, i) => +(lo + ((hi - lo) * i) / n).toPrecision(12)), lab = t.map((v) => tick(v, unitOf(c)));
  return { lo, hi, t, lab, pad: Math.max(...lab.map((s) => tw(s, px))) + px * 0.9 };
};
const unitLine = (p, c, x, y, px) => { if (!wordUnit(c)) return 0; p.text(x, y, c.unit, { size: px, fill: 'ink3', cls: 'axislabel' }); return px * 1.4; };

// ---------- legend: only for two or more series or a marker ----------
function legendItems(p, c, tones) {
  if (c.type === 'timeline') return [{ color: hex(p, tones[0]), name: 'First change' }, { color: hex(p, tones[1]), name: 'Maximum effect' }];
  const items = c.series.length > 1 || c.markerName ? c.series.map((s, i) => ({ color: hex(p, tones[i]), name: s.name })) : [];
  return c.markerName ? [...items, { line: true, color: p.t.ink, name: c.markerName }] : items;
}
function legend(p, items, x, y, max, px) {
  let cx = x;
  for (const it of items) {
    const w = px * 1.5 + tw(it.name, px);
    if (cx > x && cx + w > x + max) { cx = x; y += px * 1.55; }
    p.add(it.line ? `<rect x="${f1(cx)}" y="${f1(y - px * 0.48)}" width="${f1(px)}" height="${f1(px * 0.24)}" rx="${f1(px * 0.12)}" fill="${it.color}"/>`
      : `<rect x="${f1(cx)}" y="${f1(y - px * 0.84)}" width="${f1(px)}" height="${f1(px)}" rx="${f1(px * 0.26)}" fill="${it.color}"/>`);
    p.text(cx + px * 1.5, y, it.name, { size: px, fill: 'ink2', cls: 'legend' });
    cx += w + px * 1.6;
  }
  return y;
}

// ---------- 1200 x 600 ----------
function gridY(p, A, xa, x1, Y, px) {
  A.t.forEach((v, i) => (Math.abs(v) < 1e-9 ? p.line(xa, Y(v), x1, Y(v), 'axis') : p.grid(xa, Y(v), x1, Y(v))).text(xa - px * 0.6, Y(v) + px * 0.34, A.lab[i], { size: px, a: 'end', fill: 'ink3', cls: 'axislabel' }));
}
// labels under columns: the largest type at which every label fits
function underLabels(labels, width, lines, from = 20, to = 13.5) {
  const ls = largest(from, to, (s) => labels.every((l) => fits(l, s, width, lines))), rows = labels.map((l) => wrap(l, ls, width, lines));
  return { ls, rows, height: Math.max(...rows.map((r) => r.length)) * ls * 1.2 + 8 };
}

function rangeV(p, c, { x0, x1, top, end }, tones) {
  const px = 16, pts = c.series[0].points, n = pts.length, k = c.series.length, marked = c.series.some((s) => s.points.some((q) => q.marker != null));
  top += unitLine(p, c, x0, top + 9, px);
  const A = axisOf(c, numbersOf(c), px), xa = x0 + A.pad, slot = (x1 - xa) / n, gap = k > 1 ? 14 : 0;
  const bw = Math.min(k > 1 ? 124 : 150, (slot * (marked ? 0.46 : 0.72) - gap * (k - 1)) / k), inner = bw * k + gap * (k - 1), room = k > 1 ? bw + gap - 6 : slot - 14;
  const vs = largest(28, 14, (s) => c.series.every((r) => r.points.every((q) => partsW(spanText(c, q), s) <= room)));
  const U = underLabels(pts.map((q) => q.label), slot - 12, 2), y2 = end - U.height, y1 = top + vs * 1.15, Y = (v) => y2 - ((v - A.lo) / (A.hi - A.lo)) * (y2 - y1);
  gridY(p, A, xa, x1, Y, px);
  c.series.forEach((s, si) => s.points.forEach((q, i) => {
    const x = xa + slot * i + (slot - inner) / 2 + (bw + gap) * si, thin = Y(q.low) - Y(q.high) < 8, y = thin ? (Y(q.low) + Y(q.high)) / 2 + 5 : Y(q.low), len = thin ? 10 : Y(q.low) - Y(q.high);
    p.bar(x, y, len, bw, tones[si], 'u', true);
    p.value(x + bw / 2, y - len - vs * 0.36, spanText(c, q), vs, { a: 'middle', late: true });
    if (q.marker != null) {
      const my = Y(q.marker);
      p.add(`<rect x="${f1(x - 7)}" y="${f1(my - 2.5)}" width="${f1(bw + 14)}" height="5" rx="2.5" fill="${p.t.ink}"/>`);
      p.value(x + bw + 15, my + vs * 0.3, num(c, q.marker, q.markerApprox), vs * 0.86, { late: true });
    }
  }));
  U.rows.forEach((r, i) => p.lines(xa + slot * (i + 0.5), y2 + U.ls * 1.2 + 4, r, U.ls * 1.2, { size: U.ls, a: 'middle', cls: 'axislabel' }));
  return [xa + (x1 - xa) * 0.4, (y1 + y2) / 2];
}

// Long labels (prices by form, studies): label on the left, bar from low to high, numbers after the bar.
function rangeH(p, c, { x0, x1, top, end }, tones) {
  const px = 16, pts = c.series[0].points, n = pts.length;
  top += wordUnit(c) ? 16 : 6;
  const H = end - top - px * 1.8, pitch = Math.min(66, H / n), th = clamp(pitch * 0.58, 12, 36), vs = 24, lines = (s) => (pitch >= s * 2.5 ? 2 : 1);
  const ls = largest(20, 13.5, (s) => pts.every((q) => fits(q.label, s, 390, lines(s)))), rows = pts.map((q) => wrap(q.label, ls, 390, lines(ls)));
  const A = axisOf(c, numbersOf(c), px), xa = x0 + Math.max(...rows.flat().map((s) => tw(s, ls))) + 26;
  const xb = Math.min(x1 - tw(A.lab.at(-1), px) / 2, ...pts.map((q) => xa + ((x1 - 14 - partsW(spanText(c, q), vs) - xa) * A.hi) / Math.max(q.high, q.marker ?? 0)));
  const X = (v) => xa + ((v - A.lo) / (A.hi - A.lo)) * (xb - xa), y0 = top + Math.max(0, (H - pitch * n) / 2), yb = y0 + pitch * n;
  unitLine(p, c, xa, y0 - 12, px);
  A.t.forEach((v, i) => (Math.abs(v) < 1e-9 ? p.line(X(v), y0 - 4, X(v), yb, 'axis') : p.grid(X(v), y0 - 4, X(v), yb)).text(X(v), yb + px * 1.35, A.lab[i], { size: px, a: 'middle', fill: 'ink3', cls: 'axislabel' }));
  pts.forEach((q, i) => {
    const mid = y0 + pitch * (i + 0.5), a = X(q.low), len = Math.max(X(q.high) - a, 8);
    p.bar(a, mid - th / 2, len, th, rowTone(c, q, tones[0]), 'r', true);
    p.lines(x0, mid + ls * 0.35 - ((rows[i].length - 1) * ls * 1.18) / 2, rows[i], ls * 1.18, { size: ls, cls: 'axislabel' });
    p.value(a + len + 13, mid + vs * 0.35, spanText(c, q), vs, { late: true });
  });
  return [xa + (xb - xa) * 0.4, (y0 + yb) / 2];
}

// Every bar carries its number, so no scale is needed (as in the columns of the master).
function grouped(p, c, { x0, x1, top, end }, tones) {
  const pts = c.series[0].points, n = pts.length, k = c.series.length, gap = 9;
  top += unitLine(p, c, x0, top + 9, 16);
  const full = (x1 - x0) / n, bw = Math.min(118, (full * 0.78 - gap * (k - 1)) / k), inner = bw * k + gap * (k - 1), slot = Math.min(full, inner * 1.9), xs = (x0 + x1 - slot * n) / 2;
  const vs = largest(30, 13.5, (s) => c.series.every((r) => r.points.every((q) => partsW(num(c, q.value, q.approx), s) <= bw + gap - 4)));
  const U = underLabels(pts.map((q) => q.label), slot - 14, 3), all = numbersOf(c), lo = Math.min(0, ...all), hi = Math.max(0, ...all) || 1;
  const y1 = top + vs * 1.15, y2 = end - U.height, Y = (v) => y2 - ((v - lo) / (hi - lo)) * (y2 - y1), z = Y(0);
  c.series.forEach((s, si) => s.points.forEach((q, i) => {
    const x = xs + slot * i + (slot - inner) / 2 + (bw + gap) * si;
    p.bar(x, z, z - Y(q.value), bw, tones[si], 'u');
    if (q.lo != null) p.interval(Y(q.hi), Y(q.lo), x + bw / 2, bw, true);
    p.value(x + bw / 2, Math.min(Y(q.value), q.hi != null ? Y(q.hi) : z) - vs * 0.36, num(c, q.value, q.approx), vs, { a: 'middle', fill: s.muted ? 'ink2' : 'ink' });
  }));
  p.line(x0 - 6, z, x1 + 6, z, 'axis');
  U.rows.forEach((r, i) => p.lines(xs + slot * (i + 0.5), y2 + U.ls * 1.2 + 4, r, U.ls * 1.2, { size: U.ls, a: 'middle', cls: 'axislabel' }));
  return [x0 + (x1 - x0) * 0.4, (y1 + z) / 2 + 20];
}

// Several lines over the years; numbers beside the first and last points, above or below the others. Both sizes. No filled area: with
// two series it would read as a sum, and numbers would stand on it.
function lines(p, c, { x0, x1, top, end, small = 1 }, tones) {
  const px = small < 1 ? 12.5 : 17, vs = small < 1 ? 14.5 : 23, labels = c.series[0].points.map((q) => q.label), n = labels.length;
  top += unitLine(p, c, x0, top + 4 * small, px);
  const A = axisOf(c, numbersOf(c), px), xa = x0 + A.pad, y1 = top + vs, y2 = end - px * 1.9, Y = (v) => y2 - ((v - A.lo) / (A.hi - A.lo)) * (y2 - y1);
  const q = (s, i) => num(c, s.points[i].value, s.points[i].approx), wide = (i) => Math.max(...c.series.map((s) => partsW(q(s, i), vs))), r = 7.5 * Math.max(small, 0.62), off = r + 7 * small;
  const m0 = wide(0) + off + 8 * small, m1 = wide(n - 1) + off + 4 * small, years = labels.every((l) => /^(1[89]|20)\d\d$/.test(l)) ? labels.map(Number) : labels.map((_, i) => i);
  const X = (i) => xa + m0 + ((years[i] - years[0]) / Math.max(1, years[n - 1] - years[0])) * (x1 - xa - m0 - m1);
  gridY(p, A, xa, x1, Y, px);
  c.series.forEach((s, si) => {
    const d = s.points.map((v, i) => `${i ? 'L' : 'M'}${f1(X(i))} ${f1(Y(v.value))}`).join('');
    if (!si) { p.used.add('glow'); p.add(`<path d="${d}" fill="none" stroke="${hex(p, tones[si])}" stroke-width="${f1(9 * small)}" stroke-linejoin="round" stroke-opacity=".4" filter="url(#g)"/>`); }
    p.add(`<path d="${d}" fill="none" stroke="${hex(p, tones[si])}" stroke-width="${f1(Math.max(2.6, 4.6 * small))}" stroke-linejoin="round" stroke-linecap="round"/>`);
  });
  c.series.forEach((s, si) => s.points.forEach((v, i) => p.add(`<circle cx="${f1(X(i))}" cy="${f1(Y(v.value))}" r="${f1(r)}" fill="${hex(p, tones[si])}" stroke="${p.t.bg1}" stroke-width="${f1(3 * Math.max(small, 0.6))}"/>`)));
  for (let i = 0; i < n; i++) {
    const order = c.series.map((s) => ({ s, y: Y(s.points[i].value) })).sort((a, b) => a.y - b.y);
    if (i === 0 || i === n - 1) { // beside the dots, at least one line apart
      const min = vs * 1.28; let at = order.map((o) => o.y);
      for (let j = 1; j < at.length; j++) if (at[j] - at[j - 1] < min) { const d = (min - (at[j] - at[j - 1])) / 2; at = at.map((y, x) => (x < j ? y - d : y + d)); }
      order.forEach((o, j) => p.value(i ? X(i) + off : X(i) - off, Math.min(at[j], Y(0) - vs * 0.42) + vs * 0.35, q(o.s, i), vs, { a: i ? undefined : 'end', late: true }));
    } else order.forEach((o, j) => { // below (j) or above its dot, clear of the line on both sides
      const reach = partsW(q(o.s, i), vs) / 2 + 4, away = (k) => ((Y(o.s.points[k].value) - o.y) / Math.abs(X(k) - X(i))) * reach * (j ? 1 : -1), dip = Math.max(0, away(i - 1), away(i + 1));
      p.value(X(i), j ? o.y + vs + Math.max(r + 5 * small, dip) : o.y - Math.max(r + 8 * small, dip + 6 * small), q(o.s, i), vs, { a: 'middle', late: true });
    });
    p.text(X(i), y2 + px * 1.6, labels[i], { size: px, a: 'middle', fill: 'ink2', cls: 'axislabel' });
  }
  return [X(Math.floor(n / 2)), (y1 + y2) / 2];
}

// "3 weeks", "3 to 6 weeks", "6 to 12 months", "Up to 6 months", "Continues for at least 3 years", "Later"
const WEEKS = { week: 1, month: 4.345, year: 52.18 };
function when(text) {
  if (!text) return null;
  const s = text.toLowerCase().trim();
  if (s === 'later') return { later: true };
  const u = /year/.test(s) ? WEEKS.year : /month/.test(s) ? WEEKS.month : WEEKS.week, n = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (!n.length) return null;
  if (/up to/.test(s)) return { from: null, to: n[0] * u };
  if (/at least/.test(s)) return { from: n[0] * u, to: null };
  return { from: n[0] * u, to: (n[1] ?? n[0]) * u };
}
const TICKS = [[1, '1 week', '1 wk'], [4.345, '1 month', '1 mo'], [13.04, '3 months', '3 mo'], [26.07, '6 months', '6 mo'], [52.18, '1 year', '1 yr'], [156.5, '3 years', '3 yr']];
const logX = (xa, xb) => (w) => xa + (Math.log(clamp(w, 1, 260)) / Math.log(260)) * (xb - xa);
// a span, or a dot when from = to; an open end runs to the edge of the axis, pale and with an arrow
function timeSpan(p, r, tone, X, xa, xb, mid, th) {
  const a = r.from == null ? xa : X(r.from), b = r.to == null ? xb : X(r.to), open = r.from == null || r.to == null, col = hex(p, tone);
  if (b - a < 4) p.add(`<circle cx="${f1(a)}" cy="${f1(mid)}" r="${f1(th * 0.58)}" fill="${col}"/>`);
  else p.add(`<rect x="${f1(a)}" y="${f1(mid - th / 2)}" width="${f1(b - a)}" height="${f1(th)}" rx="${f1(th / 2)}" fill="${col}"${open ? ' fill-opacity=".55"' : ''}/>${r.to == null ? `<path d="M${f1(b - 1)} ${f1(mid - th * 0.8)}L${f1(b + th * 0.8)} ${f1(mid)}L${f1(b - 1)} ${f1(mid + th * 0.8)}Z" fill="${col}" fill-opacity=".55"/>` : ''}`);
}
function timeRow(p, q, tones, X, xa, xb, mid, th) {
  const st = when(q.start?.text), en = when(q.end?.text);
  const s = st && !st.later ? [st, tones[0]] : null, e = en && !en.later ? [en, tones[1]] : null;
  const xs = s && [s[0].from == null ? xa : X(s[0].from), s[0].to == null ? xb : X(s[0].to)], xe = e && [e[0].from == null ? xa : X(e[0].from)];
  if (s && e && xe[0] > xs[1]) p.line(xs[1], mid, xe[0], mid, 'axis');
  if (s && en?.later) p.add(`<line x1="${f1(xs[1])}" y1="${f1(mid)}" x2="${f1(xb)}" y2="${f1(mid)}" stroke="${p.t.line}" stroke-width="2" stroke-dasharray="4 6"/>`);
  if (e) timeSpan(p, e[0], e[1], X, xa, xb, mid, th);
  if (s) timeSpan(p, s[0], s[1], X, xa, xb, mid, th);
}
// Label, lane, then the two times in words under their legend: no text stands in the lanes.
function timeline(p, c, { x0, x1, top, end }, tones) {
  const pts = c.series[0].points, n = pts.length, px = 16, ts = 16, heads = legendItems(p, c, tones), none = 'Not stated';
  const words = [(q) => q.start?.text || none, (q) => q.end?.text || none], wide = (k) => Math.max(tw(heads[k].name, px) + px * 1.5, ...pts.map((q) => tw(words[k](q), ts))), at = [x1 - wide(1) - 26 - wide(0), x1 - wide(1)];
  heads.forEach((h, k) => legend(p, [h], at[k], top + 6, x1, px));
  const y0 = top + 24, yb = end - px * 1.7, pitch = (yb - y0) / n, ls = largest(17, 14, (s) => pts.every((q) => fits(q.label, s, 330, 1)));
  const xa = x0 + Math.max(...pts.map((q) => tw(q.label, ls))) + 24, xb = at[0] - 36, X = logX(xa, xb);
  const long = TICKS.every(([w, t], i) => !i || X(w) - X(TICKS[i - 1][0]) > (tw(t, px) + tw(TICKS[i - 1][1], px)) / 2 + 10);
  for (const [w, t, s] of TICKS) p.line(X(w), y0, X(w), yb, 'grid').text(X(w), yb + px * 1.4, long ? t : s, { size: px, a: 'middle', fill: 'ink3', cls: 'axislabel' });
  p.line(xa, yb, xb, yb, 'axis');
  pts.forEach((q, i) => {
    const mid = y0 + pitch * (i + 0.5);
    p.text(x0, mid + ls * 0.35, q.label, { size: ls, cls: 'axislabel' });
    timeRow(p, q, tones, X, xa, xb, mid, 14);
    words.forEach((word, k) => p.text(at[k], mid + ts * 0.35, word(q), { size: ts, fill: word(q) === none ? 'ink3' : 'ink', cls: 'valuelabel' }));
  });
  return [xa + (xb - xa) * 0.35, (y0 + yb) / 2];
}

// ---------- estimates with a 95% interval ----------
// Dot = estimate, line = interval. An open dot: the interval reaches the line of no difference, so the result is not statistically
// significant. log: ratios, where half and double are equally far from 1; each grid line is twice the one before.
const beside = (c, q) => (q.lo == null ? 'reference' : `${num(c, q.lo).n} to ${num(c, q.hi).n}`);
const forestHead = (c) => `${c.series[0].name}${wordUnit(c) ? ` (${wordUnit(c)})` : ''}, 95% interval`;
function forestScale(c, a, b) {
  const v = [...numbersOf(c), c.ref], f = c.log ? Math.log2 : (x) => x;
  let t, lo, hi;
  if (c.log) { const e0 = Math.floor(Math.log2(Math.min(...v))), max = Math.max(...v) * 1.12; t = []; for (let e = e0; 2 ** e <= max; e++) t.push(2 ** e); [lo, hi] = [e0, Math.log2(max)]; }
  else { const [l, h, n] = niceRange(v); t = Array.from({ length: n + 1 }, (_, i) => +(l + ((h - l) * i) / n).toPrecision(12)); [lo, hi] = [l, h]; }
  return { t, X: (x) => a + ((f(x) - lo) / (hi - lo)) * (b - a) };
}
function estimate(p, c, q, X, mid, r) {
  const col = q.lo == null ? p.t.grey : p.t.accent, open = q.lo != null && q.lo <= c.ref && c.ref <= q.hi;
  if (q.lo != null) p.interval(X(q.lo), X(q.hi), mid, r * 3);
  p.add(`<circle cx="${f1(X(q.value))}" cy="${f1(mid)}" r="${r}" fill="${open ? p.t.bg0 : col}" stroke="${open ? col : p.t.bg0}" stroke-width="${f1(r * (open ? 0.42 : 0.28))}"/>`);
}
function forest(p, c, { x0, x1, top, end }) {
  const px = 16, pts = c.series[0].points, n = pts.length, vs = 26, ss = 17, head = forestHead(c);
  const nw = Math.max(...pts.map((q) => partsW(num(c, q.value), vs))), xv = x1 - Math.max(nw + 14 + Math.max(...pts.map((q) => tw(beside(c, q), ss))), tw(head, px));
  const free = end - px * 1.9 - (top + px * 1.9), pitch = Math.min(62, free / n), y0 = top + px * 1.9 + (free - pitch * n) / 2, y9 = y0 + pitch * n;
  const two = (s) => (pitch >= s * 2.5 ? 2 : 1), ls = largest(20, 14, (s) => pts.every((q) => fits(q.label, s, 340, two(s)))), rows = pts.map((q) => wrap(q.label, ls, 340, two(ls)));
  const xa = x0 + Math.max(...rows.flat().map((s) => tw(s, ls))) + 44, xb = xv - 44, { t, X } = forestScale(c, xa, xb), rw = tw(c.refLabel, px) / 2;
  for (const v of t) p.line(X(v), y0, X(v), y9, 'grid').text(X(v), y9 + px * 1.4, tick(v, unitOf(c)), { size: px, a: 'middle', fill: 'ink3', cls: 'axislabel' });
  p.line(X(c.ref), y0 - 4, X(c.ref), y9, 'refl').text(clamp(X(c.ref), xa + rw - 20, xb - rw), y0 - 13, c.refLabel, { size: px, a: 'middle', fill: 'ink2', cls: 'axislabel' }).text(xv, y0 - 13, head, { size: px, fill: 'ink3', cls: 'axislabel' });
  pts.forEach((q, i) => {
    const mid = y0 + pitch * (i + 0.5);
    p.lines(x0, mid + ls * 0.35 - ((rows[i].length - 1) * ls * 1.18) / 2, rows[i], ls * 1.18, { size: ls, cls: 'axislabel' });
    estimate(p, c, q, X, mid, 11);
    p.value(xv, mid + vs * 0.35, num(c, q.value), vs).text(xv + nw + 14, mid + vs * 0.33, beside(c, q), { size: ss, fill: 'ink2', cls: 'valuelabel' });
  });
  return [xa + (xb - xa) * 0.4, (y0 + y9) / 2];
}
// phone: label and numbers in one line, the interval below it; the line of no difference only in the lanes, never through a text
function phoneForest(p, c, y) {
  const L = 20, R = 380, pts = c.series[0].points, vs = 18, ss = 13.5, { t, X } = forestScale(c, L + 9, R - 14), y0 = y;
  y = p.lines(L, y + 10, wrap(`${forestHead(c)}. Dotted line: ${c.refLabel}`, 12.5, R - L, 3), 16, { size: 12.5, fill: 'ink3', cls: 'axislabel' }) + 8;
  for (const q of pts) {
    const w = tw(beside(c, q), ss) + 7, v = num(c, q.value);
    p.text(R, y + 17, beside(c, q), { size: ss, a: 'end', fill: 'ink2', cls: 'valuelabel' }).value(R - w, y + 17, v, vs, { a: 'end' });
    y = p.lines(L, y + 17, wrap(q.label, 15, R - L - w - partsW(v, vs) - 14, 3), 19, { size: 15, cls: 'axislabel' });
    p.line(X(c.ref), y + 9, X(c.ref), y + 35, 'refl');
    estimate(p, c, q, X, y + 22, 7);
    y += 38;
  }
  p.line(L, y, R, y, 'axis');
  for (const v of t) { const s = tick(v, unitOf(c)), w = tw(s, 12); p.line(X(v), y, X(v), y + 5, 'axis').text(clamp(X(v), L + w / 2, R - w / 2), y + 19, s, { size: 12, a: 'middle', fill: 'ink3', cls: 'axislabel' }); }
  return { y: y + 20, light: [170, (y0 + y) / 2] };
}

const headOf = (c) => ({ title: c.title, subtitle: c.meta || '', note: c.note, kind: c.kind, page: c.page });

export function renderChart(c, site) {
  const p = picture(site, 1200, 600), head = headOf(c), box = frame(p, head, site, c.sourceLine), tones = tonesOf(c), items = legendItems(p, c, tones);
  let top = box.top;
  if (items.length && c.type !== 'timeline') top = legend(p, items, box.M, top + 6, box.room, 17) + 22; // the timeline names its colours over its columns
  const area = { x0: box.M, x1: box.R, top, end: box.end };
  const draw = c.type === 'timeline' ? timeline : c.type === 'forest' ? forest : c.type === 'line' ? lines : c.type === 'groupedBar' ? grouped : c.orient === 'h' ? rangeH : rangeV;
  return p.svg(head, draw(p, c, area, tones));
}

// ---------- phones: 400 px wide; label above its bars, numbers after them ----------
function phoneRows(p, c, y, tones) {
  const L = 20, R = 380, k = c.series.length, span = c.type === 'range', th = k > 1 ? 18 : 23, vs = k > 1 ? 16.5 : 18.5, ls = 15, pts = c.series[0].points;
  if (wordUnit(c)) { p.text(L, y + 5, c.unit, { size: 12.5, fill: 'ink3', cls: 'axislabel' }); y += 13; }
  const text = (q) => (span ? spanText(c, q) : num(c, q.value, q.approx)), mark = (q) => (q.marker != null ? num(c, q.marker, q.markerApprox) : null), top = (q) => Math.max(q.high ?? q.value ?? 0, q.hi ?? 0, q.marker ?? 0);
  const width = (q) => partsW(text(q), vs) + (mark(q) ? partsW(mark(q), vs * 0.88) + 26 : 0) + 9;
  const all = c.series.flatMap((s) => s.points), lo = Math.min(0, ...numbersOf(c)), xb = Math.min(...all.map((q) => L + ((R - width(q) - L) * (Math.max(...all.map(top)) - lo)) / (top(q) - lo || 1))), hi = Math.max(...all.map(top)), X = (v) => L + ((v - lo) / (hi - lo)) * (xb - L), z = X(0), y0 = y;
  pts.forEach((pt, i) => {
    y = p.lines(L, y + ls, wrap(pt.label, ls, R - L, 4), ls * 1.26, { size: ls, cls: 'axislabel', halo: lo < 0, late: lo < 0 }) + 8;
    c.series.forEach((s, si) => {
      const q = s.points[i], mid = y + th / 2, tone = rowTone(c, q, tones[si]), a = span ? X(q.low) : z, len = Math.max(span ? X(q.high) - a : X(q.value) - z, span ? 6 : 1.5);
      p.bar(a, y, len, th, tone, 'r', span);
      if (q.lo != null) p.interval(X(q.lo), X(q.hi), mid, th);
      if (mark(q)) p.add(`<rect x="${f1(X(q.marker) - 2)}" y="${f1(y - 3)}" width="4" height="${th + 6}" rx="2" fill="${p.t.ink}"/>`);
      const x = Math.max(a + len, q.hi != null ? X(q.hi) : 0) + 8;
      p.value(x, mid + vs * 0.355, text(q), vs, { fill: s.muted ? 'ink2' : 'ink' });
      if (mark(q)) { const mx = x + partsW(text(q), vs) + 10; p.add(`<rect x="${f1(mx)}" y="${f1(mid - 7)}" width="3.5" height="14" rx="1.7" fill="${p.t.ink}"/>`).value(mx + 9, mid + vs * 0.32, mark(q), vs * 0.88, { fill: 'ink2' }); }
      y += th + (si < k - 1 ? 5 : 0);
    });
    y += i < pts.length - 1 ? 14 : 0;
  });
  if (lo < 0) p.line(z, y0 + ls, z, y + 3, 'axis');
  if (span) { // spans do not start at zero: a small scale under the last row shows where zero is
    const [, , n] = niceRange([hi]), step = niceRange([hi])[1] / n;
    y += 14; p.line(z, y, xb, y, 'axis');
    for (let v = 0, last = -99; v <= hi * 1.001; v += step) { const s = tick(+v.toPrecision(12), unitOf(c)), w = tw(s, 12); p.line(X(v), y, X(v), y + 5, 'axis'); if (X(v) - w / 2 > last + 8) { p.text(Math.max(X(v), L + w / 2), y + 19, s, { size: 12, a: 'middle', fill: 'ink3', cls: 'axislabel' }); last = X(v) + w / 2; } }
    y += 20;
  }
  return { y, light: [L + (xb - L) * 0.4, (y0 + y) / 2] };
}
function phoneTimeline(p, c, y, tones) {
  const L = 20, X = logX(L, 366), y0 = y;
  c.series[0].points.forEach((q) => {
    y = p.lines(L, y + 15, wrap(q.label, 15, 360, 2), 19, { size: 15, w: 600, cls: 'axislabel' });
    y = p.lines(L, y + 18, wrap(`First: ${q.start?.text || 'not stated'} · Maximum: ${(q.end?.text || 'not stated').replace(/^(Later|Up|Continues)/, (s) => s.toLowerCase())}`, 13, 360, 2), 17, { size: 13, fill: 'ink2', cls: 'axislabel' }) + 14;
    timeRow(p, q, tones, X, L, 366, y, 10);
    y += 19;
  });
  p.line(L, y, 366, y, 'axis');
  for (const [w, , t] of TICKS) p.line(X(w), y, X(w), y + 5, 'axis').text(Math.max(X(w), L + tw(t, 12) / 2), y + 19, t, { size: 12, a: 'middle', fill: 'ink3', cls: 'axislabel' });
  return { y: y + 20, light: [150, (y0 + y) / 2] };
}
export function renderPhone(c, site) {
  const p = picture(site, 400, 480), head = headOf(c), tones = tonesOf(c), items = legendItems(p, c, tones);
  let y = phoneHead(p, head), res;
  if (items.length) y = legend(p, items, 20, y + 6, 360, 14) + 20;
  if (c.type === 'timeline') res = phoneTimeline(p, c, y, tones);
  else if (c.type === 'forest') res = phoneForest(p, c, y);
  else if (c.type === 'line') res = { light: lines(p, c, { x0: 20, x1: 380, top: y, end: y + 250, small: 0.55 }, tones), y: y + 252 };
  else res = phoneRows(p, c, y, tones);
  return phoneFoot(p, head, site, c.sourceLine, res.y, res.light);
}
