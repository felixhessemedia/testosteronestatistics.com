import { convert, percentileBand, ageGroupPosition, freeTestosterone, TRAVISON_2017, ZHU_2022, VERMEULEN, EMAS_2010 } from './calculator.js';
const $ = (id) => document.getElementById(id);
const f = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en-US');
function pct() {
  const out = $('pct-out'); const age = $('pct-age').value; const raw = $('pct-t').value;
  const c = convert(raw, $('pct-unit').value);
  if (!raw || !c) { out.innerHTML = '<p class="calc-empty">Enter your age and result.</p>'; return; }
  const t = Math.round(c['ng/dL']); const b = percentileBand(t);
  if (!b) { out.innerHTML = '<p class="calc-empty">Enter a value above 0.</p>'; return; }
  let h = `<p class="calc-big">${f(t, 0)} ng/dL</p><p>Your result is <strong>${b.band}</strong> of healthy, non-obese men aged 19 to 39.</p>`;
  const g = age ? ageGroupPosition(age, t) : null;
  if (g) h += `<p>For men aged ${g.group}, the middle third of US men lies between ${g.low} and ${g.high} ng/dL (morning samples). Your result is <strong>${g.position}</strong>.</p>`;
  else if (age) h += `<p class="calc-empty">The age-group comparison (Zhu 2022) covers ages 20 to 44 only.</p>`;
  if (t < 100) h += '<p class="calc-empty">This is far below the range for men. Check that the unit matches your lab report: ng/dL, ng/mL or nmol/L.</p>';
  h += `<p class="calc-src">${g ? 'Sources' : 'Source'}: <a href="${TRAVISON_2017.source.url}" target="_blank" rel="noopener">${TRAVISON_2017.source.label}</a>${g ? `, <a href="${ZHU_2022.source.url}" target="_blank" rel="noopener">${ZHU_2022.source.label}</a>` : ''}</p>`;
  out.innerHTML = h;
}
function conv() {
  const out = $('conv-out'); const raw = $('conv-v').value; const c = convert(raw, $('conv-unit').value);
  if (!raw || !c) { out.innerHTML = '<p class="calc-empty">Enter a value.</p>'; return; }
  out.innerHTML = `<ul class="calc-list"><li><b>${f(c['ng/dL'], 1)}</b> ng/dL</li><li><b>${f(c['ng/mL'], 2)}</b> ng/mL</li><li><b>${f(c['nmol/L'], 2)}</b> nmol/L</li></ul>`;
}
const src = (s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`;
function free() {
  const out = $('ft-out'); const raw = $('ft-t').value, shbg = $('ft-shbg').value; const c = convert(raw, $('ft-unit').value);
  if (!raw || !c || !shbg) { out.innerHTML = '<p class="calc-empty">Enter total testosterone and SHBG.</p>'; return; }
  const alb = Number($('ft-alb').value || VERMEULEN.albuminDefault) / ($('ft-alb-unit').value === 'g/L' ? 10 : 1);
  const r = freeTestosterone(c['ng/dL'], shbg, alb);
  if (!r) { out.innerHTML = '<p class="calc-empty">Enter values above 0.</p>'; return; }
  let h = `<p class="calc-big">${f(r.pgml)} pg/mL</p><p>Calculated <strong>free testosterone</strong>: ${f(r.ngdl, 2)} ng/dL or ${f(r.pmolL, 0)} pmol/L, ${f(r.percent)}% of the total.</p>`;
  h += `<p>Calculated <strong>bioavailable testosterone</strong> (free plus albumin-bound): ${f(r.bioNgdl, 0)} ng/dL or ${f(r.bioNmolL)} nmol/L, ${f(r.bioPercent, 0)}% of the total.</p>`;
  h += `<p>For comparison: the European Male Ageing Study, which used the same formula, counted free testosterone below ${EMAS_2010.pgml} pg/mL (${EMAS_2010.pmolL} pmol/L) as low in men aged 40 to 79, together with total testosterone below ${EMAS_2010.totalNgdl} ng/dL and at least three sexual symptoms.</p>`;
  if (alb < 2 || alb > 6) h += '<p class="calc-empty">Check the albumin value and unit: 43 g/L is the same as 4.3 g/dL.</p>';
  h += `<p class="calc-empty">This is an estimate. In a comparison of equations, at least 25% of samples deviated unacceptably from the reference method, whichever equation was used. In pregnancy the formula gives values that are too low.</p>`;
  h += `<p class="calc-src">Sources: ${src(VERMEULEN.source)}, ${src(EMAS_2010.source)}, ${src(VERMEULEN.accuracy)}</p>`;
  out.innerHTML = h;
}
$('ft-alb-unit')?.addEventListener('change', () => { const a = $('ft-alb'), v = Number(a.value); if (v > 0) a.value = $('ft-alb-unit').value === 'g/L' ? (v < 10 ? v * 10 : v) : (v >= 10 ? v / 10 : v); free(); });
['ft-t', 'ft-unit', 'ft-shbg', 'ft-alb'].forEach((id) => $(id)?.addEventListener('input', free));
['pct-age', 'pct-t', 'pct-unit'].forEach((id) => $(id)?.addEventListener('input', pct));
['conv-v', 'conv-unit'].forEach((id) => $(id)?.addEventListener('input', conv));
