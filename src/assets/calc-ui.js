import { convert, percentileBand, ageGroupPosition, TRAVISON_2017, ZHU_2022 } from './calculator.js';
const $ = (id) => document.getElementById(id);
const f = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en-US');
function pct() {
  const out = $('pct-out'); const age = $('pct-age').value; const raw = $('pct-t').value;
  const c = convert(raw, $('pct-unit').value);
  if (!raw || !c) { out.innerHTML = '<p class="calc-empty">Enter your age and result.</p>'; return; }
  const t = c['ng/dL']; const b = percentileBand(t);
  let h = `<p class="calc-big">${f(t, 0)} ng/dL</p><p>Your result is <strong>${b.band}</strong> of healthy, non-obese men aged 19 to 39.</p>`;
  const g = age ? ageGroupPosition(age, t) : null;
  if (g) h += `<p>For men aged ${g.group}, the middle third of US men lies between ${g.low} and ${g.high} ng/dL (morning samples). Your result is <strong>${g.position}</strong>.</p>`;
  else if (age) h += `<p class="calc-empty">The age-group comparison (Zhu 2022) covers ages 20 to 44 only.</p>`;
  h += `<p class="calc-src">Sources: <a href="${TRAVISON_2017.source.url}" target="_blank" rel="noopener">${TRAVISON_2017.source.label}</a>, <a href="${ZHU_2022.source.url}" target="_blank" rel="noopener">${ZHU_2022.source.label}</a></p>`;
  out.innerHTML = h;
}
function conv() {
  const out = $('conv-out'); const raw = $('conv-v').value; const c = convert(raw, $('conv-unit').value);
  if (!raw || !c) { out.innerHTML = '<p class="calc-empty">Enter a value.</p>'; return; }
  out.innerHTML = `<ul class="calc-list"><li><b>${f(c['ng/dL'], 1)}</b> ng/dL</li><li><b>${f(c['ng/mL'], 2)}</b> ng/mL</li><li><b>${f(c['nmol/L'], 2)}</b> nmol/L</li></ul>`;
}
['pct-age', 'pct-t', 'pct-unit'].forEach((id) => $(id)?.addEventListener('input', pct));
['conv-v', 'conv-unit'].forEach((id) => $(id)?.addEventListener('input', conv));
