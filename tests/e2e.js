// Сквозная проверка в браузере: телевизор + телефоны-вкладки, ответы настоящими нажатиями,
// перезагрузка телевизора и телефона в каждой фазе.  node tests/e2e.js <папка> <раунд 1-4> [телефонов] [real]
const { chromium } = require(process.env.PW || 'playwright-core'), fs = require('fs'), assert = require('assert');
const [, , out, R, NN, BR] = process.argv, n = +NN || 4, srv = require('./serve.js')(0); fs.mkdirSync(out, { recursive: true });
const real = BR === 'real', q = real ? '' : '&broker=none', NAMES = ['Аня', 'Боря', 'Вильгельмина', 'Гоша', 'Даша', 'Егор', 'Жужа', 'Зина'];
const monkey = () => { // жмёт то, что видит, как обычный гость
  const F = ['Проспал свой день рождения', 'Доехал на велосипеде до моря и обратно', 'Приручил соседскую ворону по имени Галя'];
  const c = s => { const e = document.querySelector(s); if (e && !e.disabled) { e.click(); return true; } };
  window._mk = setInterval(() => {
    const v = view(); if (!v || !v.scr || v.paused) return; if (A.cover) return c('[data-a=uncover]');
    if (!needs(v) || (A.opt[key(v)] !== undefined && v.scr.t !== 'dial')) return; const s = v.scr.t;
    if (s === 'text' || s === 'clue') { document.querySelectorAll('#app textarea').forEach((t, i) => { t.value = F[(i + v.me.id.charCodeAt(1)) % 3]; t.dispatchEvent(new Event('input', { bubbles: true })); }); return c('[data-a=text],[data-a=clue]'); }
    if (s === 'ok') return c('[data-a=ok]');
    if (s === 'dial') { const r = document.querySelector('#rng'); r.value = 20 + Math.random() * 60; r.dispatchEvent(new Event('input', { bubbles: true })); return setTimeout(() => c('[data-a=ready]'), 400); }
    if (s === 'pick' || s === 'num' || s === 'doors') { const b = [...document.querySelectorAll('[data-a=pick]:not(:disabled)')]; return b.length && b[Math.random() * b.length | 0].click(); }
    if (s === 'tf') return c('[data-a=tf]');
  }, 700);
};
(async () => {
  await new Promise(r => srv.listening ? r() : srv.on('listening', r));
  const base = process.env.SITE || `http://localhost:${srv.address().port}/`, b = await chromium.launch({ channel: 'chrome' }), errs = [], t0 = Date.now(), T = m => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + 'с ' + m);
  const loss = +process.env.LOSS || 0, lossy = p => loss && p.on('load', () => p.evaluate(l => { const o = Net.prototype.recv; Net.prototype.recv = function (...a) { if (Math.random() < l) return; return o.apply(this, a); }; }, loss).catch(() => { })); // LOSS=0.25 теряет каждое четвёртое сообщение
  const hook = (p, w) => { lossy(p); return p.on('crash', () => T('!!! вкладка упала: ' + w)) && p.on('pageerror', e => errs.push(w + ': ' + e.message + (e.stack || '').split('\n')[1])); };
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), tv = await c.newPage(); hook(tv, 'ТВ');
  await tv.addInitScript(r => localStorage.setItem('ny27.cfg', JSON.stringify({ vol: 0, rounds: [r], len: 'normal', inset: 0 })), +R);
  await tv.goto(base + 'index.html?tv' + q); await tv.waitForTimeout(500); await tv.keyboard.press('Enter'); await tv.waitForFunction(() => TV.E); const room = await tv.evaluate(() => TV.E.S.room);
  const ph = []; for (let i = 0; i < n; i++) { const cx = real ? await b.newContext({ hasTouch: true, isMobile: true }) : c, p = await cx.newPage(); hook(p, 'тел' + i); await p.setViewportSize(+R % 2 ? { width: 360, height: 640 } : { width: 390, height: 844 }); ph.push(p); }
  await Promise.all(ph.map(async (p, i) => { await p.goto(base + 'play.html?r=' + room + q); await p.waitForSelector('#name', { timeout: 20000 }); await p.fill('#name', NAMES[i]); await p.click('[data-a=join]'); await p.waitForSelector('.t-lobby', { timeout: 20000 }); }));
  T(`вошли ${n}, серверов у ТВ: ` + await tv.evaluate(() => TV.up)); assert.equal(await tv.evaluate(() => TV.E.S.ord.length), n);
  await ph[0].waitForSelector('[data-a=pair]'); await ph[0].click('[data-a=pair]'); await tv.waitForFunction(() => TV.E.S.ord.some(i => TV.E.p(i).pair)); await ph[0].waitForTimeout(300); await ph[0].screenshot({ path: `${out}/p${R}_lobby.png` });
  const capName = await tv.evaluate(() => TV.E.nm(TV.E.capId())), cp = ph[NAMES.indexOf(capName)]; await cp.click('.capm'); await tv.waitForFunction(() => TV.E.S.ph === 'rules'); T('капитан ' + capName + ' начал с телефона');
  const seen = {}, st = () => tv.evaluate(() => ({ ph: TV.E.S.ph, k: TV.E.S.k, L: TV.E.S.D.L && TV.E.S.D.L.type, left: TV.E.left() })); let guard = 0, x = await st();
  const small = async (p, id) => { const bad = await p.evaluate(() => { const r = []; if (document.documentElement.scrollWidth > innerWidth + 1) r.push('ширина ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('#app button,#app h1,#app p')) if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) r.push('не влез: ' + e.textContent.slice(0, 24)); return r; }); if (bad.length) errs.push(`телефон ${id}: ` + bad.join('; ')); };
  while (x.ph !== 'title' && guard++ < 1500) {
    const id = x.ph + (x.ph === 'f.lock' ? x.L : '');
    if (!seen[id]) {
      seen[id] = 1; await tv.waitForTimeout(real ? 900 : 350); await Promise.all(ph.map((p, i) => p.screenshot({ path: `${out}/p${R}_${id.replace('.', '-')}_${i}.png` }))); for (const p of ph) await small(p, id);
      if (!['count', 'strike'].includes(x.ph)) { // перезагрузка обоих
        const wr = id === 'r1.write' || id === 'r3.write'; if (wr && await ph[1].$('#app textarea')) await ph[1].fill('#app textarea', 'Черновик');
        const a = await st(); if (a.k === x.k) {
          const l0 = a.left, w0 = Date.now(); await Promise.all([tv.reload(), ph[1].reload()]); await tv.waitForFunction(() => window.TV && TV.E, null, { timeout: 9000 }); const z = await st();
          assert(z.k >= a.k, 'после перезагрузки откатились с ' + a.ph + ' на ' + z.ph); if (z.k > a.k) { assert(!l0 || l0 > Date.now() - w0 + 1000, 'экран сменился сам: сгорел таймер ' + a.ph); } if (z.k > a.k) T('  (пока грузился, все ответили: ' + a.ph + ' → ' + z.ph + ')'); else if (l0) assert(z.left > l0 - (Date.now() - w0) - 500, 'время сгорело');
          const okk = await ph[1].waitForFunction(k => typeof view === 'function' && view() && view().k === k, z.k, { timeout: 15000 }).then(() => 1, () => 0); if (!okk && (await st()).k === z.k) errs.push('телефон не вернулся в ' + id);
          if (wr && okk) assert.equal(await ph[1].inputValue('#app textarea'), 'Черновик', 'черновик пропал');
        }
      }
      T(id + ' ок'); const hold = R % 2 && !seen['r' + R + '.write']; if (hold) await ph[1].click('[data-a=ok]').catch(() => { }); // второй телефон ждёт проверки черновика
      for (const p of ph) if (!(hold && p === ph[1])) await p.evaluate(`window._mk||(${monkey})()`);
    }
    if (x.ph === 'inter' || /reveal|ans$|frz|dash|bres|fin$|open|won/.test(x.ph)) {
      if (x.ph === 'inter' && !seen.ms) {
        seen.ms = 1; const p = ph[2]; await p.click('[data-v=ms]'); await p.waitForSelector('.ms'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/p${R}_miss.png` }); await p.click('[data-a=mdone]'); await p.waitForSelector('[data-a=mwho]'); await p.click('[data-a=mwho]'); await tv.waitForFunction(() => TV.E.S.caught.length); await p.click('.sh [data-a=shut]');
        await cp.click('[data-v=cap]'); await cp.waitForSelector('.sh'); await cp.waitForTimeout(300); await cp.screenshot({ path: `${out}/p${R}_cap.png` }); await cp.evaluate(() => { A.sheet = null; draw(); });
      }
      if (x.ph === 'inter') await cp.click('.capm').catch(() => { }); else { await tv.waitForTimeout(400); await tv.evaluate(() => act('next')); } await tv.waitForTimeout(real ? 700 : 250);
    }
    if (x.ph === 'f.lock') {
      const L = await tv.evaluate(() => { const S = TV.E.S, L = S.D.L; return { t: L.type, at: L.at, seq: (L.seq || []).map(q => S.P[q.id].name), code: (L.code || []).join(''), pad: L.pad && S.P[L.pad].name }; });
      if (L.t === 1 && L.at < L.seq.length) await ph[NAMES.indexOf(L.seq[L.at])].evaluate(() => { const e = document.querySelector('.lvr:not([disabled])'); if (e) e.click(); });
      if (L.t === 2) {
        const p = ph[NAMES.indexOf(L.pad)]; if (!seen.buy) { seen.buy = 1; if (await tv.evaluate(() => TV.E.pool()) >= 15) { await p.click('.buy [data-v=time]'); await tv.waitForFunction(() => TV.E.S.spent >= 15, null, { timeout: 6000 }); T('30 секунд куплены'); } }
        for (const d of L.code) await p.evaluate(d => { const e = document.querySelector(`[data-a=key][data-v="${d}"]`); if (e) e.click(); }, d); await p.evaluate(() => { const e = document.querySelector('[data-v="ОК"]'); if (e) e.click(); });
      }
      if (L.t === 3) { const w = await tv.evaluate(() => { const L = TV.E.S.D.L; return L.show ? null : L.cur.pid; }); if (w) for (const p of ph) await p.evaluate(w => { const e = document.querySelector(`[data-a=pick][data-v="${w}"]`); if (e && !e.classList.contains('on')) e.click(); }, w); }
      if (L.t === 4) { await Promise.all(ph.map(p => p.evaluate(() => { const h = document.querySelector('#hold'); if (h && !A.holdOn) h.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); }))); if (!seen.h) { seen.h = 1; await ph[0].waitForTimeout(700); await ph[0].screenshot({ path: `${out}/p${R}_hold.png` }); } }
      await tv.waitForTimeout(500);
    }
    if (x.ph === 'count' && !seen.mid) { seen.mid = 1; await tv.evaluate(() => { TV.E.S.midnight = TV.now() + 6000; TV.E.S.fake = true; }); }
    if (x.ph === 'strike' && !seen.st) { seen.st = 1; await tv.waitForTimeout(3500); await tv.screenshot({ path: `${out}/tv${R}_strike.png` }); await tv.evaluate(() => { TV.E.S.T.end = TV.now(); }); }
    await tv.waitForTimeout(150); x = await st();
  }
  await tv.waitForTimeout(700); await ph[0].screenshot({ path: `${out}/p${R}_title.png` }); assert.equal(x.ph, 'title', 'не дошли до титула: ' + x.ph);
  const f = await tv.evaluate(() => [TV.E.S.spent, TV.E.S.ord.map(i => TV.E.p(i).score)]); T('титул; искры ' + f[1].join(' ') + '; потрачено ' + f[0]);
  await b.close(); if (errs.length) { console.log('ОШИБКИ:\n' + [...new Set(errs)].slice(0, 15).join('\n')); process.exit(1); } console.log('Раунд ' + R + ': всё чисто'); process.exit(0);
})().catch(e => { console.log('СБОЙ', e.message.slice(0, 600), (e.stack || '').split('\n').find(l => l.includes('e2e.js'))); process.exit(2); });
