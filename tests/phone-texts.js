// Все тексты из content.js на узком телефоне 360×640: слова не рвутся, ничего не вылезает.
const { chromium } = require(process.env.PW || 'playwright-core'), srv = require('./serve.js')(0), out = process.argv[2];
(async () => {
  await new Promise(r => srv.listening ? r() : srv.on('listening', r)); const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ channel: 'chrome' }), c = await b.newContext(), tv = await c.newPage(), p = await c.newPage(); await p.setViewportSize({ width: 360, height: 640 }); let bad = 0, n = 0;
  await tv.goto(base + 'index.html?tv&broker=none'); await tv.waitForTimeout(300); await tv.evaluate(() => { CFG.rounds = [1, 2, 3, 4]; newGame(false); }); const room = await tv.evaluate(() => TV.E.S.room);
  await p.goto(base + 'play.html?broker=none&r=' + room); await p.waitForSelector('#name'); await p.fill('#name', 'Вильгельмина'); await p.click('[data-a=join]'); await p.waitForSelector('.t-lobby');
  await tv.evaluate(() => { for (let i = 0; i < 6; i++) TV.E.join('b', 'Бот' + i, null, true); TV.E.begin(); });
  const texts = await tv.evaluate(() => ({ SPEC, JOKE, JOKEF, QUIZ, BLITZ: BLITZ.map(x => x[0]), MISS, DOORS })), seen = {};
  for (let g = 0; g < 400; g++) {
    const st = await tv.evaluate(() => [TV.E.S.ph, TV.E.S.k]); if (st[0] === 'f.lock') break; await p.waitForFunction(k => view() && view().k >= k, st[1], { timeout: 5000 }).catch(() => { });
    const r = await p.evaluate(({ T, seen }) => {
      const v = view(), s = v.scr, bad = [], id = v.ph + '.' + s.t; let n = 0; if (seen[id]) return [id, 0, []];
      const go = t => { document.querySelector('#app')._h = null; draw(); n++; const e = []; if (document.documentElement.scrollWidth > innerWidth) e.push('шире экрана'); for (const x of document.querySelectorAll('#app button,#app h1,#app h2,#app p,#app label,#app .ends b,#app li')) { if (x.clientWidth && x.scrollWidth > x.clientWidth + 1) e.push('вылез: ' + x.textContent.slice(0, 30));
        const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT); while (w.nextNode()) for (const m of w.currentNode.nodeValue.matchAll(/[а-яёa-z]{2,}/gi)) { const q = document.createRange(); q.setStart(w.currentNode, m.index); q.setEnd(w.currentNode, m.index + m[0].length); if (new Set([...q.getClientRects()].map(z => Math.round(z.top))).size > 1) e.push('разорвано: ' + m[0]); } } if (e.length) bad.push(t.slice(0, 40) + ' → ' + [...new Set(e)].join(', ')); };
      go(id); const o = JSON.parse(JSON.stringify(s));
      if (s.spec) for (const x of T.SPEC) { s.spec = x; go(x.join('/')); }
      if (/^r3/.test(v.ph)) for (const x of [...T.JOKE, ...T.JOKEF]) { if (s.f && s.f.length) s.f.forEach(f => { if (f.l) f.l = x; }); if (s.h) s.h = x; go(x); }
      if (v.ph === 'r4.q') for (const q of T.QUIZ) { s.h = q[0]; s.o = [q[1], ...q[2]]; go(q[0]); }
      if (v.ph === 'r4.b') for (const x of T.BLITZ) { s.h = x; go(x); }
      if (v.ph === 'inter') { A.sheet = 'ms'; v.ms.forEach(m => m.st = 0); for (const x of T.MISS) { v.ms[0].t = x; go(x); } A.sheet = null; }
      Object.assign(s, o); draw(); return [id, n, bad];
    }, { T: texts, seen });
    if (r[1] && !seen[r[0]]) { seen[r[0]] = 1; n += r[1]; bad += r[2].length; if (r[2].length) console.log(r[0] + ':\n  ' + r[2].slice(0, 8).join('\n  ')); if (out) await p.screenshot({ path: `${out}/pt_${r[0].replace(/\W/g, '-')}.png` }); }
    await tv.evaluate(() => { act('next'); }); await tv.waitForTimeout(120);
  }
  console.log(`экраны: ${Object.keys(seen).join(' ')}\nподстановок ${n}, замечаний ${bad}`); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('СБОЙ', e.message.slice(0, 400)); process.exit(2); });
