// Test of the free testosterone formula in src/assets/calculator.js: node tools/calculator-test.mjs
// 1. mass balance: free + albumin-bound + SHBG-bound must add up to the total; 2. the published laboratory implementation
//    (PMC5545775, units ng/dL, nmol/L, g/dL) written out independently; 3. limits of the input; 4. the worked examples and conversions printed on the site equal what the tool shows.
import fs from 'node:fs';
import { freeTestosterone, convert, percentileBand, VERMEULEN, NMOL_PER_NGDL } from '../src/assets/calculator.js';
let bad = 0; const near = (a, b, tol, what) => { if (!(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)))) { bad++; console.log('FAIL', what, a, b); } };
const lab = (ttNgdl, shbg, alb) => { const N = 1 + alb * 10 * 36000 / 69000, T = ttNgdl * NMOL_PER_NGDL, d = (shbg - T + N) ** 2 + 4 * N * T; return (Math.sqrt(d) - (shbg - T + N)) / (2 * N); };
let n = 0;
for (const t of [5, 15, 50, 264, 303, 531, 916, 2000]) for (const s of [5, 20, 40, 92.4, 200]) for (const a of [3, 4.3, 5.5]) {
  const r = freeTestosterone(t, s, a), T = t * NMOL_PER_NGDL, N = 1 + VERMEULEN.kAlbumin * a * 10 / VERMEULEN.albuminMolar; n++;
  near(r.nmolL * N + s * r.nmolL / (1 + r.nmolL), T, 1e-9, `mass balance ${t}/${s}/${a}`);
  near(r.nmolL, lab(t, s, a), 1e-9, `laboratory formula ${t}/${s}/${a}`);
  if (!(r.percent > 0 && r.percent < 100 && r.bioPercent < 100)) { bad++; console.log('FAIL range', t, s, a); }
}
for (const args of [[0, 40, 4.3], [500, 0, 4.3], [500, 40, 0], ['x', 40, 4.3], [-5, 40, 4.3]]) if (freeTestosterone(...args) !== null) { bad++; console.log('FAIL null', args); }
if (percentileBand(0) !== null || convert('', 'ng/dL')?.['ng/dL'] !== 0 || convert(-1, 'ng/dL') !== null) { bad++; console.log('FAIL limits'); }
const page = JSON.parse(fs.readFileSync(new URL('../data/pages/testosterone-calculator.json', import.meta.url), 'utf8'));
for (const row of page.tables[0].rows) {
  const x = freeTestosterone(531, parseFloat(row[0]), 4.3);
  const want = [row[0], x.pgml.toFixed(1), x.percent.toFixed(2) + '%', x.bioNgdl.toFixed(0), x.bioPercent.toFixed(0) + '%'];
  if (want.join('|') !== row.join('|')) { bad++; console.log('FAIL page table', row.join(' | '), 'tool:', want.join(' | ')); }
}
for (const [nmol, ngdl] of [[31.1, 897], [25.3, 730], [21.9, 632], [13.8, 398], [15.4, 444]]) if (Math.round(convert(nmol, 'nmol/L')['ng/dL']) !== ngdl) { bad++; console.log('FAIL conversion', nmol, ngdl); }
const e = freeTestosterone(531, 40, 4.3);
console.log(`${n} combinations, ${bad} failed. Example 531 ng/dL, SHBG 40 nmol/L, albumin 4.3 g/dL: free ${e.pgml.toFixed(1)} pg/mL (${e.percent.toFixed(2)}%), bioavailable ${e.bioNgdl.toFixed(0)} ng/dL (${e.bioPercent.toFixed(0)}%)`);
process.exit(bad ? 1 : 0);
