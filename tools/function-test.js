// Function test of every page in a hidden frame: section links, answers, citations, share links, embed code, enlarged view, downloads, tables, search, menu, library.
// Use: build, copy this file to dist/ (the next build removes it again), start tools/serve.mjs, open any page of the preview and run in the browser console:
//   const F = await import('/function-test.js'); F.start();   then read window.__fn: fin is true at the end, bad and err must be empty.
export function start(only) {
  const S = window.__fn = { done: 0, total: 0, bad: [], n: {}, fin: false, err: [] }, seen = new Map();
  const count = (k, x = 1) => { S.n[k] = (S.n[k] || 0) + x; };
  (async () => {
    const m = await (await fetch('/sitemap.xml', { cache: 'reload' })).text(), urls = only || [...m.matchAll(/<loc>https:\/\/testosteronestatistics\.com([^<]*)<\/loc>/g)].map((x) => x[1] || '/');
    S.total = urls.length;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const work = async () => {
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:1440px;height:900px;border:0;opacity:0;pointer-events:none;z-index:-1'; document.body.appendChild(f);
      const load = (u) => new Promise((res) => { const t = setTimeout(() => res(false), 40000); f.onload = () => { clearTimeout(t); res(true); }; f.src = u; });
      for (let u; (u = urls.shift());) {
        const bad = (t) => S.bad.push(u + ': ' + t);
        if (!(await load(u))) { S.err.push('timeout ' + u); S.done++; continue; }
        const w = f.contentWindow, d = f.contentDocument, $ = (s, r) => (r || d).querySelector(s), $$ = (s, r) => [...(r || d).querySelectorAll(s)], url = 'https://testosteronestatistics.com' + (u === '/' ? '/' : u);
        const copied = []; try { Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { copied.push(t); return Promise.resolve(); } } }); } catch (e) { S.err.push('clipboard ' + e.message); } w.prompt = (a, t) => { copied.push('PROMPT ' + t); return null; };
        w.addEventListener('error', (e) => bad('script error ' + e.message));
        const click = (e) => e.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })), key = (k, e) => (e || d).dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        try {
          for (const a of $$('a[href^="#"]')) { const id = decodeURIComponent(a.getAttribute('href').slice(1)); count('section links'); if (id && !d.getElementById(id)) bad('no target for #' + id); }
          for (const x of $$('.faq-list details')) { x.open = true; count('answers'); if (x.offsetHeight < 50 || $$('p', x).every((p) => p.textContent.trim().length < 20)) bad('answer empty: ' + x.textContent.trim().slice(0, 40)); }
          for (const b of $$('.cite-btn')) { click(b); const t = $('.cite-out').textContent; count('citations'); if (!t.includes(url.replace(/^https:\/\//, '').replace(/\/$/, '')) || /undefined|NaN|null/.test(t) || !$('.cite-out').classList.contains('visible')) bad('citation ' + b.dataset.style + ': ' + t.slice(0, 120)); if (copied.at(-1) !== t) bad('citation not copied ' + b.dataset.style); }
          for (const a of $$('#share a[href], .share-bar a[href]')) { const h = decodeURIComponent(a.href); count('share links'); if (!h.includes('testosteronestatistics.com') || /localhost|undefined/.test(h)) bad('share link ' + h.slice(0, 120)); if (u !== '/' && !h.includes(u)) bad('share link without page ' + h.slice(0, 120)); }
          for (const b of $$('[data-copy]')) { copied.length = 0; click(b); await wait(5); count('copy buttons'); if (copied[0] !== b.getAttribute('data-copy') || !copied[0]) bad('copy button: ' + (b.getAttribute('aria-label') || b.textContent).slice(0, 60)); if (/localhost|undefined/.test(copied[0] || '')) bad('copied text: ' + copied[0].slice(0, 90)); }
          for (const p of $$('.chart-pill.is-zoom')) {
            count('zoom buttons'); click(p); let b = $('.chart-lightbox'); if (!b || !$('img', b).getAttribute('src').includes('/assets/charts/') || !$('img', b).alt) bad('zoom does not open: ' + p.getAttribute('aria-label')); if (d.activeElement !== $('.lightbox-x')) bad('focus not on close button'); key('Escape'); if ($('.chart-lightbox')) bad('Escape does not close');
            p.focus(); key('Enter', p); b = $('.chart-lightbox'); if (!b) bad('zoom with Enter: ' + p.getAttribute('aria-label')); else { click($('.lightbox-x')); if ($('.chart-lightbox')) bad('close button does not close'); if (d.activeElement !== p) bad('focus does not return'); }
          }
          for (const i of $$('img[data-zoom]')) { count('topic picture'); i.focus(); key(' ', i); const b = $('.chart-lightbox'); if (!b) bad('topic picture does not open'); else key('Escape'); }
          for (const a of $$('a[download]')) { const h = a.getAttribute('href'); if (!seen.has(h)) { const r = await fetch(h), t = /\.png|\.webp/.test(h) ? '' : await r.text(); seen.set(h, r.ok); count('downloads'); if (!r.ok) bad('download ' + h + ' ' + r.status); if (/\.json$/.test(h)) { try { JSON.parse(t); } catch { bad('no JSON: ' + h); } } if (/\.csv$/.test(h) && (t.trim().split('\n').length < 2 || /undefined|NaN|\[object/.test(t))) bad('CSV ' + h); if (/\.svg$/.test(h) && !/^<svg[\s\S]*<\/svg>\s*$/.test(t.replace(/^<\?xml[^>]*>\s*/, ''))) bad('SVG ' + h); } }
          for (const x of $$('details.chart-data')) { x.open = true; count('data tables'); if (!$$('tbody tr', x).length || /undefined|NaN/.test(x.textContent)) bad('data table empty'); }
          await wait(30); for (const t of $$('.data-table-wrap')) { count('tables'); const more = t.scrollWidth - t.clientWidth > 6; if (t.offsetWidth && more && (!t.hasAttribute('tabindex') || !t.classList.contains('has-more'))) bad('wide table without fade'); }
          // search on every page: the title of the page itself comes first
          const q = $('#shell-q'), res = $('#shell-results'), type = async (t) => { q.value = t; q.dispatchEvent(new w.Event('input', { bubbles: true })); for (let i = 0; i < 60; i++) { await wait(25); if (!res.hidden && res.innerHTML) break; } return $$('a', res); };
          if (!q) bad('no search field'); else {
            const h1 = $('h1').textContent.trim(), l = await type(h1); count('searches');
            if (/^\/(?!about|sources|contact|privacy|terms|legal|advertise)./.test(u) && !l.slice(0, 3).some((a) => a.getAttribute('href') === u)) bad('search for own title: ' + (l[0] ? l[0].getAttribute('href') : 'nothing') + ' for ' + h1);
            await type('zzqqxx'); await wait(30); if ($$('a', res).length || !/No statistics found/.test(res.textContent)) bad('search without a match');
            q.value = ''; q.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(20); if (!res.hidden) bad('empty search stays open');
          }
          const bu = $('#shell-burger'); if (!bu) bad('no menu button'); else { const a = bu.getAttribute('aria-expanded'); click(bu); if (bu.getAttribute('aria-expanded') === a) bad('menu button'); click(bu); count('menus'); }
          for (const c of $$('.lib-chip')) { click(c); count('library chips'); const n = $$('.lib-card').filter((x) => !x.hidden).length, s = +(c.textContent.match(/(\d+)\s*$/) || [])[1]; if (!n || n !== s || c.getAttribute('aria-pressed') !== 'true') bad(`chip ${c.textContent.trim()}: ${n} cards`); }
        } catch (e) { bad('test stopped: ' + e.message); }
        // phone: menu opens, Escape closes it, no sideways scrolling
        try { f.style.width = '390px'; await wait(120); const bu = $('#shell-burger'); click(bu); if (!d.body.classList.contains('shell-open')) bad('phone menu does not open'); key('Escape'); if (d.body.classList.contains('shell-open')) bad('phone menu does not close'); const so = $('#shell-search-open'); if (so) { click(so); if (!d.body.classList.contains('search-open')) bad('phone search does not open'); key('Escape'); if (d.body.classList.contains('search-open')) bad('phone search does not close'); } if (d.documentElement.scrollWidth > d.documentElement.clientWidth + 1) bad('phone scrolls sideways'); count('phone menus'); } catch (e) { bad('phone test stopped: ' + e.message); }
        f.style.width = '1440px'; S.done++;
      }
      f.remove();
    };
    await Promise.all([work(), work()]); S.fin = true;
  })().catch((e) => S.err.push(String(e)));
  return 'started';
}
