// Calculator logic for /testosterone-calculator. Theme-neutral, no DOM.
// All numbers come from the content doc (pages 2, 4 and 7). No interpolation, no estimates.

// Page 7: 1 ng/dL = 0.0347 nmol/L; 1 ng/mL = 100 ng/dL.
export const NMOL_PER_NGDL = 0.0347;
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
  const position = t < g.low ? 'below the typical range' : t > g.high ? 'above the typical range' : 'within the typical range';
  return { group: `${g.from} to ${g.to}`, low: g.low, high: g.high, position };
}

// Free testosterone (Vermeulen 1999, doi 10.1210/jcem.84.10.6079).
// Disabled: binding constants must be copied from the original paper and checked before go-live.
export const FREE_T_ENABLED = false;
export const VERMEULEN_CONSTANTS = null; // { kaSHBG, kaAlbumin } from the paper, once verified
