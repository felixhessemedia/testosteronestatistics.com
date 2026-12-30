// Charts of the statistics network: 1200×600 for pages, a second drawing for phones, CSV. Master copy: _network/blocks/chart.mjs,
// the same file in every site (build/lib/chart.mjs); roll out with `node _network/tools/apply-data-polish.mjs all`.
//
// Version 3 (2026-12-23, sleep; owner: "Ja, als Vorlage" for the topic picture, then "poliere auch die restlichen Infografiken
// auf ... Die müssen extrem gut sein, überall" and "ihre Statistiken jeweils mit Bezug auf ihr jeweiliges Thema"). The charts now
// belong to the topic picture of the home page (_network/infographic):
//   - Colours, ground and light come from the accent of the site; bars carry a material of the topic (TEXTURE below: wood for
//     sauna, a measuring tape for weight loss, plates for creatine ...). The material is decoration on the bar, the length of a bar
//     alone shows the value; every bar starts at zero and carries its number.
//   - Up to 5 bars: label above the bar, large numbers. From 6 bars: labels on the left. Larger type everywhere (labels 17 to 24
//     instead of 14, values 20 to 50 instead of 15), text is measured with real letter widths instead of an estimate.
//   - Evidence label (chart.kind) above the title, site mark and address at the bottom right.
//   - Columns that all carry their number need no scale; a scale appears when numbers have to be left out.
//   - Optional lo / hi per row: 95% interval as a line on the bar.
// Version 3.1 (2026-12-30, glutathione; 253 of 1,928 charts of the network had a word unit in 5 to 8 px type on the page):
//   - The unit next to a small number keeps a readable size. From 6 bars a long unit ("participants") stands once above the bars,
//     and not at all when title or subtitle already name it ("Participants per trial"); the same for columns and on phones.
//   - A source that a chart cites twice (two searches of PubMed) is named once.
//   - Lines no longer break inside "250 mg", "24 weeks", "p = 0.03", "vitamin C" or "Ke 2020", and no line starts with "·".
//   - Bars with positive and negative values: the zero line no longer runs through labels above the bars; fifth, seventh and eighth
//     share of a ring stay calm when the accent is matt (all three: testosterone-boosters).
//   - The large faint site mark behind the plot is gone on every site (owner rule of the same day: no type and no drawing on another
//     drawing; switch by teeth-whitening, default by heart-disease). brand.watermark: true in site.config.mjs would bring it back.
// Version 3.2 (2026-12-30, magnesium; owner rule of the same day: type never stands on a line):
//   - A number that would stand on the dashed reference line, or closer than its usual gap, moves beside it; labels above the bars that
//     reach the line interrupt it. Before, the line was only painted over behind the type.
// Version 3.3 (2026-12-30, testosterone; same owner rule): grid lines leave out every number and every text with a halo (p.grid). Before, the
//   line ran up to the letters on both sides and showed between them. Charts without a scale are unchanged. The large
//   last number of a trend moves up or down until the curve is clear of it.
// Version 3.4 (2026-12-30, sleep; same owner rule): the material of a bar fades out before its 95% interval, so the line of the interval stands
//   on plain ground and no star, leaf or plate lies under it. Bars without lo / hi are unchanged.
// Unchanged: data fields, chart types (column | bar | line | donut), exports, 1200×600, note, ref, refLabel, decimals, muted, color.
//
// Rules that came with earlier versions and still hold
//   - Comparison groups in grey (2026-12-15, hint omega-3): a label that starts with control / placebo / untreated / no treatment /
//     without / median / comparison, or whose last part after ":", ",", "·", "|", "–" or "(" starts with one ("Children: placebo").
//     Not: "vs placebo", "placebo-controlled", "untreated hypertension". d.muted: true forces grey, false forces the accent.
//   - chart.ref: dashed reference line, e.g. ref: 1 for ratios (RR, OR, HR), with label chart.refLabel. Numbers stand beside the
//     line, never on it (magnesium 2026-12-30), and carry a halo in the colour of the ground (multivitamin; vitamin-b12 2026-12-22).
//   - chart.decimals: the same number of decimals on every number (0.90 next to 0.27; vitamin-b12), also for the shares of a donut
//     (3, 3, 1 and 1 of 8 are 37.5, 37.5, 12.5 and 12.5%; testosterone-boosters 2026-12-23).
//   - Values under 0.1 keep two significant digits (0.003 g; omega-3 2026-12-23). "$", "€", "£" stand in front of the number
//     (shilajit). Word units follow the number: "1 study" (sauna). Counts keep whole numbers on the axis (testosterone-boosters).
//   - line: x positions proportional to the year when every label is a four-digit year, so gaps stay visible.
//   - Titles and labels are never cut: smaller type or a second line first (sauna 2026-12-16). Source lines that do not fit list whole
//     names plus "and others" (omega-3 2026-12-15); a journal name with a subtitle after " : " keeps its main title.
//   - chartSVGPhone (magnesium 2026-12-23): the 1200 px image is shown about 300 px wide on phones; the phone drawing is 400 px wide
//     and as high as its content. Used through <picture> (build.mjs writes /assets/charts/m/<id>.svg).
import { esc } from './util.mjs';

const SANS = 'Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const BIG = '"Segoe UI Variable Display",Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const n1 = (v) => +(+v).toFixed(1), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- text ----------
// Letter widths in hundredths of the type size (ASCII 32 to 126): the widest of Segoe UI and Arial, regular and bold. Other system fonts
// run a little wider or narrower, hence 2% on top.
const widths = (s) => s.match(/../g).map(Number);
const W4 = widths('2828395959898023333342682840284156565656565656565656282868686856996767727267617872285067569075786778726761726794676761304130685633565952595631595724245024865759595936503657507250505033263368');
const W7 = widths('2833495961898529373746712840284558585858585858585858333371717161987272727467617877325672619679786778726761726799676761374537715633566256625638626128285728926161626242564161568056575039333971');
const tw = (s, px, bold) => { const t = bold ? W7 : W4; let n = 0; for (const c of String(s ?? '')) n += t[c.codePointAt(0) - 32] ?? 62; return (n * px * 1.02) / 100; };
const cut = (s, px, max, bold) => { s = String(s ?? ''); if (tw(s, px, bold) <= max) return s; while (s && tw(s + '…', px, bold) > max) s = s.slice(0, -1); return s.replace(/[\s,;:·-]+$/, '') + '…'; };
// Words that belong together: number and unit, a comparison sign and its sides, "vitamin C", name and year, "·" and the word before it.
const TIED = /^(?:%|[kmµn]?g|mcg|[mµn]?mol|m?L|dL|IU|kcal|[cmµn]m|h|min|lb|oz|(?:hour|day|week|month|year|adult|patient|participant|trial)s?|studies|people|women|men|children|January|February|March|April|May|June|July|August|September|October|November|December)(?![\p{L}\p{N}])/u;
const tie = (words) => words.reduce((out, x) => {
  const last = out.length - 1, q = last < 0 ? '' : out[last].split(' ').pop();
  if (q && (x === '·' || (/^[(~≈]?\d[\d.,]*$/.test(q) && !/[.,]$/.test(q) && TIED.test(x)) || /^[=<>≤≥]$/.test(x) || /^[=<>≤≥]$/.test(q) || (/^\(?vitamin$/i.test(q) && /^[A-Z]\d{0,2}(?![\p{L}\p{N}])/u.test(x)) || (/^\p{Lu}[\p{L}'’-]+$/u.test(q) && /^(?:19|20)\d\d[,.;:)]*$/.test(x)))) out[last] += ' ' + x; else out.push(x);
  return out;
}, []);
// Lines of about equal length; at most `lines` lines, the last one is cut with "…" when even that is not enough.
function wrap(s, px, max, lines = 2, bold) {
  const single = String(s ?? '').split(/\s+/).filter(Boolean), tied = tie(single);
  let words = tied; const lay = (m) => { const out = []; let cur = ''; for (const w of words) { const n = cur ? cur + ' ' + w : w; if (!cur || tw(n, px, bold) <= m) cur = n; else { out.push(cur); cur = w; } } return cur ? [...out, cur] : out; };
  let all = lay(max);
  if (tied.length < single.length) { words = single; const free = lay(max); if (free.length < all.length || all.some((x) => tw(x, px, bold) > max)) all = free; else words = tied; } // no extra line and no smaller type for it
  if (all.length > lines) return [...all.slice(0, lines - 1), cut(all.slice(lines - 1).join(' '), px, max, bold)];
  if (all.length < 2) return all;
  let lo = max * 0.45, hi = max;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2, l = lay(m); if (l.length <= all.length && l.every((x) => tw(x, px, bold) <= max)) hi = m; else lo = m; }
  return lay(hi);
}
const fits = (s, px, max, lines, bold) => { const l = wrap(s, px, max, lines, bold); return !l.some((x) => x.endsWith('…') && !String(s).endsWith('…')) && l.every((x) => tw(x, px, bold) <= max); };
// Source lines that do not fit: whole source names plus "and others" instead of a cut inside a name; a repeated name is listed once.
// Splits only at ", " outside brackets before a capital or digit, so "Prostaglandins, leukotrienes, and essential fatty acids" stays whole.
function fitSources(s, px, max, site) {
  s = String(s ?? '');
  const m = s.match(/^((?:Sources?|Quellen?):\s*)([\s\S]+)$/);
  if (!m) return tw(s, px) <= max ? s : cut(s, px, max);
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
  const names = [...new Set(items)];
  if (names.length === items.length && tw(s, px) <= max) return s;
  const more = /^de/i.test((site && site.lang) || '') ? ' und weitere' : ' and others';
  if (names.length < 2) { const main = m[1] + m[2].split(' : ')[0].trim(); return tw(main, px) <= max ? main : cut(s, px, max); }
  const all = m[1] + names.join(', ');
  if (tw(all, px) <= max) return all;
  // Keep the order, skip a name that no longer fits and try the next ones, so a single long name does not end the list.
  const picked = [];
  for (const n of names) if (tw(m[1] + [...picked, n].join(', ') + more, px) <= max) picked.push(n);
  return picked.length ? m[1] + picked.join(', ') + more : cut(m[1] + names[0], px, max - tw(more, px)) + more;
}

// ---------- numbers ----------
const currency = (u) => { const m = typeof u === 'string' && u.match(/^([$€£])\s*(.*)$/); return m ? { sym: m[1], rest: m[2] } : null; };
// "1 study", "1 record": a plural word unit after exactly one (units of letters, spaces and hyphens, no rate such as "per day").
const one = (u) => (/^[A-Za-z][A-Za-z -]*[a-z]s$/.test(u) && !/\bper\b/.test(u) && !/(ss|us|is)$/.test(u) ? (/ies$/.test(u) ? u.slice(0, -3) + 'y' : u.slice(0, -1)) : u);
// A value as number and unit: { n: '-1,250', u: 'mg' }; the unit is set smaller. bare: without a word unit (it stands once at the top).
function parts(v, unit, dec, bare) {
  if (v == null) return { n: '[ ]', u: '' };
  unit = String(unit || '').trim();
  const c = currency(unit), a = Math.abs(v);
  let s = a >= 1000 ? Math.round(a).toLocaleString('en-US') : Number.isInteger(dec) ? a.toFixed(dec) : String(a < 0.1 ? +a.toPrecision(2) : +a.toFixed(2));
  if (c) s = c.sym + s.replace(/^\d+\.\d$/, (x) => x + '0');
  return { n: (v < 0 && /[1-9]/.test(s) ? '−' : '') + s, u: c ? (bare ? '' : c.rest) : unit === '%' ? '%' : bare ? '' : a === 1 ? one(unit) : unit };
}
const plain = (v, unit, dec) => { const p = parts(v, unit, dec); return p.n + (p.u === '%' ? '%' : p.u ? ' ' + p.u : ''); };
const UNIT = 0.62; // size of the unit next to its number
let unitMin = 14; // smallest unit type: 14 of 1200 is 9 px on the page, 11.5 of 400 is 10 px on a phone (set by picture)
const unitPx = (px, u) => (u === '%' ? px * UNIT : Math.max(px * UNIT, Math.min(px * 0.86, unitMin)));
const partsW = (p, px) => tw(p.n, px, true) + (p.u ? tw(p.u, unitPx(px, p.u), true) + (p.u === '%' ? px * 0.03 : px * 0.2) : 0);
// Does the title or subtitle name the unit as what is counted or measured ("Participants per trial", "..., in mg", "Number of studies")?
// Not when a number stands before it ("after 30 days"), because then it is not the unit of the bars.
const told = (chart, u) => !!u && [chart.title, chart.subtitle].some((s) => new RegExp(`(?:^|[·,:(]\\s?|\\b(?:in|of)\\s${/^per /.test(u) ? '|\\s' : ''})${u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(String(s ?? '')));
// The unit without its currency sign: "per month" of "$ per month"; empty for % and for a plain currency.
const wordOf = (unit) => { const c = currency(unit); return c ? c.rest : unit === '%' ? '' : String(unit || '').trim(); };
// Axis ticks: compact numbers with symbol units only (%, $, °C …); word units stand once above the axis.
const symbolUnit = (u) => u && u.length <= 3 && !/^[a-z]{2,}$/i.test(u);
const tick = (v, unit) => {
  const a = Math.abs(v), c = currency(unit), sign = v < 0 ? '−' : '';
  const n = a >= 1e9 ? `${+(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${+(a / 1e6).toFixed(1)}M` : a >= 1e4 ? `${+(a / 1e3).toFixed(0)}k` : a >= 1000 ? Math.round(a).toLocaleString('en-US') : String(+a.toFixed(3));
  return sign + (c ? c.sym + n.replace(/^\d+\.\d$/, (x) => x + '0') : unit === '%' ? `${n}%` : symbolUnit(unit) ? `${n} ${unit}` : n);
};
// About 5 ticks with a 1/2/5 step; whole numbers for counts. [lo, hi, ticks]; lo is 0 unless a value is below zero.
const niceStep = (r) => { const p = Math.pow(10, Math.floor(Math.log10(r || 1))), n = r / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const range = (vals) => { const mn = Math.min(0, ...vals), mx = Math.max(0, ...vals), whole = vals.every(Number.isInteger), step = Math.max(whole ? 1 : 0, niceStep((mx - mn || 1) / 5)), lo = Math.floor(mn / step) * step || 0, hi = Math.ceil(mx / step) * step || (mn < 0 ? 0 : step); return [lo, hi, Math.round((hi - lo) / step)]; };
const shareOf = (s, dec) => `${s.toFixed(Number.isInteger(dec) ? dec : s < 10 ? 1 : 0)}%`;

const MUTED_TERM = '(?:control|controls|placebo|untreated|no treatment|without|median|comparison)\\b(?!-)';
const MUTED_START = new RegExp('^\\s*' + MUTED_TERM, 'i'), MUTED_LAST = new RegExp('[:,·|–—(]\\s*' + MUTED_TERM + '[^:,·|–—(]*$', 'i');
const isMuted = (d) => d.muted ?? (MUTED_START.test(String(d.label)) || MUTED_LAST.test(String(d.label)));

// ---------- colour: everything from the accent (OKLCH, so steps look even in every hue; same theme as the topic picture) ----------
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function toLch(hex) {
  const [r, g, b] = rgb(hex).map((v) => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function lch(L, C, H) {
  for (let c = C; ; c = Math.max(0, c - 0.004)) {
    const a = c * Math.cos((H * Math.PI) / 180), b = c * Math.sin((H * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const v = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c === 0 || v.every((x) => x >= -0.0005 && x <= 1.0005)) return '#' + v.map((x) => Math.round(clamp(gam(clamp(x, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  }
}
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const themes = new Map();
function theme(accent) {
  if (!/^#[0-9a-f]{6}$/i.test(accent || '')) accent = '#36e1ff';
  if (themes.has(accent)) return themes.get(accent);
  const [L, C0, H] = toLch(accent), C = Math.min(C0, 0.17), g = Math.min(C, 0.15) * 0.85, k = Math.min(C, 0.1);
  const t = {
    accent, L, bg0: lch(0.145, g * 0.26, H), bg1: lch(0.215, g * 0.4, H), ink: '#f7f9ff', ink2: lch(0.87, k * 0.24, H), ink3: lch(0.74, k * 0.3, H),
    hi: L < 0.72 ? lch(0.76, C * 0.92, H) : accent, line: lch(0.42, g * 0.42, H), grid: lch(0.31, g * 0.42, H), dim: lch(clamp(L - 0.1, 0.5, 0.72), C * 0.86, H), grey: lch(0.62, 0.018, H),
  };
  // Shares: neighbours differ in lightness, so they stay apart in every kind of colour vision; the legend names each one.
  const calm = (c) => Math.min(c, Math.max(C, 0.06)); // no colour stronger than a matt accent
  t.shares = [accent, lch(0.5, C * 0.75, H), lch(0.93, C * 0.28, H), lch(0.63, 0.03, H), lch(0.78, calm(0.13), (H + 150) % 360), lch(0.36, 0.045, H), lch(0.7, calm(0.13), (H + 210) % 360), lch(0.86, calm(0.1), (H + 90) % 360)];
  themes.set(accent, t);
  return t;
}

// ---------- material of the topic ----------
// One tile per material, drawn for a bar 100 units thick that runs to the right; it is scaled to the thickness of the bars and turned
// for columns. Dark strokes show on light accents, white ones on dark accents. [length of the tile, drawing]
const st = (d, w, o, c = '#000') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fl = (d, o, c = '#000') => `<path d="${d}" fill="${c}" fill-opacity="${o}"/>`;
const ci = (x, y, r, o, c = '#fff', ring = 0) => `<circle cx="${x}" cy="${y}" r="${r}" ${ring ? `fill="none" stroke="${c}" stroke-width="${ring}" stroke-opacity="${o}"` : `fill="${c}" fill-opacity="${o}"`}/>`;
const again = (w, s) => [-w, 0, w].map((x) => `<g transform="translate(${x} 0)">${s}</g>`).join(''); // for drawings that cross the edge of the tile
const W = '#fff';
const TEXTURE = {
  wood: [420, st('M0 17C60 9 130 25 210 16S350 9 420 17M0 38C90 48 150 28 240 40S370 45 420 38M0 63C70 55 190 73 280 61S380 57 420 63M0 85C110 93 200 78 300 87S400 83 420 85', 3, 0.26) + st('M112 51C124 40 156 40 168 51C156 62 124 62 112 51M130 51C136 46 146 46 152 51', 3, 0.3) + st('M2 0V100', 5, 0.42) + st('M7 0V100', 2, 0.3, W)],
  night: [380, [[30, 28, 3.4, 0.9], [84, 72, 2.4, 0.7], [138, 20, 2.2, 0.8], [252, 82, 2.5, 0.65], [298, 30, 3, 0.9], [346, 62, 2.2, 0.75], [110, 48, 1.7, 0.5], [226, 26, 1.7, 0.55]].map((s) => ci(...s)).join('') + fl('M194 40L198 53L211 57L198 61L194 74L190 61L177 57L190 53Z', 0.9, W)],
  plates: [46, st('M1 0V100M47 0V100', 6, 0.42) + st('M10 7V93', 5, 0.34, W) + st('M37 5V95', 7, 0.13)],
  tape: [100, st('M2 0V48', 4.5, 0.55) + st('M22 0V26M42 0V26M62 0V26M82 0V26', 3.4, 0.42) + st('M0 90H100', 3, 0.2)],
  pen: [100, st('M2 100V56', 4.5, 0.5) + st('M22 100V76M42 100V76M62 100V76M82 100V76', 3.4, 0.38) + st('M0 26H100', 12, 0.24, W)],
  pulse: [300, st('M0 60H84L98 46L112 60H124L138 82L156 14L174 86L188 60H206Q222 40 238 60H300', 6, 0.62, W)],
  waves2: [200, st('M0 50C14 6 26 6 40 50S66 94 80 50S106 18 120 50S146 76 160 50S186 28 200 50', 5.5, 0.4) + st('M0 58C14 14 26 14 40 58S66 102 80 58S106 26 120 58S146 84 160 58S186 36 200 58', 3, 0.28, W)],
  strands: [460, st('M0 12C120 2 240 24 460 12M0 45C150 57 280 33 460 45M0 76C100 66 300 88 460 76', 3.4, 0.32) + st('M0 28C130 40 260 18 460 28M0 61C160 49 270 73 460 61M0 90C120 98 320 82 460 90', 3, 0.28, W)],
  rope: [58, again(58, st('M-16 108C10 84 32 44 70 -8', 5.5, 0.38) + st('M-3 108C23 84 45 44 83 -8', 4.5, 0.32, W))],
  quilt: [100, st('M0 0L100 100M100 0L0 100', 3.6, 0.24) + st('M0 6L94 100M100 6L6 100', 2.4, 0.2, W) + [[50, 50], [0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => ci(x, y, 6.5, 0.32, '#000')).join('')],
  teeth: [82, st('M1 0V100M83 0V100', 5, 0.26) + st('M10 97Q42 88 74 97', 4, 0.16) + st('M22 20C17 40 17 56 22 74', 9, 0.6, W)],
  mesh: [100, st('M0 0L50 50L100 0M0 100L50 50L100 100M50 0V100M0 50H100', 3, 0.28) + [[50, 50], [0, 50], [100, 50], [50, 0], [50, 100]].map(([x, y]) => ci(x, y, 5.5, 0.6, W)).join('')],
  led: [50, ci(25, 27, 15, 0.26) + ci(25, 27, 6.5, 0.85) + ci(25, 73, 15, 0.26) + ci(25, 73, 6.5, 0.85)],
  rods: [230, st('M24 32L58 22M98 66L126 80M150 26L180 42M30 80L58 86M200 76L210 56M102 20L116 26', 16, 0.2) + st('M24 30L58 20M98 64L126 78M150 24L180 40M30 78L58 84M200 74L210 54M102 18L116 24', 13, 0.42, W)],
  scales: [80, st('M0 -4A40 34 0 0 0 80 -4M-40 30A40 34 0 0 0 40 30A40 34 0 0 0 120 30M0 64A40 34 0 0 0 80 64M-40 98A40 34 0 0 0 40 98', 4.2, 0.3) + st('M0 4A40 34 0 0 0 80 4M-40 38A40 34 0 0 0 40 38A40 34 0 0 0 120 38M0 72A40 34 0 0 0 80 72', 2.4, 0.26, W)],
  rays: [104, fl('M0 100L36 0H62L26 100Z', 0.3, W) + fl('M58 100L94 0H101L65 100Z', 0.3, W)],
  cells: [172, [[30, 32], [96, 66], [146, 26], [54, 96], [122, 116]].map(([x, y]) => ci(x, y, 24, 0.13, '#000') + ci(x, y, 24, 0.4, W, 3) + ci(x, y, 10, 0.2, '#000')).join('') + ci(122, -4, 24, 0.13, '#000') + ci(54, 116, 2, 0)],
  drops: [118, fl('M32 20C38 32 48 38 48 50A16 16 0 0 1 16 50C16 38 26 32 32 20ZM90 44C96 56 106 62 106 74A16 16 0 0 1 74 74C74 62 84 56 90 44Z', 0.36, W) + ci(88, 18, 5, 0.3) + ci(28, 86, 5, 0.3)],
  crystal: [120, st('M0 50L30 8H90L120 50L90 92H30ZM30 8L60 50L30 92M90 8L60 50L90 92M0 50H120', 3, 0.3) + fl('M30 8H90L60 50ZM0 50L30 92L60 50Z', 0.2, W)],
  spangle: [260, fl('M0 0H70L50 46L0 60ZM128 40L228 52L210 100H160Z', 0.24, W) + fl('M70 0H150L128 40L50 46ZM0 60L50 46L84 100H0Z', 0.09) + fl('M50 46L128 40L160 100H84Z', 0.12, W) + fl('M260 0V100H210L228 52Z', 0.16) + st('M70 0L50 46L0 60M50 46L128 40L150 0M50 46L84 100M128 40L160 100M128 40L228 52L260 0M228 52L210 100M228 52L260 60', 2, 0.34, W)],
  hexa: [174, st('M0 50H20L35 24H65L80 50L65 76H35L20 50M80 50H107L122 24H152L167 50L152 76H122L107 50M167 50H174M35 24L26 6M152 76L162 96', 4, 0.42) + st('M42 32H59M128 68H146', 3, 0.42)],
  leaf: [168, fl('M10 70C18 34 52 20 88 24C84 58 54 82 10 70ZM96 46C112 22 140 18 162 32C146 54 122 62 96 46Z', 0.2) + st('M10 70C36 58 58 44 88 24M34 58L36 42M52 48L56 32M44 53L58 58M96 46C118 42 140 38 162 32M118 42L122 30M124 41L134 48', 3, 0.42, W)],
  rings: [74, again(74, st('M20 -4C48 28 48 72 20 104', 4.4, 0.34) + st('M28 -4C56 28 56 72 28 104', 3, 0.34, W))],
  coil: [92, st('M0 14C23 14 23 86 46 86S69 14 92 14', 6, 0.26) + st('M0 86C23 86 23 14 46 14S69 86 92 86', 13, 0.2) + st('M0 84C23 84 23 12 46 12S69 84 92 84', 9, 0.62, W)],
  waves: [170, st('M0 24Q42 4 85 24T170 24M0 54Q42 34 85 54T170 54M0 84Q42 64 85 84T170 84', 4.2, 0.3) + st('M0 33Q42 13 85 33T170 33M0 63Q42 43 85 63T170 63', 3, 0.3, W)],
  berries: [104, [[26, 28], [78, 30], [52, 72], [0, 74], [104, 74]].map(([x, y]) => ci(x, y, 22, 0.24, '#000') + ci(x - 7, y - 7, 5.5, 0.62)).join('')],
  bubbles: [200, [[24, 70, 11], [62, 30, 7], [96, 78, 6], [118, 40, 13], [160, 68, 8], [182, 24, 6]].map(([x, y, r]) => ci(x, y, r, 0.5, W, 3) + ci(x, y, r, 0.12, '#000')).join('')],
  strata: [340, fl('M0 20C60 10 120 32 200 20S300 12 340 20V40C300 32 250 46 180 40S60 28 0 40ZM0 66C70 74 140 56 220 66S310 72 340 66V80C290 88 200 74 120 84S40 76 0 80Z', 0.24) + st('M0 53C80 45 150 63 230 52S320 48 340 53M0 92C80 98 200 88 340 92', 3, 0.26, W)],
  beans: [150, [[36, 34, -32], [112, 66, 24]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="30" ry="20" fill="#000" fill-opacity=".26"/>${st(`M${x - 27} ${y + 2}C${x - 10} ${y - 10} ${x + 8} ${y + 12} ${x + 27} ${y - 2}`, 4, 0.5, W)}</g>`).join('')],
  helix: [150, st('M18 34V66M38 47V53M57 34V66M75 22V78M93 34V66M112 47V53M132 34V66', 4, 0.3) + st('M0 80C38 80 37 20 75 20S112 80 150 80', 7, 0.3) + st('M0 20C38 20 37 80 75 80S112 20 150 20', 7, 0.6, W)],
  cristae: [88, st('M14 104V42A13 13 0 0 1 40 42V104M58 -4V58A13 13 0 0 0 84 58V-4', 7, 0.18) + st('M12 104V40A13 13 0 0 1 38 40V104M56 -4V56A13 13 0 0 0 82 56V-4', 5, 0.5, W)],
  net: [230, st('M20 28L80 66L132 20L188 60L230 28M80 66L62 104M132 20L142 -4M188 60L172 104M20 28L0 28', 3.4, 0.36) + [[20, 28, 7], [80, 66, 9], [132, 20, 7], [188, 60, 9]].map(([x, y, r]) => ci(x, y, r, 0.8)).join('')],
  grain: [130, [[12, 20], [30, 62], [44, 14], [58, 84], [70, 40], [86, 70], [98, 18], [112, 48], [124, 88], [22, 90], [50, 52], [80, 8], [106, 78]].map(([x, y], i) => ci(x, y, 3 + (i % 3) * 0.9, i % 2 ? 0.5 : 0.24, i % 2 ? W : '#000')).join('')],
  lobules: [57.74, st('M0 -8.3L28.87 8.3V41.7L0 58.3M57.74 -8.3L28.87 8.3M57.74 58.3L28.87 41.7M0 58.3V91.7L28.87 108M57.74 58.3V91.7L28.87 108M0 -8.3V-20', 4, 0.34) + st('M0 10V16M0 34V40M10 25H16M42 25H48M28.87 60V66M28.87 84V90M14 75H20M38 75H44', 3, 0.3, W) + [[0, 25], [57.74, 25], [28.87, 75]].map(([x, y]) => ci(x, y, 5.5, 0.7)).join('')],
  pills: [196, `<g transform="rotate(-24 50 38)"><path d="M50 25H34A13 13 0 0 0 34 51H50Z" fill="#fff" fill-opacity=".52"/><path d="M50 25H66A13 13 0 0 1 66 51H50Z" fill="#000" fill-opacity=".24"/></g><g transform="rotate(28 158 62)"><path d="M158 50H145A12 12 0 0 0 145 74H158Z" fill="#000" fill-opacity=".24"/><path d="M158 50H171A12 12 0 0 1 171 74H158Z" fill="#fff" fill-opacity=".52"/></g>` + ci(104, 68, 16, 0.4) + st('M95 77L113 59', 3, 0.3) + ci(112, 20, 8, 0.24, '#000') + ci(22, 82, 9, 0.24, '#000') + ci(72, 88, 5, 0.4) + ci(190, 22, 7, 0.4)],
  cuticle: [104, st('M20 -4C34 14 12 28 25 44S14 70 28 84S22 98 26 106M54 -4C42 16 64 26 53 46S66 68 54 82S60 98 56 106M84 -4C98 12 76 30 90 48S78 70 92 86S86 98 90 106', 4.4, 0.32) + st('M27 -4C41 14 19 28 32 44S21 70 35 84S29 98 33 106M61 -4C49 16 71 26 60 46S73 68 61 82S67 98 63 106M91 -4C105 12 83 30 97 48S85 70 99 86S93 98 97 106', 3, 0.32, W)],
  roots: [300, st('M0 46C60 38 120 58 180 48S270 42 300 46', 8, 0.28) + st('M34 43C50 28 66 24 92 12M86 48C104 66 122 72 146 88M150 51C168 34 188 30 214 16M212 46C228 62 246 68 272 84M62 32L70 14M118 71L112 88M184 32L196 40M244 66L246 88', 3.8, 0.28) + st('M0 42C60 34 120 54 180 44S270 38 300 42M36 39C52 25 68 21 92 9M88 44C106 62 124 68 148 84M152 47C170 31 190 27 214 13M214 42C230 58 248 64 274 80', 2.4, 0.36, W)],
  barberry: [150, st('M0 14C40 4 104 24 150 14', 4, 0.34) + st('M22 11C24 20 24 26 24 32M58 13C58 26 60 36 60 44M96 17C96 24 95 28 95 32M130 16C131 28 132 38 132 46', 3, 0.34) + [[24, 50], [60, 63], [95, 50], [132, 65]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11.5" ry="19" fill="#000" fill-opacity=".22"/><ellipse cx="${x - 4}" cy="${y - 6}" rx="3" ry="7" fill="#fff" fill-opacity=".6"/>`).join('')],
  volt: [104, fl('M56 6L24 54H48L38 94L78 42H54L64 6Z', 0.3)],
  knurl: [44, st('M0 0L44 100M44 0L0 100M22 0L44 50M0 50L22 100M22 0L0 50M44 50L22 100', 3.4, 0.32) + st('M4 0L48 100M26 0L48 50', 2, 0.2, W)],
};
// First part of the site name (brand.word) -> material; brand.texture in site.config.mjs overrides it, 'none' gives plain bars.
const TOPIC = { acv: 'bubbles', ashwagandha: 'roots', berberine: 'barberry', biotin: 'cuticle', caffeine: 'beans', collagen: 'rope', coq10: 'cristae', creatine: 'plates', elderberry: 'berries', ginger: 'rings', glp1: 'pen', glutathione: 'hexa', hairgrowth: 'strands', heartdisease: 'pulse', 'l-theanine': 'leaf', livergutjoint: 'lobules', looksmaxxing: 'mesh', magnesium: 'crystal', mentalhealth: 'waves2', multivitamin: 'pills', nmn: 'helix', nootropics: 'net', omega3: 'scales', preworkout: 'volt', probiotics: 'rods', proteinpowder: 'grain', redlight: 'led', sauna: 'wood', seamoss: 'waves', shilajit: 'strata', sleep: 'night', sleepproducts: 'quilt', spirulina: 'coil', teethwhitening: 'teeth', testbooster: 'knurl', testosterone: 'drops', vitaminb12: 'cells', vitamind: 'rays', weightloss: 'tape', zinc: 'spangle' };
// Motifs with an up and a down stay upright in columns (their tile is as wide as the column); all others run along the bar.
const UPRIGHT = new Set(['drops', 'leaf', 'barberry', 'volt', 'beans', 'pills']);
const textureOf = (site) => site.brand.texture || TOPIC[(site.brand.word || [])[0]] || 'none';

// ---------- picture: collects markup, knows theme, material and type ----------
const RULES = '\u0001'; // place of the grid lines in the markup until svg() draws them
function picture(site, w, h) {
  const t = theme(site.brand.accent), tex = textureOf(site);
  unitMin = w > 600 ? 14 : 11.5;
  const p = {
    t, w, h, body: '', late: '', defs: '', used: new Set(), tex, rules: [], type: [],
    add(...x) { p.body += x.join(''); return p; },
    // o: size, w (weight), fill, a (anchor), cls, halo, ls, big (display cut)
    text(x, y, s, o = {}) {
      const { size = 18, w: wt = 400, fill = 'ink', a, cls = '', halo, ls, raw, late } = o;
      const out = `<text x="${n1(x)}" y="${n1(y)}" class="${fill}${cls ? ' ' + cls : ''}${o.big ? ' big' : ''}${halo ? ' halo' : ''}" font-size="${n1(size)}"${wt !== 400 ? ` font-weight="${wt}"` : ''}${a ? ` text-anchor="${a}"` : ''}${ls ? ` letter-spacing="${ls}"` : ''}>${raw ? s : esc(s)}</text>`;
      if (late) p.late += out; else p.body += out;
      if (halo && !raw) p.keep(x, y, tw(s, size, wt >= 600), size, a);
      return p;
    },
    lines(x, y, ls, lh, o) { ls.forEach((s, i) => p.text(x, y + i * lh, s, o)); return y + (ls.length - 1) * lh; },
    // Number with a smaller unit.
    value(x, y, q, size, o = {}) {
      const u = q.u ? `<tspan font-size="${n1(unitPx(size, q.u))}" dx="${n1(q.u === '%' ? size * 0.03 : size * 0.2)}">${esc(q.u)}</tspan>` : '';
      p.keep(x, y, partsW(q, size), size, o.a);
      return p.text(x, y, esc(q.n) + u, { size, w: 700, big: true, cls: 'valuelabel', raw: true, ...o });
    },
    line(x1, y1, x2, y2, cls, extra = '') { return p.add(`<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" class="${cls}"${extra}/>`); },
    // Grid line: noted here, drawn by svg() where the first one was noted, in pieces that leave out the type (keep) with some air around it.
    grid(...l) { if (!p.rules.length) p.body += RULES; p.rules.push(l); return p; },
    keep(x, y, wide, size, a) { const l = a === 'middle' ? x - wide / 2 : a === 'end' ? x - wide : x; p.type.push([l, y - size * 0.76, l + wide, y + size * 0.08]); },
    pieces([x1, y1, x2, y2]) {
      const air = w > 600 ? 7 : 5, flat = y1 === y2, at = flat ? y1 : x1, [from, to] = flat ? [x1, x2] : [y1, y2], i = flat ? 0 : 1, j = 1 - i, out = [];
      const holes = p.type.filter((b) => at > b[j] - air && at < b[j + 2] + air).map((b) => [b[i] - air, b[i + 2] + air]).sort((m, n) => m[0] - n[0]);
      let a = from;
      for (const [m, n] of [...holes, [to, to]]) { if (m - a > air * 2 || (a === from && m >= to)) out.push([a, Math.min(m, to)]); a = Math.max(a, n); }
      return out.map(([m, n]) => `<line x1="${n1(flat ? m : at)}" y1="${n1(flat ? at : m)}" x2="${n1(flat ? n : at)}" y2="${n1(flat ? at : n)}" class="grid"/>`).join('');
    },
    // Bar from the zero line at (x, y), `len` long, `th` thick. dir: r | l | u | d; x, y: corner at the zero line with the smaller coordinates.
    // tone: a (accent), p (largest value), m (comparison), or a colour as #rrggbb. both: rounded at both ends (a span that does not start at zero).
    // quiet: distance from the zero line at which the interval starts; the material ends before it.
    bar(x, y, len, th, tone = 'a', dir = 'r', both = false, quiet = null) {
      len = Math.max(len, 1.5);
      const r = Math.min(th * 0.24, 13, len / 2), d = `M${both ? n1(r) : 0} 0H${n1(len - r)}Q${n1(len)} 0 ${n1(len)} ${n1(r)}V${n1(th - r)}Q${n1(len)} ${n1(th)} ${n1(len - r)} ${n1(th)}${both ? `H${n1(r)}Q0 ${n1(th)} 0 ${n1(th - r)}V${n1(r)}Q0 0 ${n1(r)} 0Z` : 'H0Z'}`;
      const tr = dir === 'r' ? `translate(${n1(x)} ${n1(y)})` : dir === 'l' ? `translate(${n1(x)} ${n1(y)}) scale(-1 1)` : dir === 'u' ? `translate(${n1(x)} ${n1(y)}) rotate(-90)` : `translate(${n1(x + th)} ${n1(y)}) rotate(90)`;
      const base = `url(#${tone[0] === '#' ? 'c' + tone.slice(1) : tone})`;
      p.used.add(tone);
      let over = '';
      if (th >= 9) {
        if (TEXTURE[tex]) { const up = UPRIGHT.has(tex) && 'ud'.includes(dir); p[up ? 'upright' : 'texture'] = Math.max(p[up ? 'upright' : 'texture'] || 0, th); const k = w > 600 ? 1 : 0.6, end = quiet == null ? len : quiet - 12 * k; if (end >= len || end > 14 * k) over = `<path d="${d}" fill="url(#${up ? 'y' : 'x'})"${tone === 'm' ? ' opacity=".6"' : ''}${end < len ? ` mask="url(#${p.fade(end, 34 * k, th)})"` : ''}/>`; }
        if (len > r * 2 + 8) over += `<rect x="${n1(Math.max(3, r * 0.5))}" y="${n1(th * 0.1)}" width="${n1(len - r - Math.max(3, r * 0.5))}" height="${n1(Math.max(1.4, th * 0.09))}" rx="${n1(Math.max(0.7, th * 0.045))}" fill="#fff" fill-opacity=".34"/>`;
      }
      const glow = tone === 'p' && len > 6 ? `<path d="${d}" fill="${t.accent}" fill-opacity=".5" filter="url(#g)"/>` : '';
      if (glow) p.used.add('glow');
      return p.add(`<g transform="${tr}">${glow}<path d="${d}" fill="${base}"/>${over}</g>`);
    },
    // Mask that lets the material of a bar run out over `soft` before `end`.
    fade(end, soft, th) {
      const id = 'f' + (p.fades = (p.fades || 0) + 1);
      p.defs += `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${n1(Math.max(0, end - soft))}" y1="0" x2="${n1(end)}" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${n1(end)}" height="${n1(th)}"><path d="M0 0H${n1(end)}V${n1(th)}H0Z" fill="url(#${id}g)"/></mask>`;
      return id;
    },
    // 95% interval as a line with end marks across the bar (optional lo / hi of a row).
    interval(a, b, mid, th, vertical) {
      const c = Math.min(th * 0.22, 9), seg = vertical ? `M${n1(mid)} ${n1(a)}V${n1(b)}M${n1(mid - c)} ${n1(a)}H${n1(mid + c)}M${n1(mid - c)} ${n1(b)}H${n1(mid + c)}` : `M${n1(a)} ${n1(mid)}H${n1(b)}M${n1(a)} ${n1(mid - c)}V${n1(mid + c)}M${n1(b)} ${n1(mid - c)}V${n1(mid + c)}`;
      return p.add(`<path d="${seg}" fill="none" stroke="${t.bg0}" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="${seg}" fill="none" stroke="${t.ink}" stroke-width="2.6" stroke-linecap="round"/>`);
    },
    // Site mark and address, right-aligned.
    brand(x, y, fs) {
      const real = !!site.domain && !/\.(example|invalid|test|localhost|vercel\.app)$|domain-offen/i.test(site.domain), first = real ? site.domain.replace(/\..*$/, '') : site.brand.name || site.domain || '', at = first.search(/stat/i), tld = real ? site.domain.replace(/^[^.]+/, '') : '';
      const a = at > 0 ? first.slice(0, at) : first, b = at > 0 ? first.slice(at) : '', width = tw(first, fs, true) + tw(tld, fs), m = fs * 1.35;
      if (site.brand.markPath) p.add(`<g transform="translate(${n1(x - width - m - fs * 0.45)} ${n1(y - m * 0.79)}) scale(${(m / 32).toFixed(3)})" fill="none" stroke="${t.hi}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${site.brand.markPath}</g>`);
      p.text(x, y, `<tspan font-weight="700">${esc(a)}</tspan>${b ? `<tspan font-weight="700" fill="${t.hi}">${esc(b)}</tspan>` : ''}${tld ? `<tspan fill="${t.ink3}">${esc(tld)}</tspan>` : ''}`, { size: fs, a: 'end', cls: 'footer', raw: true });
      return width + m + fs * 0.45;
    },
    svg(chart, light) {
      const { accent, bg0, bg1 } = t, h = p.h, G = (id, s) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${s.map(([o, c, q]) => `<stop offset="${o}" stop-color="${c}"${q != null ? ` stop-opacity="${q}"` : ''}/>`).join('')}</linearGradient>`;
      const body3 = (c) => [[0, mix(c, '#ffffff', 0.26)], [0.42, c], [1, mix(c, '#000000', 0.3)]], u = p.used;
      let d = G('bg', [[0, bg1], [1, bg0]]) + `<radialGradient id="lt"><stop offset="0" stop-color="${accent}" stop-opacity=".2"/><stop offset=".5" stop-color="${accent}" stop-opacity=".07"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>`;
      if (u.has('a')) d += G('a', body3(mix(accent, bg1, 0.16)));
      if (u.has('p')) d += G('p', body3(accent));
      if (u.has('m')) d += G('m', body3(t.grey));
      for (const c of u) if (c[0] === '#') d += G('c' + c.slice(1), body3(c));
      if (u.has('area')) d += G('ar', [[0, accent, 0.5], [1, accent, 0.03]]);
      if (u.has('glow')) d += `<filter id="g" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${w > 600 ? 11 : 6}"/></filter>`;
      if (p.texture && TEXTURE[tex]) { const k = p.texture / 100; d += `<pattern id="x" patternUnits="userSpaceOnUse" width="${n1(TEXTURE[tex][0] * k)}" height="${n1(p.texture)}"><g transform="scale(${k.toFixed(4)})">${TEXTURE[tex][1]}</g></pattern>`; }
      if (p.upright) { const [len, art] = TEXTURE[tex], k = p.upright / len; d += `<pattern id="y" patternUnits="userSpaceOnUse" width="${n1(100 * k)}" height="${n1(p.upright)}"><g transform="scale(${k.toFixed(4)}) matrix(0 1 -1 0 100 0)">${art}</g></pattern>`; }
      const s = w > 600 ? 480 : 330, mk = site.brand.markPath && site.brand.watermark === true ? `<g transform="translate(${n1(w - s * 0.92)} ${n1(w > 600 ? h * 0.08 : h * 0.3)}) scale(${n1(s / 32)})" fill="none" stroke="${accent}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".055">${site.brand.markPath}</g>` : '';
      const css = `text{font-family:${SANS};font-variant-numeric:tabular-nums}.big{font-family:${BIG};letter-spacing:-.012em}.ink{fill:${t.ink}}.ink2{fill:${t.ink2}}.ink3{fill:${t.ink3}}.hi{fill:${t.hi}}.halo{paint-order:stroke;stroke:${bg1};stroke-width:5px;stroke-linejoin:round}.axis{stroke:${t.line};stroke-width:2}.grid{stroke:${t.grid};stroke-width:1.2}.refl{stroke:${t.ink};stroke-opacity:.75;stroke-width:2;stroke-dasharray:2 7;stroke-linecap:round}.wm{font-weight:800;fill:rgba(251,191,36,.12);letter-spacing:.08em}`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(chart.title)}">${metadata(chart, site)}<title>${esc(chart.title)}</title><desc>${esc(chart.subtitle || '')}</desc><style>${css}</style><defs>${d}${p.defs}</defs><rect width="100%" height="100%" fill="url(#bg)"/><ellipse cx="${n1(light[0])}" cy="${n1(light[1])}" rx="${n1(light[2])}" ry="${n1(light[3])}" fill="url(#lt)"/>${mk}${p.body.replace(RULES, () => p.rules.map(p.pieces).join(''))}${p.late}</svg>`;
    },
  };
  return p;
}

function metadata(chart, site) {
  const page = `https://${site.domain}${chart.page || '/charts'}`, lic = site.brand.license || {}, year = new Date().getFullYear();
  return `<metadata><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cc="http://creativecommons.org/ns#" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"><rdf:Description rdf:about="${esc(page)}" xmpRights:Marked="True" xmpRights:WebStatement="${esc(lic.url || '')}" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/dataDrivenMedia"><dc:title>${esc(chart.title)}</dc:title><dc:description>${esc([chart.title, chart.subtitle].filter(Boolean).join(': '))}</dc:description><dc:creator>${esc(site.domain)}</dc:creator><dc:rights>© ${year} ${esc(site.domain)} · ${esc(lic.name || '')}</dc:rights><dc:source>${esc(page)}</dc:source><xmpRights:UsageTerms>Free to reuse under ${esc(lic.name || 'the site licence')}: credit ${esc(site.domain)} and link to the source page.</xmpRights:UsageTerms><cc:license rdf:resource="${esc(lic.url || '')}"/><cc:attributionName>${esc(site.domain)}</cc:attributionName><cc:attributionURL>${esc(page)}</cc:attributionURL></rdf:Description></rdf:RDF></metadata>`;
}

// ---------- plots ----------
// Tone of every row: comparison groups grey, the largest value in full accent, the others a step darker; d.color wins.
function tonesOf(data) {
  const mu = data.map(isMuted), size = (d, i) => (mu[i] ? -1 : Math.abs(d.value ?? 0)), max = Math.max(...data.map(size));
  return data.map((d, i) => (/^#[0-9a-f]{6}$/i.test(d.color || '') && d.color) || (mu[i] ? 'm' : size(d, i) === max ? 'p' : 'a'));
}
const refOf = (chart) => (typeof chart.ref === 'number' ? chart.ref : null);
const refText = (chart) => chart.refLabel || (chart.ref === 1 ? '1 = no difference' : plain(chart.ref, chart.unit, chart.decimals));
// Start of a number of width w (its end when neg) that keeps `gap` from a vertical line at rx: before the line when it fits there with half
// the gap to the bar, else behind it.
const aside = (x, w, neg, rx, gap) => {
  const s = neg ? -1 : 1, a = x * s, l = rx * s;
  if (rx == null || a >= l + gap || a + w <= l - gap) return x;
  return (l - gap - w >= a - gap / 2 ? l - gap - w : l + gap) * s;
};
// Vertical reference line from y1 to y2 that leaves out the bands [from, to] in which a label crosses it.
const refLine = (p, x, y1, y2, cuts) => { for (const [a, b] of cuts) { if (a - y1 > 4) p.line(x, y1, x, a, 'refl'); y1 = Math.max(y1, b); } if (y2 - y1 > 4) p.line(x, y1, x, y2, 'refl'); return p; };

// Distance from the zero line z to the near end of the interval of a row, along the bar; back: the bar runs to smaller coordinates.
const startOf = (d, at, z, back) => (d.lo == null || d.hi == null ? null : Math.max(0, Math.min(...[at(d.lo), at(d.hi)].map((v) => (back ? z - v : v - z)))));

// Horizontal bars in the box x0..x1, top..end. Zero stands on the left; when every value is negative the scale is mirrored (a longer bar
// is a larger decrease, the number keeps its minus); with both signs zero lies inside. stack: label above the bar, else on the left.
function hbars(p, chart, { x0, x1, top, end, stack, ls, th, vs, pitch, col = 0, two, gapL = 20, lineH = 1.18, refPx = 17, bare, unitTop }) {
  const { t } = p, data = chart.data, ref = refOf(chart), tones = tonesOf(data), q = data.map((d) => parts(d.value, chart.unit, chart.decimals, bare));
  const all = data.flatMap((d) => [d.value ?? 0, d.lo, d.hi].filter((v) => v != null)).concat(ref ?? []), flip = Math.max(...all) <= 0 && Math.min(...all) < 0;
  const lo = flip ? 0 : Math.min(0, ...all), hi = flip ? -Math.min(...all) : Math.max(0, ...all) || 1, val = (v) => (flip ? -v : v), widest = (f) => Math.max(0, ...q.map((s, i) => (f(val(data[i].value ?? 0)) ? partsW(s, vs) : 0)));
  const pad = Math.max(9, vs * 0.42), a = x0 + col + (col ? gapL : 0), xa = a + (lo < 0 ? widest((v) => v < 0) + pad : 0), xb = x1 - (widest((v) => v >= 0) ? widest((v) => v >= 0) + pad : 0), X = (v) => xa + ((v - lo) / (hi - lo)) * (xb - xa), z = X(0);
  if (unitTop) p.text(a, top - 3, unitTop, { size: 15, fill: 'ink3', cls: 'axislabel' });
  let last = top;
  const rx = ref != null ? X(val(ref)) : null, cuts = [];
  data.forEach((d, i) => {
    const y0 = top + i * pitch, v = val(d.value ?? 0), lab = String(d.label), by = stack ? y0 + ls * 1.42 : y0 + (pitch - th) / 2, mid = by + th / 2, len = Math.abs(X(v) - z), neg = v < 0;
    if (stack && rx != null && x0 + tw(lab, ls) + 8 > rx) cuts.push([y0 + ls * 0.1, y0 + ls * 1.32]);
    if (stack) p.text(x0, y0 + ls * 0.98, lab, { size: ls, w: 500, fill: tones[i] === 'm' ? 'ink2' : 'ink', cls: 'axislabel', halo: ref != null, late: ref != null });
    else { const l = wrap(lab, ls, col, two ? 2 : 1); p.lines(x0, mid + ls * 0.35 - ((l.length - 1) * ls * lineH) / 2, l, ls * lineH, { size: ls, fill: tones[i] === 'm' ? 'ink2' : 'ink', cls: 'axislabel' }); }
    if (d.value != null) p.bar(z, by, len, th, tones[i], neg ? 'l' : 'r', false, startOf(d, (q) => X(val(q)), z, neg));
    let end1 = X(v);
    if (d.lo != null && d.hi != null) { const e = [X(val(d.lo)), X(val(d.hi))].sort((m, n) => m - n); p.interval(e[0], e[1], mid, th); end1 = neg ? Math.min(end1, e[0]) : Math.max(end1, e[1]); }
    p.value(aside(neg ? end1 - pad : end1 + pad, partsW(q[i], vs), neg, rx, pad), mid + vs * 0.355, q[i], vs, { a: neg ? 'end' : undefined, fill: tones[i] === 'm' ? 'ink2' : 'ink', halo: ref != null, late: ref != null });
    last = by + th;
  });
  const y1 = stack ? top + ls * 1.42 - 7 : top, y2 = last + 7;
  if (lo < 0 && stack) data.forEach((d, i) => { const by = top + i * pitch + ls * 1.42; p.line(z, by - 4, z, by + th + 4, 'axis'); });
  else if (lo < 0) p.line(z, y1, z, y2, 'axis');
  if (ref != null) { const x = rx, s = refText(chart), end2 = x + tw(s, refPx) + 10 > x1; refLine(p, x, top - refPx * 0.55, y2, cuts).text(end2 ? x - 9 : x + 9, top - refPx * 0.42, s, { size: refPx, fill: 'ink2', a: end2 ? 'end' : undefined, cls: 'axislabel' }); }
  return { light: [z + (xb - xa) * 0.42, (top + last) / 2], last };
}

// Label column for bars with labels on the left: the largest type at which every label fits on one or two lines.
function labelColumn(data, rowH, widest, steps = [18, 17, 16, 15, 14, 13, 12]) {
  for (const ls of steps) {
    if (ls * 1.3 > rowH) continue;
    const two = rowH >= ls * 2.5;
    for (let col = 150; col <= widest; col += 10) if (data.every((d) => fits(d.label, ls, col, two ? 2 : 1))) return { ls, col: Math.min(col, Math.max(...data.map((d) => Math.max(...wrap(d.label, ls, col, two ? 2 : 1).map((s) => tw(s, ls)))))), two };
  }
  const ls = Math.max(9, Math.min(12, rowH / 1.25));
  return { ls, col: widest, two: rowH >= ls * 2.5 };
}

// Columns: every column carries its number, so no scale is needed; when the numbers do not fit side by side, a scale and a few numbers
// (last, largest, first). Returns null when the labels do not fit under the columns; the caller then draws bars.
function columns(p, chart, { x0, x1, top, end, vmax, vmin, lsteps, small = 1 }) {
  const { t } = p, data = chart.data, n = data.length, ref = refOf(chart), tones = tonesOf(data), all = data.flatMap((d) => [d.value ?? 0, d.lo, d.hi].filter((v) => v != null)).concat(ref ?? []);
  const timeline = data.every((d) => /^(1[89]|20)\d\d([–-]\d\d(\d\d)?)?$/.test(String(d.label))), cu = currency(chart.unit), sign = chart.unit === '%' || !!cu || symbolUnit(chart.unit);
  let slot = (x1 - x0) / n, bw = Math.min(slot * 0.64, 128 * small), vs = 0, bare = false;
  // Numbers: with the unit when that leaves them large enough, else the unit once above the plot.
  const room = slot - 7 * small, sizeFor = (b) => { for (let s = Math.min(vmax, bw * 0.46 + 9); s >= vmin; s -= 0.5) if (data.every((d) => partsW(parts(d.value, chart.unit, chart.decimals, b), s) <= room)) return s; return 0; };
  const withUnit = sizeFor(false), noUnit = sizeFor(true);
  if (sign || !chart.unit || (/^(?![A-Z]{2,}$)\S{1,4}$/.test(chart.unit) && withUnit >= Math.min(20 * small + 4, noUnit))) vs = withUnit; else { vs = noUnit; bare = true; }
  const sparse = !vs; if (sparse) { vs = vmin + 1; bare = !sign; x0 += 58 * small; slot = (x1 - x0) / n; bw = slot * 0.7; }
  // Labels under the columns: up to three lines, or every second or third one in a timeline.
  let ls = 0, every = 1;
  for (const s of lsteps) if (data.every((d) => fits(d.label, s, slot - 9 * small, 3))) { ls = s; break; }
  if (!ls) { if (!timeline) return null; ls = lsteps[Math.min(2, lsteps.length - 1)]; every = Math.ceil((Math.max(...data.map((d) => tw(d.label, ls))) + 10 * small) / slot); }
  const rows = data.map((d) => (every > 1 ? [String(d.label)] : wrap(d.label, ls, slot - 9 * small, 3))), deep = Math.max(...rows.map((r) => r.length));
  const unitTop = bare && chart.unit && (sparse || !told(chart, wordOf(chart.unit))) ? wordOf(chart.unit) : '', bottom = end - deep * ls * 1.2 - 6 * small;
  if (unitTop) { p.text(sparse ? x0 - 58 * small : x0, top + 4 * small, unitTop, { size: 16 * (small < 1 ? 0.78 : 1), fill: 'ink3', cls: 'axislabel' }); top += 16 * small; }
  const [rlo, rhi, ticks] = range(all), lo = sparse ? rlo : Math.min(0, ...all), hi = sparse ? rhi : Math.max(0, ...all) || (lo < 0 ? 0 : 1), y1 = top + vs * 1.12 + (ref != null ? 19 * small : 0), y2 = bottom - (lo < 0 ? vs * 1.2 : 0), Y = (v) => y2 - ((v - lo) / (hi - lo)) * (y2 - y1), z = Y(0);
  if (sparse) for (let i = 0; i <= ticks; i++) { const v = lo + ((hi - lo) * i) / ticks; if (Math.abs(v) > 1e-9) p.grid(x0, Y(v), x1, Y(v)); p.text(x0 - 10 * small, Y(v) + 5 * small, tick(v, chart.unit), { size: small < 1 ? 11 : 15, a: 'end', fill: 'ink3', cls: 'axislabel' }); }
  const peak = all.indexOf(Math.max(...data.map((d) => d.value ?? 0))), shown = [], free = (c, w) => shown.every(([a, b]) => c + w / 2 + 4 < a || c - w / 2 - 4 > b);
  // A number wider than its column must not cut into a taller neighbour: it is left out, the scale carries the value (teeth-whitening 2026-12-30).
  const clear = (i, c, w) => (data[i].value ?? 0) < 0 || data.every((d, j) => j === i || Math.abs(x0 + slot * (j + 0.5) - c) >= (w + bw) / 2 + 2 || Y(d.value ?? 0) >= Y(data[i].value ?? 0) - vs * 0.32 + 1);
  const nums = [], show = new Set(); if (sparse) for (const i of [n - 1, data.findIndex((d) => (d.value ?? 0) === Math.max(...data.map((e) => e.value ?? 0))), 0]) { const w = partsW(parts(data[i].value, chart.unit, chart.decimals, bare), vs), c = clamp(x0 + slot * (i + 0.5), x0 + w / 2, x1 - w / 2 + 4); if (!show.has(i) && free(c, w) && clear(i, c, w)) { show.add(i); shown.push([c - w / 2, c + w / 2]); } }
  data.forEach((d, i) => {
    const cx = x0 + slot * (i + 0.5), v = d.value ?? 0, len = Math.abs(Y(v) - z), neg = v < 0, s = parts(d.value, chart.unit, chart.decimals, bare);
    if (d.value != null) p.bar(cx - bw / 2, z, len, bw, tones[i], neg ? 'd' : 'u', false, startOf(d, Y, z, !neg));
    let ey = Y(v);
    if (d.lo != null && d.hi != null) { p.interval(Y(d.hi), Y(d.lo), cx, bw, true); ey = neg ? Math.max(ey, Y(d.lo)) : Math.min(ey, Y(d.hi)); }
    if (!sparse || show.has(i)) {
      const w = partsW(s, vs), c = sparse ? clamp(cx, x0 + w / 2, x1 - w / 2 + 4) : cx, g = 5 * small, ry = ref != null ? Y(ref) : null; let base = neg ? ey + vs * 1.02 : ey - vs * 0.32;
      if (ry != null && !neg && base + g > ry && base - vs * 0.74 - g < ry) base = ry - g - 1;
      nums.push([c - w / 2, c + w / 2, base - vs * 0.74, base]);
      p.value(c, base, s, vs, { a: 'middle', fill: tones[i] === 'm' ? 'ink2' : 'ink', halo: ref != null || sparse, late: ref != null || sparse });
    }
    if (every === 1 || (n - 1 - i) % every === 0) p.lines(cx, bottom + ls * 1.16 + 2 * small, rows[i], ls * 1.2, { size: ls, a: 'middle', fill: tones[i] === 'm' ? 'ink2' : 'ink', cls: 'axislabel' });
  });
  p.line(x0 - 6 * small, z, x1 + 6 * small, z, 'axis');
  if (ref != null) {
    const px = small < 1 ? 12 : 17, ry = Y(ref), s = refText(chart), w = tw(s, px); let y = ry - 8 * small;
    const near = (a) => nums.filter(([l, r, t2, b]) => r + 5 > a && l - 5 < a + w && b + 3 > y - px * 0.74 && t2 - 3 < y), block = near(x1 - w), left = block.length > 0 && !near(x0).length;
    if (block.length && !left) y = Math.min(...block.map((q) => q[2])) - 5;
    p.line(x0, ry, x1, ry, 'refl').text(left ? x0 : x1, y, s, { size: px, a: left ? undefined : 'end', fill: 'ink2', cls: 'axislabel', halo: true, late: true });
  }
  return { light: [x0 + slot * ((peak < n ? peak : 0) + 0.5), (y1 + z) / 2 + 20] };
}

// Trend: area under a line. Positions follow the years when every label is a year. The last value is the large one.
function trend(p, chart, { x0, x1, top, end, small = 1 }) {
  const { t } = p, data = chart.data, n = data.length, values = data.map((d) => d.value ?? 0), ref = refOf(chart), all = data.flatMap((d) => [d.value ?? 0, d.lo, d.hi].filter((v) => v != null)).concat(ref ?? []), [lo, hi, ticks] = range(all);
  const px = small < 1 ? 11.5 : 16, vs = small < 1 ? 13 : 20, big = small < 1 ? 20 : 34, cu = currency(chart.unit), sign = chart.unit === '%' || !!cu || symbolUnit(chart.unit), unitTop = cu ? cu.rest : sign ? '' : chart.unit;
  if (unitTop) { p.text(x0, top + 4 * small, unitTop, { size: small < 1 ? 12 : 16, fill: 'ink3', cls: 'axislabel' }); top += 14 * small; }
  const pad = Math.max(...Array.from({ length: ticks + 1 }, (_, i) => tw(tick(lo + ((hi - lo) * i) / ticks, chart.unit), px))) + 12 * small, xa = x0 + pad, y1 = top + big * 0.9, y2 = end - px * 1.9, Y = (v) => y2 - ((v - lo) / (hi - lo)) * (y2 - y1), z = Y(0);
  for (let i = 0; i <= ticks; i++) { const v = lo + ((hi - lo) * i) / ticks; (Math.abs(v) < 1e-9 ? p.line(xa, Y(v), x1, Y(v), 'axis') : p.grid(xa, Y(v), x1, Y(v))).text(xa - 10 * small, Y(v) + px * 0.34, tick(v, chart.unit), { size: px, a: 'end', fill: 'ink3', cls: 'axislabel' }); }
  const years = data.every((d) => /^(1[89]|20)\d\d$/.test(String(d.label))) ? data.map((d) => +d.label) : null, span = years ? Math.max(1, years[n - 1] - years[0]) : 1, m = 34 * small;
  const X = (i) => (years ? xa + m + ((years[i] - years[0]) / span) * (x1 - xa - m * 2) : xa + ((x1 - xa) / n) * (i + 0.5)), pts = data.map((d, i) => [X(i), Y(d.value ?? 0)]), path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('');
  const band = data.every((d) => d.lo != null && d.hi != null) ? `M${data.map((d, i) => `${n1(X(i))} ${n1(Y(d.hi))}`).join('L')}L${[...data.keys()].reverse().map((i) => `${n1(X(i))} ${n1(Y(data[i].lo))}`).join('L')}Z` : '';
  const area = `${path}L${n1(pts[n - 1][0])} ${n1(z)}L${n1(pts[0][0])} ${n1(z)}Z`; p.used.add('area');
  p.add(`<path d="${area}" fill="url(#ar)"/>`);
  // Materials that look like curves (waves, strands ...) would read as a second series here, so they stay out of the area.
  if (TEXTURE[p.tex] && !/^(waves2?|pulse|strands|strata|helix|coil|wood|cristae|net|rope)$/.test(p.tex)) { p.texture = 100 * (small < 1 ? 0.45 : 0.8); p.defs += `<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="mk"><path d="${area}" fill="url(#fade)"/></mask>`; p.add(`<path d="${area}" fill="url(#x)" mask="url(#mk)"/>`); }
  if (band) p.add(`<path d="${band}" fill="${t.accent}" fill-opacity=".2"/>`);
  p.used.add('glow'); p.add(`<path d="${path}" fill="none" stroke="${t.accent}" stroke-width="${n1(9 * small)}" stroke-linejoin="round" stroke-opacity=".45" filter="url(#g)"/><path d="${path}" fill="none" stroke="${t.hi}" stroke-width="${n1(Math.max(2.6, 4.6 * small))}" stroke-linejoin="round" stroke-linecap="round"/>`);
  const peak = values.indexOf(Math.max(...values)), placed = [], hitsLine = (b) => pts.some(([x, y], i) => i && (() => { const [a, c] = pts[i - 1], l = Math.max(a, b[0]), r = Math.min(x, b[2]); if (l >= r) return false; const ya = c + ((y - c) * (l - a)) / (x - a || 1), yb = c + ((y - c) * (r - a)) / (x - a || 1); return Math.min(ya, yb) < b[3] && Math.max(ya, yb) > b[1]; })());
  if (n <= 40) pts.forEach(([x, y], i) => { const l = i === n - 1; p.add(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1((l ? 9 : 5.4) * Math.max(small, 0.55))}" fill="${l ? t.ink : t.hi}" stroke="${t.bg1}" stroke-width="${n1(Math.max(1.6, 3 * small))}"/>`); });
  for (const i of [...new Set([n - 1, peak, 0, values.indexOf(Math.min(...values)), ...(n <= 14 ? data.keys() : [])])]) {
    const s = parts(data[i].value, chart.unit, chart.decimals, !!unitTop), size = i === n - 1 ? big : vs, w = partsW(s, size), cx = clamp(pts[i][0], xa + w / 2 + 2, x1 - w / 2), spots = [pts[i][1] - 13 * Math.max(small, 0.7), pts[i][1] + size + 9 * Math.max(small, 0.7)];
    // The last number is always there: higher or lower until the curve is clear of it, on the curve only if there is no other place.
    if (i === n - 1) for (let k = 1; k <= 12; k++) spots.push(spots[0] - k * size * 0.2, spots[1] + k * size * 0.2);
    const free = spots.map((y) => [cx - w / 2 - 3, y - size * 0.76, cx + w / 2 + 3, y + 3, y]).filter((b) => b[1] > top - 8 && b[3] < y2 - 2 && !placed.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]));
    const spot = free.find((b) => !hitsLine(b)) ?? (i === n - 1 ? free[0] : undefined);
    if (!spot) continue;
    placed.push(spot); p.value(cx, spot[4], s, size, { a: 'middle', halo: true, late: true, fill: i === n - 1 ? 'hi' : 'ink' });
  }
  const seen = [];
  for (const i of [...new Set([n - 1, 0, ...[...data.keys()].reverse()])]) { const w = tw(data[i].label, px), cx = clamp(pts[i][0], xa + w / 2 - 8, x1 - w / 2 + 8); if (seen.some(([a, b]) => cx + w / 2 + 9 * Math.max(small, 0.7) > a && cx - w / 2 - 9 * Math.max(small, 0.7) < b)) continue; seen.push([cx - w / 2, cx + w / 2]); p.text(cx, y2 + px * 1.6, String(data[i].label), { size: px, a: 'middle', fill: 'ink2', cls: 'axislabel' }); }
  if (ref != null) p.line(xa, Y(ref), x1, Y(ref), 'refl').text(x1, Y(ref) - 8 * Math.max(small, 0.7), refText(chart), { size: small < 1 ? 12 : 17, a: 'end', fill: 'ink2', halo: true, late: true, cls: 'axislabel' });
  return { light: [pts[peak][0], (y1 + y2) / 2] };
}

// Shares of a whole: ring with exact arcs; 100 fine cuts make one percent visible. The largest share stands in the middle.
function ring(p, chart, { cx, cy, ro }) {
  const { t } = p, data = chart.data, total = data.reduce((s, d) => s + (d.value ?? 0), 0) || 1, ri = ro * 0.64, col = (d, i) => d.color || t.shares[i % t.shares.length], pt = (r, a) => `${(cx + r * Math.sin(a)).toFixed(2)} ${(cy - r * Math.cos(a)).toFixed(2)}`;
  let a0 = 0;
  data.forEach((d, i) => {
    const a1 = a0 + ((d.value ?? 0) / total) * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0;
    if (a1 - a0 >= 2 * Math.PI - 0.001) p.add(`<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1((ro + ri) / 2)}" fill="none" stroke="${col(d, i)}" stroke-width="${n1(ro - ri)}"/>`);
    else if (a1 > a0) p.add(`<path d="M${pt(ro, a0)}A${n1(ro)} ${n1(ro)} 0 ${big} 1 ${pt(ro, a1)}L${pt(ri, a1)}A${n1(ri)} ${n1(ri)} 0 ${big} 0 ${pt(ri, a0)}Z" fill="${col(d, i)}"/>`);
    a0 = a1;
  });
  let cuts = '', edges = ''; for (let i = 0; i < 100; i++) { const a = (i / 50) * Math.PI; cuts += `M${pt(ri - 1, a)}L${pt(ro + 1, a)}`; }
  if (data.filter((d) => d.value).length > 1) { let a = 0; data.forEach((d) => { edges += `M${pt(ri - 1, a)}L${pt(ro + 1, a)}`; a += ((d.value ?? 0) / total) * 2 * Math.PI; }); }
  p.add(`<path d="${cuts}" stroke="${t.bg1}" stroke-opacity=".5" stroke-width="${n1(ro * 0.011)}"/><path d="${edges}" stroke="${t.bg1}" stroke-width="${n1(ro * 0.03)}"/>`);
  const peak = data.reduce((m, d, i) => ((d.value ?? 0) > (data[m].value ?? 0) ? i : m), 0), share = (d) => (chart.unit === '%' ? parts(d.value, '%', chart.decimals) : { n: shareOf(((d.value ?? 0) / total) * 100, chart.decimals).slice(0, -1), u: '%' });
  let fs = ro * 0.46; while (partsW(share(data[peak]), fs) > ri * 1.5) fs -= 1;
  const ls = Math.max(11.5, ro * 0.094), l = wrap(data[peak].label, ls, ri * 1.56, 3), up = l.length > 2 ? ro * 0.12 : l.length > 1 ? ro * 0.06 : 0;
  p.value(cx, cy + fs * 0.24 - up, share(data[peak]), fs, { a: 'middle' }).lines(cx, cy + fs * 0.44 - up + ls, l, ls * 1.2, { size: ls, a: 'middle', fill: 'ink2', cls: 'subtitle' });
  return { col, share };
}

// ---------- chart for pages ----------
// Header and footer of a 1200×600 chart; returns the free box between them. Charts that a single site draws itself use it as well
// (testosterone: range, grouped bars, timeline), so every chart of the network has the same frame.
function frame(p, chart, site, sourceLine) {
  const M = 56, R = 1144, room = R - M;
  // Header: evidence label, title (30 px, smaller or on two lines when long), subtitle.
  let y = chart.kind ? 84 : 64, ts = 30, tl = [String(chart.title ?? '')];
  if (chart.kind) p.text(M, 47, String(chart.kind).toUpperCase(), { size: 15, w: 700, fill: 'hi', ls: '.12em', cls: 'kind' });
  while (ts > 26 && tw(tl[0], ts, true) > room) ts -= 0.5;
  if (tw(tl[0], ts, true) > room) { ts = 26; tl = wrap(chart.title, ts, room, 3, true); }
  y = p.lines(M, y, tl, ts * 1.16, { size: ts, w: 700, big: true, cls: 'title' });
  if (chart.subtitle) y = p.lines(M, y + 29, wrap(chart.subtitle, 18, room, 3), 23, { size: 18, fill: 'ink2', cls: 'subtitle' });
  // Footer: note, rule, sources, site mark.
  const bw = p.brand(R, 578, 19); let ns = 14, nl = chart.note ? wrap(chart.note, ns, room, 3) : [];
  if (nl.some((s) => s.endsWith('…') && !String(chart.note).endsWith('…'))) { ns = 13; nl = wrap(chart.note, ns, room, 5); }
  p.line(M, 550, R, 550, 'axis', ' opacity=".7"').text(M, 578, fitSources(sourceLine, 15, room - bw - 44, site), { size: 15, fill: 'ink3', cls: 'footer' });
  const lh = ns * 1.3, y0 = 550 - 13 - Math.max(0, nl.length - 1) * lh; p.lines(M, y0, nl, lh, { size: ns, fill: 'ink3', cls: 'note' });
  return { M, R, room, top: y + 24, end: nl.length ? y0 - ns - 15 : 550 - 22 };
}
// The same for the phone drawing: phoneHead returns the y where the plot starts, phoneFoot adds note, sources and site mark and closes the picture.
function phoneHead(p, chart) {
  let y = 14;
  const put = (s, px, lh, o, max) => { if (s) { const l = wrap(s, px, 360, max, o.w === 700); y = p.lines(20, y + lh, l, lh, { size: px, ...o }); } };
  if (chart.kind) put(String(chart.kind).toUpperCase(), 11.5, 15, { w: 700, fill: 'hi', ls: '.1em', cls: 'kind' }, 2);
  y += 3; put(chart.title, 20, 24, { w: 700, big: true, cls: 'title' }, 7);
  y += 3; put(chart.subtitle, 14, 18.5, { fill: 'ink2', cls: 'subtitle' }, 7);
  return y + 16;
}
function phoneFoot(p, chart, site, sourceLine, y, light) {
  y += 14;
  if (chart.note) { const l = wrap(chart.note, 12.5, 360, 18); y = p.lines(20, y + 16.5, l, 16.5, { size: 12.5, fill: 'ink3', cls: 'note' }) + 14; }
  p.line(20, y, 380, y, 'axis', ' opacity=".7"');
  y = p.lines(20, y + 20, wrap(fitSources(sourceLine, 12, 1224, site), 12, 360, 8), 16, { size: 12, fill: 'ink3', cls: 'footer' }) + 26;
  p.brand(380, y, 15); p.h = Math.ceil(y + 16);
  const m = Math.round(p.h / 2); if (chart.demo) p.late += `<text x="200" y="${m}" text-anchor="middle" class="wm" font-size="24" transform="rotate(-12 200 ${m})">PLACEHOLDER DATA</text>`;
  return { w: 400, h: p.h, svg: p.svg(chart, [light[0], light[1], light[2] || 240, light[3] || 190]) };
}
export const kit = { picture, frame, phoneHead, phoneFoot, tw, wrap, fits, parts, partsW, unitPx, told, tick, range, clamp, UNIT };

export function chartSVG(chart, site, sourceLine) {
  const p = picture(site, 1200, 600), data = chart.data, n = data.length, ref = refOf(chart), box = frame(p, chart, site, sourceLine), { M, R, room, end } = box;
  let { top } = box, res = null;
  if (chart.type === 'donut') {
    const ro = Math.min(196, (end - top) / 2), cx = M + 196, cy = (top + end) / 2, { col, share } = ring(p, chart, { cx, cy, ro });
    const x = 520, rowH = Math.min(78, (end - top) / n), ls = rowH >= 50 ? 21 : rowH >= 36 ? 18 : 15, vs = rowH >= 50 ? 32 : rowH >= 36 ? 25 : 18, yy = (top + end) / 2 - (rowH * n) / 2;
    data.forEach((d, i) => {
      const mid = yy + rowH * (i + 0.5), s = share(d), count = chart.unit === '%' ? '' : plain(d.value, chart.unit, null), vw = partsW(s, vs), cw = count ? tw(count, ls) + 26 : 0, l = wrap(d.label, ls, R - x - 42 - vw - cw - 24, rowH >= ls * 2.5 ? 2 : 1);
      if (i) p.line(x, mid - rowH / 2, R, mid - rowH / 2, 'grid');
      p.add(`<rect x="${x}" y="${n1(mid - 11)}" width="22" height="22" rx="6" fill="${col(d, i)}"/>`).lines(x + 40, mid + ls * 0.35 - ((l.length - 1) * ls * 1.18) / 2, l, ls * 1.18, { size: ls, cls: 'legend' });
      p.value(R, mid + vs * 0.35, s, vs, { a: 'end' }); if (count) p.text(R - vw - 26, mid + ls * 0.35, count, { size: ls, a: 'end', fill: 'ink3', cls: 'legend' });
    });
    res = { light: [cx, cy, 420, 330] };
  } else if (chart.type === 'line') res = trend(p, chart, { x0: M, x1: R, top, end });
  else if (chart.type === 'column') res = columns(p, chart, { x0: M, x1: R, top: top - 6, end: end + 8, vmax: 46, vmin: 14, lsteps: [20, 19, 18, 17, 16, 15, 14] });
  if (!res) {
    if (ref != null) top += 24;
    const H = end - top;
    if (n <= 5 && H / n >= 54) {
      let ls = [0, 26, 24, 22, 20, 19][n]; while (ls > 12 && data.some((d) => tw(d.label, ls) > room)) ls -= 0.5;
      const pitch0 = H / n, th = clamp(pitch0 * (n < 3 ? 0.74 : 0.78) - ls * 1.42, 16, n < 3 ? 84 : 70), pitch = Math.min(pitch0, (ls * 1.42 + th) * 1.5), used = pitch * (n - 1) + ls * 1.42 + th;
      res = hbars(p, chart, { x0: M, x1: R, top: top + Math.max(0, (H - used) / 2), end, stack: true, ls, th, vs: clamp(th * 0.8, 24, 56), pitch });
    } else {
      // A long unit in small type next to every number is hard to read: once above the bars, or left to the subtitle that names it.
      const size = (h) => { const pitch = Math.min(h / n, 62), th = clamp(pitch * 0.66, 6, 40); return { pitch, th, vs: clamp(th * 0.84, Math.min(12, pitch * 0.8), 30) }; };
      const word = wordOf(chart.unit), bare = ref == null && word.length > 4 && size(H).vs * UNIT < unitMin, unitTop = bare && !told(chart, word) ? word : '';
      if (unitTop) top += 18;
      const h = end - top, s = size(h), { ls, col, two } = labelColumn(data, s.pitch, 520);
      res = hbars(p, chart, { x0: M, x1: R, top: top + (h - s.pitch * n) / 2, end, ls, col, two, ...s, bare, unitTop });
    }
  }
  if (chart.demo) p.late += `<text x="600" y="330" text-anchor="middle" class="wm" font-size="64" transform="rotate(-12 600 330)">PLACEHOLDER DATA</text>`;
  return p.svg(chart, [res.light[0], res.light[1], res.light[2] || 620, res.light[3] || 320]);
}

// ---------- chart for phones: 400 px wide, as high as its content ----------
export function chartSVGPhone(chart, site, sourceLine) {
  const w = 400, L = 20, R = 380, inner = R - L, p = picture(site, w, 480), data = chart.data, n = data.length, ref = refOf(chart);
  let y = phoneHead(p, chart), res = null;
  if (chart.type === 'donut') {
    const ro = 104, cy = y + ro, { col, share } = ring(p, chart, { cx: w / 2, cy, ro }); res = { light: [w / 2, cy, 220, 200] }; y = cy + ro + 20;
    data.forEach((d, i) => {
      const s = share(d), count = chart.unit === '%' ? '' : plain(d.value, chart.unit, null), vs = 19, vw = partsW(s, vs), cw = count ? tw(count, 13.5) + 12 : 0, l = wrap(d.label, 15, inner - 25 - vw - cw - 12, 4);
      if (i) { p.line(L, y, R, y, 'grid'); } y += 25;
      p.add(`<rect x="${L}" y="${n1(y - 13)}" width="15" height="15" rx="4" fill="${col(d, i)}"/>`).lines(L + 25, y, l, 18.5, { size: 15, cls: 'legend' });
      p.value(R, y + 1, s, vs, { a: 'end' }); if (count) p.text(R - vw - 12, y, count, { size: 13.5, a: 'end', fill: 'ink3', cls: 'legend' });
      y += (l.length - 1) * 18.5 + 11;
    });
  } else if (chart.type === 'line') { res = trend(p, chart, { x0: L, x1: R, top: y + 4, end: y + 252, small: 0.55 }); y += 256; }
  else if (chart.type === 'column') { res = columns(p, chart, { x0: L, x1: R, top: y - 2, end: y + 254, vmax: 25, vmin: 12, lsteps: [15, 14, 13, 12.5], small: 0.5 }); if (res) y += 256; }
  if (!res) {
    if (ref != null) y += 14;
    res = phoneBars(p, chart, { x0: L, x1: R, top: y, rows: data.map((d) => wrap(d.label, 15, inner, 4)), th: n > 14 ? 20 : 26, ls: 15, vs: n > 14 ? 16 : 19 }); y = res.last + 6;
  }
  return phoneFoot(p, chart, site, sourceLine, y, res.light);
}
// Bars of the phone drawing: label above the bar, as many lines as it needs.
function phoneBars(p, chart, { x0, x1, top, rows, th, ls, vs }) {
  const data = chart.data, ref = refOf(chart), tones = tonesOf(data), long = !currency(chart.unit) && chart.unit !== '%' && String(chart.unit || '').length > 12;
  if (long && !told(chart, String(chart.unit))) { p.text(x0, top + 2, chart.unit, { size: 12.5, fill: 'ink3', cls: 'axislabel' }); top += 8; }
  const q = data.map((d) => parts(d.value, chart.unit, chart.decimals, long)), all = data.flatMap((d) => [d.value ?? 0, d.lo, d.hi].filter((v) => v != null)).concat(ref ?? []), flip = Math.max(...all) <= 0 && Math.min(...all) < 0, val = (v) => (flip ? -v : v);
  const lo = flip ? 0 : Math.min(0, ...all), hi = flip ? -Math.min(...all) : Math.max(0, ...all) || 1, wide = (f) => Math.max(0, ...q.map((s, i) => (f(val(data[i].value ?? 0)) ? partsW(s, vs) + 8 : 0))), xa = x0 + (lo < 0 ? wide((v) => v < 0) : 0), xb = x1 - wide((v) => v >= 0), X = (v) => xa + ((v - lo) / (hi - lo)) * (xb - xa), z = X(0);
  // Reference label beside its line; a long one takes its own lines above the bars.
  const rx = ref != null ? X(val(ref)) : 0, rs = ref != null ? refText(chart) : '', rw = tw(rs, 12.5) + 8, side = rx + rw <= x1 ? 1 : rx - rw >= x0 ? -1 : 0, rl = ref != null && !side ? wrap(rs, 12.5, x1 - x0, 3) : [rs];
  const rt = top - 5; top += (rl.length - 1) * 16 + (ref != null && !side ? 5 : 0);
  let y = top, first = 0; const cuts = [];
  data.forEach((d, i) => {
    if (ref != null && rows[i].some((l) => x0 + tw(l, ls) + 6 > rx)) cuts.push([y + ls * 0.1, y + ls * (1.28 + (rows[i].length - 1) * 1.26)]);
    y = p.lines(x0, y + ls, rows[i], ls * 1.26, { size: ls, fill: tones[i] === 'm' ? 'ink2' : 'ink', cls: 'axislabel', halo: ref != null || lo < 0, late: ref != null || lo < 0 }) + 7;
    if (!i) first = y;
    const v = val(d.value ?? 0), neg = v < 0, len = Math.abs(X(v) - z), mid = y + th / 2; let e = X(v);
    if (d.value != null) p.bar(z, y, len, th, tones[i], neg ? 'l' : 'r', false, startOf(d, (q) => X(val(q)), z, neg));
    if (d.lo != null && d.hi != null) { const s = [X(val(d.lo)), X(val(d.hi))].sort((a, b) => a - b); p.interval(s[0], s[1], mid, th); e = neg ? Math.min(e, s[0]) : Math.max(e, s[1]); }
    p.value(aside(neg ? e - 8 : e + 8, partsW(q[i], vs), neg, ref != null ? rx : null, 8), mid + vs * 0.355, q[i], vs, { a: neg ? 'end' : undefined, fill: tones[i] === 'm' ? 'ink2' : 'ink', halo: ref != null, late: ref != null });
    y += th + 13;
  });
  const last = y - 13;
  if (lo < 0) p.line(z, first - 3, z, last + 3, 'axis');
  if (ref != null) refLine(p, rx, side ? top - 6 : top - 1, last + 4, cuts).lines(side ? rx + side * 6 : x0, rt, rl, 16, { size: 12.5, fill: 'ink2', a: side < 0 ? 'end' : undefined, cls: 'axislabel' });
  return { light: [z + (xb - xa) * 0.4, (top + last) / 2], last };
}

export function chartCSV(chart) {
  const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const iv = chart.data.some((d) => d.lo != null && d.hi != null); // intervals drawn in the chart also stand in the download (2026-12-30, multivitamin)
  return ['label,value,unit' + (iv ? ',low,high' : ''), ...chart.data.map((d) => `${q(d.label)},${d.value ?? ''},${q(chart.unit)}${iv ? `,${d.lo ?? ''},${d.hi ?? ''}` : ''}`)].join('\n') + '\n';
}
