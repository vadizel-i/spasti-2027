// Репетиция с двух устройств: телевизор, два телефона, остальные боты. От лобби до титула, один раунд и финал.
// node tests/duo.js <папка> <раунд 1-4> [телефонов]     SITE=https://… играет на опубликованном сайте через настоящие серверы
const { chromium } = require(process.env.PW || 'playwright-core'), assert = require('assert'), fs = require('fs'), srv = require('./serve.js')(0); const [, , out, R = '1', NN] = process.argv, n = +NN || 2; fs.mkdirSync(out, { recursive: true });
const guest = () => { // обычный гость: жмёт то, что просит экран
  const F = ['Проспал свой день рождения', 'Доехал на велосипеде до моря', 'Приручил соседскую ворону'], c = s => { const e = document.querySelector(s); if (e && !e.disabled) { e.click(); return 1; } };
  window._g = setInterval(() => {
    const v = view(); if (!v || !v.scr || v.paused) return; const s = v.scr.t, q = s2 => [...document.querySelectorAll(s2)];
    if (s === 'hold') { const h = document.querySelector('#hold'); if (h && !A.holdOn) h.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); return; }
    if (!needs(v) || (A.opt[key(v)] !== undefined && s !== 'dial')) return;
    if (s === 'text' || s === 'clue') { q('#app textarea').forEach((t, i) => { t.value = F[i % 3]; t.dispatchEvent(new Event('input', { bubbles: true })); }); return c('[data-a=text],[data-a=clue]'); }
    if (s === 'ok') return c('[data-a=ok]'); if (s === 'tf') return c('[data-a=tf]'); if (s === 'dial') return c('[data-a=ready]');
    if (['pick', 'num', 'doors'].includes(s)) { const b = q('[data-a=pick]:not(:disabled)'); return b.length && b[Math.random() * b.length | 0].click(); }
  }, 600);
};
(async () => {
  await new Promise(r => srv.listening ? r() : srv.on('listening', r)); const site = process.env.SITE, base = site || `http://localhost:${srv.address().port}/`, bq = site ? '' : '&broker=none', b = await chromium.launch({ channel: 'chrome' }), errs = [], t0 = Date.now(), c0 = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const hook = (p, w) => { p.on('pageerror', e => errs.push(w + ': ' + e.message)); return p; }, tv = hook(await c0.newPage(), 'ТВ'); await tv.addInitScript(r => localStorage.setItem('ny27.cfg', JSON.stringify({ vol: 0, rounds: [r], len: 'normal', inset: 0 })), +R);
  await tv.goto(base + 'index.html?tv' + bq); await tv.waitForTimeout(500); await tv.keyboard.press('ArrowDown'); await tv.keyboard.press('Enter'); await tv.waitForFunction(() => TV.E); assert(await tv.evaluate(() => TV.E.S.demo), 'это не репетиция'); const room = await tv.evaluate(() => TV.E.S.room), ph = [];
  for (let i = 0; i < n; i++) { const p = hook(await (site ? await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }) : c0).newPage(), 'тел' + i); await p.setViewportSize({ width: 390, height: 844 }); await p.goto(base + 'play.html?r=' + room + bq); await p.waitForSelector('#name', { timeout: 20000 }); await p.fill('#name', 'Гость' + (i + 1)); await p.click('[data-a=join]'); await p.waitForSelector('.t-lobby', { timeout: 20000 }); ph.push(p); }
  assert.deepEqual(await tv.evaluate(() => [TV.E.S.ord.length, TV.E.S.ord.filter(i => !TV.E.p(i).bot).length, TV.E.nm(TV.E.capId())]), [4, n, 'Гость1'], 'в комнате должны быть гости и боты, всего четверо'); await tv.waitForTimeout(400); await tv.screenshot({ path: `${out}/lobby.png` });
  await ph[0].click('.capm'); await tv.waitForFunction(() => TV.E.S.ph === 'rules'); assert(await tv.evaluate(() => TV.E.S.dur) >= 40000, 'таймеры ускорены, живой человек не успеет'); for (const p of ph) await p.evaluate(`(${guest})()`);
  const seen = {}; let x, g = 0; do {
    x = await tv.evaluate(() => { const S = TV.E.S, L = S.D.L; return { ph: S.ph, L: L && L.type, at: L && L.at, s: (L && L.type === 1 && L.seq[L.at] && TV.E.nm(L.seq[L.at].id)) || '', pad: L && L.type === 2 && TV.E.nm(L.pad), code: L && L.type === 2 && L.code.join(''), who: L && L.type === 3 && !L.show && L.cur.pid }; });
    const id = x.ph + (x.ph === 'f.lock' ? x.L : ''); if (!seen[id]) { seen[id] = Math.round((Date.now() - t0) / 1000) || 1; await tv.waitForTimeout(300); if (x.ph === 'f.lock') await tv.screenshot({ path: `${out}/${id}.png` }); }
    if (/reveal|ans$|frz|dash|bres|fin$|open|won/.test(x.ph)) await tv.evaluate(() => act('next')); if (x.ph === 'inter') await ph[0].click('.capm').catch(() => { });
    const me = w => ph[+String(w).replace('Гость', '') - 1]; if (x.ph === 'f.lock' && x.L === 1 && me(x.s)) await me(x.s).evaluate(() => { const e = document.querySelector('.lvr:not([disabled])'); if (e) e.click(); });
    if (x.ph === 'f.lock' && x.L === 2 && me(x.pad)) await me(x.pad).evaluate(cd => { A.pad = ''; for (const d of cd) { const e = document.querySelector(`[data-a=key][data-v="${d}"]`); if (e) e.click(); } const o = document.querySelector('[data-v="ОК"]'); if (o) o.click(); }, x.code);
    if (x.who) for (const p of ph) await p.evaluate(w => { const e = document.querySelector(`[data-a=pick][data-v="${w}"]`); if (e && !e.disabled && !e.classList.contains('on')) e.click(); }, x.who);
    if (x.ph === 'count' && !seen.mid) { seen.mid = 1; await tv.evaluate(() => { TV.E.S.midnight = Math.min(TV.E.S.midnight, TV.now() + 6000); }); }
    if (x.ph === 'strike' && !seen.end) { seen.end = 1; await tv.waitForTimeout(1500); await tv.evaluate(() => { TV.E.S.T.end = TV.now(); }); } await tv.waitForTimeout(250);
  } while (x.ph !== 'title' && Date.now() - t0 < 170000 && g++ < 2000);
  assert.equal(x.ph, 'title', 'не дошли до титула, застряли в ' + x.ph + ' ' + JSON.stringify(seen)); await ph[0].waitForFunction(() => view().ph === 'title'); await b.close(); if (errs.length) { console.log('ОШИБКИ', errs.slice(0, 6)); process.exit(1); } console.log(`✓ репетиция, телефонов ${n}, раунд ${R} и финал: ${((Date.now() - t0) / 1000).toFixed(0)} с; экраны: ${Object.keys(seen).filter(k => !['end', 'mid'].includes(k)).map(k => k + '@' + seen[k]).join(' ')}`); process.exit(0);
})().catch(e => { console.log('СБОЙ', e.message.slice(0, 400), (e.stack || '').split('\n').find(l => l.includes('duo.js'))); process.exit(2); });
