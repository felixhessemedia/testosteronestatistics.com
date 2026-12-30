// Calculator logic for /testosterone-calculator. Theme-neutral, no DOM.
// All numbers come from the content doc (pages 2, 4 and 7). No interpolation, no estimates.

// 1 nmol/L = 28.84 ng/dL (molar mass 288.4 g/mol), the factor used on every page of the site; 1 ng/mL = 100 ng/dL.
export const NGDL_PER_NMOL = 28.84;
export const NMOL_PER_NGDL = 1 / NGDL_PER_NMOL;
export const NGDL_PER_NGML = 100;

export function convert(value, from) {
  const v = Number(value);
  if (!Number.isFinite(v) || v < 0) return null;
  let ngdl;
  if (from === 'ng/dL') ngdl = v;
  else if (from === 'ng/mL') ngdl = v * NGDL_PER_NGML;
  else if (from === 'nmol/L') ngdl = v / NMOL_PER_NGDL;
  else return null;
  return { 'ng/dL': ngdl, 'ng/mL': ngdl / NGDL_PER_NGML, 'nmol/L': ngdl * NMOL_PER_NGDL };
}

// Page 4 table: Travison 2017, healthy non-obese men aged 19 to 39.
export const TRAVISON_2017 = {
  source: { label: 'Travison 2017', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5460736' },
  percentiles: [
    { p: '2.5th', ngdl: 264 },
    { p: '5th', ngdl: 303 },
    { p: '50th', ngdl: 531 },
    { p: '95th', ngdl: 852 },
    { p: '97.5th', ngdl: 916 },
  ],
};

// Page 2, table 1: Zhu 2022, men 20 to 44, middle third of men.
export const ZHU_2022 = {
  source: { label: 'Zhu 2022', url: 'https://www.pubmed.gov/36282060/' },
  groups: [
    { from: 20, to: 24, low: 409, high: 558 },
    { from: 25, to: 29, low: 413, high: 575 },
    { from: 30, to: 34, low: 359, high: 498 },
    { from: 35, to: 39, low: 352, high: 478 },
    { from: 40, to: 44, low: 350, high: 473 },
  ],
};

// Returns the band between two published percentiles, never an interpolated percentile.
export function percentileBand(totalNgdl) {
  const t = Number(totalNgdl);
  if (!Number.isFinite(t) || t <= 0) return null;
  const ps = TRAVISON_2017.percentiles;
  if (t < ps[0].ngdl) return { band: `below the ${ps[0].p} percentile`, lower: null, upper: ps[0] };
  for (let i = 0; i < ps.length - 1; i++) {
    if (t >= ps[i].ngdl && t < ps[i + 1].ngdl) return { band: `between the ${ps[i].p} and ${ps[i + 1].p} percentile`, lower: ps[i], upper: ps[i + 1] };
  }
  const last = ps[ps.length - 1];
  return { band: `at or above the ${last.p} percentile`, lower: last, upper: null };
}

export function ageGroupPosition(age, totalNgdl) {
  const a = Number(age), t = Number(totalNgdl);
  if (!Number.isFinite(a) || !Number.isFinite(t)) return null;
  const g = ZHU_2022.groups.find((x) => a >= x.from && a <= x.to);
  if (!g) return null; // Zhu 2022 covers ages 20 to 44 only
  const position = t < g.low ? 'below that middle third' : t > g.high ? 'above that middle third' : 'within that middle third';
  return { group: `${g.from} to ${g.to}`, low: g.low, high: g.high, position };
}

// Free and bioavailable testosterone: Vermeulen, Verdonck and Kaufman 1999 (doi 10.1210/jcem.84.10.6079), law of mass action.
// Constants verified 2026-12-23 in two later studies that used the formula and state them: SHBG 1 x 10^9 L/mol and
// albumin 3.6 x 10^4 L/mol (Kim 2015, PMC4825316; Sato 2017, PMC6276698, which also names the fixed albumin of 43 g/L).
// Albumin 69,000 g/mol as in the published laboratory implementation (PMC5545775). Test: node tools/calculator-test.mjs
export const VERMEULEN = {
  kShbg: 1e9, kAlbumin: 3.6e4, albuminMolar: 69000, albuminDefault: 4.3,
  source: { label: 'Vermeulen 1999', url: 'https://pubmed.ncbi.nlm.nih.gov/10523012/' },
  accuracy: { label: 'Hackbarth 2011', url: 'https://pubmed.ncbi.nlm.nih.gov/20816687/' },
};
// Comparison value. A cutoff only fits results of the same formula: the European Male Ageing Study (Wu 2010) calculated free
// testosterone with the formula of Vermeulen. Bhasin 2011 (median 134 pg/mL) used other methods and must not be compared here.
export const EMAS_2010 = { source: { label: 'Wu 2010', url: 'https://pubmed.ncbi.nlm.nih.gov/20554979/' }, pmolL: 220, pgml: 64, totalNmolL: 11, totalNgdl: 320 };

// totalNgdl in ng/dL, shbg in nmol/L, albumin in g/dL. Returns null for missing or impossible values.
export function freeTestosterone(totalNgdl, shbg, albumin = VERMEULEN.albuminDefault) {
  const tt = Number(totalNgdl) * NMOL_PER_NGDL, s = Number(shbg), alb = Number(albumin);
  if (![tt, s, alb].every(Number.isFinite) || tt <= 0 || s <= 0 || alb <= 0) return null;
  const n = 1 + VERMEULEN.kAlbumin * (alb * 10) / VERMEULEN.albuminMolar; // free plus albumin-bound per unit of free
  const k = VERMEULEN.kShbg * 1e-9; // per nmol/L
  const b = n + k * (s - tt);
  const ft = (Math.sqrt(b * b + 4 * k * n * tt) - b) / (2 * k * n); // nmol/L
  const bio = ft * n;
  return { nmolL: ft, pmolL: ft * 1000, ngdl: ft / NMOL_PER_NGDL, pgml: ft / NMOL_PER_NGDL * 10, percent: ft / tt * 100,
    bioNmolL: bio, bioNgdl: bio / NMOL_PER_NGDL, bioPercent: bio / tt * 100 };
}
