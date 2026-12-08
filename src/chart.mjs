// Renders chart JSON (data/charts) to a 1200x600 SVG in the network's chart style.
const C1 = '#ff8a3d', C2 = '#5fb8ff', C3 = '#b48cff';
const COLORS = [C1, C2, C3];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W = 1200, H = 600, L = 96, R = 1160, T = 130, B = 500;

function fmt(v, unit) {
  const s = Number.isInteger(v) ? v.toLocaleString('en-US') : String(v);
  return unit === '%' ? s + '%' : s;
}
function niceMax(v) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
function wrap(label, max) {
  const words = String(label).split(' '); const lines = [''];
  for (const w of words) { if ((lines[lines.length - 1] + ' ' + w).trim().length > max && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim(); }
  return lines.slice(0, 3);
}

export function renderChart(c) {
  const series = c.series;
  const labels = series[0].points.map((p) => p.label);
  const n = labels.length;
  const values = series.flatMap((s) => s.points.flatMap((p) => [p.value, p.low, p.high, p.marker])).filter((v) => typeof v === 'number');
  const max = niceMax(Math.max(...values) * 1.08);
  const y = (v) => B - (v / max) * (B - T);
  let g = '';
  for (let i = 0; i <= 5; i++) {
    const v = (max / 5) * i, yy = y(v);
    g += `<line x1="${L}" y1="${yy}" x2="${R}" y2="${yy}" class="grid"/><text x="${L - 12}" y="${yy + 4}" text-anchor="end" class="num ink3 axislabel">${fmt(+v.toFixed(2), c.unit)}</text>`;
  }
  const band = (R - L) / n;
  const maxChars = Math.max(10, Math.floor(band / 8.5));
  labels.forEach((lab, i) => {
    const cx = L + band * i + band / 2;
    wrap(lab, maxChars).forEach((ln, k) => { g += `<text x="${cx}" y="${B + 26 + k * 17}" text-anchor="middle" class="ink2 axislabel">${esc(ln)}</text>`; });
  });

  const k = series.length;
  if (c.type === 'line') {
    series.forEach((s, si) => {
      const pts = s.points.map((p, i) => [L + band * i + band / 2, y(p.value)]);
      g += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${COLORS[si]}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
      pts.forEach(([px, py], i) => { g += `<circle cx="${px}" cy="${py}" r="7" fill="${COLORS[si]}"/><text x="${px}" y="${py - 16}" text-anchor="middle" class="num ink valuelabel">${fmt(s.points[i].value, c.unit)}</text>`; });
    });
  } else {
    const inner = band * 0.62, bw = inner / k;
    series.forEach((s, si) => {
      s.points.forEach((p, i) => {
        const x = L + band * i + (band - inner) / 2 + bw * si + 3, w = bw - 6;
        if (c.type === 'range') {
          const y1 = y(p.high), y0 = y(p.low), h = Math.max(6, y0 - y1);
          const top = h === 6 ? y0 - 3 : y1;
          g += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${COLORS[si]}" fill-opacity="${p.low === p.high ? 1 : 0.85}" rx="6"/>`;
          const lbl = p.low === p.high ? fmt(p.low, c.unit) : `${fmt(p.low, c.unit)}–${fmt(p.high, c.unit)}`;
          g += `<text x="${x + w / 2}" y="${top - 10}" text-anchor="middle" class="num ink valuelabel">${lbl}</text>`;
          if (typeof p.marker === 'number') { const my = y(p.marker); g += `<line x1="${x - 4}" y1="${my}" x2="${x + w + 4}" y2="${my}" stroke="#e8eef9" stroke-width="3"/><text x="${x + w + 8}" y="${my + 4}" class="num ink valuelabel">${fmt(p.marker, c.unit)}</text>`; }
        } else {
          const yy = y(p.value);
          g += `<rect x="${x}" y="${yy}" width="${w}" height="${B - yy}" fill="${COLORS[si]}" rx="6"/><text x="${x + w / 2}" y="${yy - 10}" text-anchor="middle" class="num ink valuelabel">${fmt(p.value, c.unit)}</text>`;
        }
      });
    });
  }
  g += `<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" class="axis"/>`;
  // legend
  const legend = [...series.map((s, i) => [COLORS[i], s.name])];
  if (c.markerName) legend.push(['#e8eef9', c.markerName]);
  let lx = R;
  const leg = legend.reverse().map(([col, name]) => { const w = name.length * 8 + 34; lx -= w; return `<rect x="${lx}" y="${78}" width="14" height="14" rx="3" fill="${col}"/><text x="${lx + 20}" y="${90}" class="ink2 legend">${esc(name)}</text>`; }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(c.title)}"><title>${esc(c.title)}</title><desc>${esc(c.sourceLine)}</desc>
<style>.bg{fill:#0f1c30}.grid{stroke:rgba(255,255,255,0.06);stroke-width:1}.axis{stroke:rgba(255,255,255,0.14);stroke-width:1}.ink{fill:#e8eef9;font-family:Inter,system-ui,sans-serif}.ink2{fill:#b8c5db;font-family:Inter,system-ui,sans-serif}.ink3{fill:#7c8aa3;font-family:Inter,system-ui,sans-serif}.num{font-family:"JetBrains Mono",ui-monospace,monospace;font-feature-settings:"tnum"}.title{font-size:24px;font-weight:700}.subtitle{font-size:14px}.axislabel{font-size:13px}.valuelabel{font-size:14px;font-weight:600}.legend{font-size:14px}.footer{font-size:12px}</style>
<rect width="100%" height="100%" class="bg" rx="14"/>
<text x="${L - 16}" y="58" class="ink title">${esc(c.title)}</text>
<text x="${L - 16}" y="88" class="ink3 subtitle">${esc(c.unit)}</text>
${leg}
${g}
<text x="${L - 16}" y="${H - 24}" class="ink3 footer">${esc(c.sourceLine)}</text>
<text x="${R}" y="${H - 24}" text-anchor="end" class="ink3 footer">testosteronestatistics.com</text>
</svg>`;
}
