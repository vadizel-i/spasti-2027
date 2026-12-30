// Снимки всех экранов телевизора с 10 игроками и самыми длинными текстами + автоматическая проверка вёрстки.
// node tests/shots.js <папка> [1920x1080 ...]   (нужен playwright-core и установленный Chrome)
const { chromium } = require(process.env.PW || 'playwright-core'), fs = require('fs'); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const sizes = process.argv.slice(3).length ? process.argv.slice(3) : ['1280x720', '1366x768', '1920x1080', '3840x2160', '1024x768']; const N = +process.env.N || 10;
const srv = require('./serve.js')(0); const variants = require('./variants.js');
const check = () => { // координаты сцены 1920×1080
  const st = document.querySelector('#stage').getBoundingClientRect(), k = st.width / 1920, bad = [], L = [];
  const R = e => { const r = e.getBoundingClientRect(); return { l: (r.left - st.left) / k, t: (r.top - st.top) / k, r: (r.right - st.left) / k, b: (r.bottom - st.top) / k }; };
  const root = document.querySelector('#ov > *') || document.querySelector('#stage'); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode, e = n.parentElement; if (!n.nodeValue.trim() || e.closest('#tower,video,defs,[hidden]')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue; let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; if (o < .1) continue;
    const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(); if (!b.width) continue; const r = { l: (b.left - st.left) / k, t: (b.top - st.top) / k, r: (b.right - st.left) / k, b: (b.bottom - st.top) / k }, s = n.nodeValue.trim().slice(0, 30), svg = !!e.closest('svg'), emo = !!e.closest('.ava,.bag,.lv,.rl,.dg,.hav,u'), fs = parseFloat(cs.fontSize);
    if (!svg && !emo && fs < 38) bad.push('мелко ' + fs + ': ' + s);
    if (!e.closest('.y26') && (r.l < 94 || r.r > 1826 || r.t < 44 || r.b > 1040)) bad.push(`поля [${r.l | 0},${r.t | 0},${r.r | 0},${r.b | 0}]: ${s}`);
    if (!emo && !svg && !e.closest('.ten')) { const h = (r.b - r.t) * .16; L.push({ ...r, t: r.t + h, b: r.b - h, s, e }); }
  }
  for (const e of document.querySelectorAll('.y26 .sheet,#timer svg')) if (!document.querySelector('#ov > *')) L.push({ ...R(e), s: '<' + (e.closest('#timer') ? 'таймер' : '2026') + '>', e });
  const tw = document.querySelector('#tower'), bx = tw.querySelector('.box'); if (bx && +getComputedStyle(tw).opacity > .3 && !document.querySelector('#ov > *')) { const b = R(bx); for (const a of L) if (!a.e.closest('#y26,#timer,#bar,#toast') && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3) bad.push(`на башне: «${a.s}» [${a.l | 0} < ${b.r | 0}]`); }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x > 3 && y > 3) bad.push(`накладка: «${a.s}» × «${b.s}»`); }
  for (const e of root.querySelectorAll('.fit')) if (e.scrollHeight > e.clientHeight + 2) bad.push('не влезло: ' + e.textContent.slice(0, 30)); else if (e.style.overflowWrap === 'anywhere') bad.push('разорвано слово: ' + e.textContent.slice(0, 30));
  for (const e of root.querySelectorAll('.card,.o,.g,.sc li,.cgt,.door,.nom>div,.jk,.btn,.pt,.ovw')) { if (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) if (!e.matches('.door.ice')) bad.push('вылезло из рамки ' + e.className + ': ' + e.textContent.slice(0, 30)); }
  if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) bad.push('полосы прокрутки'); return [...new Set(bad)];
};
(async () => {
  await new Promise(r => srv.listening ? r() : srv.on('listening', r)); const url = `http://localhost:${srv.address().port}/index.html?broker=none&tv`;
  const b = await chromium.launch({ channel: 'chrome' }); let total = 0;
  await Promise.all(sizes.map(async sz => {
    const [w, h] = sz.split('x').map(Number), c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('response', r => { if (r.status() >= 400) { total++; console.log(sz, 'НЕ ЗАГРУЗИЛОСЬ', r.url()); } }); p.on('pageerror', e => { total++; console.log(sz, 'ОШИБКА', e.message); });
    const res = [], shot = async n => { await p.evaluate(() => document.fonts.ready); await p.evaluate(() => document.getAnimations().forEach(a => { try { const t = a.effect.getComputedTiming(); if (a.animationName !== 'gone' && t.iterations !== Infinity) a.finish(); } catch (e) { } })); await p.waitForTimeout(120); const bad = await p.evaluate(check); total += bad.length; if (bad.length) res.push('  ' + n + ': ' + bad.slice(0, 6).join(' | ')); await p.screenshot({ path: `${out}/${sz}_${n}.jpg`, type: 'jpeg', quality: 80 }); };
    await p.goto(url); await p.waitForTimeout(3500); await shot('00menu'); for (const m of ['cont', 'set']) { await p.evaluate(m => { ls.set('save', { at: TV.now(), S: { ord: ['a'], ph: 'lobby', done: [] } }); U.sel = m; menuSay(); render(); }, m); await shot('00menu5' + m); } await p.evaluate(() => { localStorage.removeItem('ny27.save'); U.sel = 'start'; menuSay(); render(); }); for (const o of ['how', 'set', 'fresh', 'nofs']) { await p.evaluate(o => openOv(o), o); await shot('01' + o); } await p.evaluate(() => closeOv());
    await p.evaluate(N => { // вечер на придуманных часах прямо в странице
      let t = new Date('2026-12-31T21:30:00').getTime(); TV.now = () => t; TV.frozen = true; CFG.rounds = [1, 2, 3, 4]; newGame(false); const E = TV.E; E.now = TV.now; const nm = ['Вильгельмина', 'Александрина', 'Максимилиана', 'Константин Ш', 'Мармеладушка', 'Екатерина Ж', 'Федя', 'Анна-Виктори', 'Жужа', 'Иммануил Щук'];
      BOTF.splice(0, 99, 'Случайно уехал в Екатеринбург вместо Ереванского аэропорта и провёл там незабываемые выхо', 'Трижды выиграл в лотерею электрический чайник и все три раза подарил его одной и той же тё', 'Подрался с голубем'); BOTJ.splice(0, 99, 'Мне обещали, что будет весело, а выдали швабру и список гостей на сорок человек', 'Ничего страшного, просто олени снова организовали профсоюз и требуют морковку мы'); BOTC.splice(0, 9, 'Очередь в поликлинике тридцать первого декабря утр');
      for (let i = 0; i < N; i++) E.join('d' + i, nm[i], null, true); for (let i = 0; i + 1 < N; i += 2) E.setPair('p' + (i + 1), 'p' + (i + 2)); E.S.cfg.rounds = [1, 2, 3, 4]; TV.bots = new Bots(E);
      window.step = (ms, bots = true) => { const till = t + ms; while (t < till) { t += 100; E.tick(); if (bots) TV.bots.tick(); } }; window.redraw = () => { foc = null; render(); fitText(); };
      window.nextPhase = () => { const k = E.S.k; let g = 0; if (E.S.ph === 'inter') { for (let i = 0; i < 3; i++) { const q = E.S.ord[i], m = E.p(q).ms.find(x => !x.st); if (m && E.S.pi < 3) E.do(q, { a: 'm.done', m: m.m, who: E.S.ord[(i + 3) % E.S.ord.length] }); } E.do('TV', { a: 'c.next', k }); } while (E.S.k === k && g++ < 9000) step(100); return E.S.ph; };
    }, N);
    for (const [i, n] of [[0, '02empty'], [1, '02one'], [99, '02lobby']]) { await p.evaluate(i => { window._o = window._o || TV.E.S.ord; TV.E.S.ord = _o.slice(0, i); redraw(); }, i); await shot(n); } await p.evaluate(() => { TV.E.do('TV', { a: 'c.start' }); });
    const seen = {}; let nv = 0, i = 3, guard = 0, ph = 'rules';
    while (ph !== 'title' && guard++ < 260) {
      const id = await p.evaluate(() => { const S = TV.E.S; return S.ph + (S.ph === 'rules' ? S.round : S.ph === 'inter' ? S.pi : S.ph.startsWith('f.') && S.D.L ? S.D.L.type : ''); });
      if (!seen[id]) { seen[id] = 1; await p.evaluate(() => { const S = TV.E.S; if (S.T.end) step(Math.min(3500, S.dur * .3)); if (S.ph === 'inter') { for (let i = 0; i < 2; i++) { const q = S.ord[i], m = TV.E.p(q).ms.find(x => !x.st); if (m) TV.E.do(q, { a: 'm.done', m: m.m, who: S.ord[i + 4] || S.ord[2] }); } } redraw(); }); await shot(String(i++).padStart(2, '0') + id.replace('.', '-')); const [cnt, bad] = await p.evaluate(`(${variants})(${JSON.stringify(String(check))})`); nv += cnt; total += bad.length; if (bad.length) res.push('  ' + id + ' тексты: ' + bad.slice(0, 8).join(' | ')); }
      ph = await p.evaluate(() => { if (TV.E.S.ph === 'count') { const S = TV.E.S; S.midnight = TV.now() + 9000; S.fake = true; redraw(); } return TV.E.S.ph; }); if (ph === 'count' && !seen.ten) { seen.ten = 1; await shot(String(i++) + 'ten'); }
      ph = await p.evaluate(() => { const r = nextPhase(); redraw(); return r; });
    }
    await shot('99title'); console.log(sz + ': экранов ' + (i + 5) + ', подстановок текста ' + nv + (res.length ? '\n' + res.join('\n') : ', замечаний нет'));
  }));
  await b.close(); console.log('Всего замечаний:', total); process.exit(total ? 1 : 0);
})().catch(e => { console.log(e); process.exit(2); });
