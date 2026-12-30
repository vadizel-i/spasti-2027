// То, на чём спотыкаются живые гости: русский код, «Дальше» под руку, пауза на полуслове, забытая кнопка, пропавший интернет.
// node tests/people.js [папка для снимков]
const { chromium } = require(process.env.PW || 'playwright-core'), assert = require('assert'), fs = require('fs'), srv = require('./serve.js')(0), out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
(async () => {
  await new Promise(r => srv.listening ? r() : srv.on('listening', r)); const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ channel: 'chrome' }), errs = [], c = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = async w => { const p = await c.newPage(); p.on('pageerror', e => errs.push(w + ': ' + e.message)); return p; }, shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });
  const tv = await pg('ТВ'); await tv.goto(base + 'index.html?tv&broker=none'); await tv.waitForTimeout(400); await tv.keyboard.press('Enter'); await tv.waitForFunction(() => TV.E); const room = await tv.evaluate(() => TV.E.S.room), ph = [];
  for (const n of ['Аня', 'Боря', 'Вера', 'Гоша']) {
    const p = await pg(n); await p.setViewportSize({ width: 360, height: 640 });
    if (!ph.length) { // код набирают на русской клавиатуре
      await p.goto(base + 'play.html?broker=none'); await p.evaluate(() => sessionStorage.clear()); await p.waitForSelector('#room'); await p.fill('#room', 'АВ'); await p.click('[data-a=room]'); await p.waitForSelector('.err');
      await p.fill('#room', [...room.toLowerCase()].map(x => 'авсенкмртх'['abcehkmptx'.indexOf(x)] || x).join('')); assert.equal(await p.$('.err'), null, 'ошибка про код не исчезла'); await shot(p, 'code'); await p.click('[data-a=room]');
    } else await p.goto(base + 'play.html?broker=none&r=' + room);
    await p.waitForSelector('#name', { timeout: 9000 }); await p.fill('#name', n); await p.click('[data-a=join]'); await p.waitForSelector('.t-lobby'); ph.push(p);
  }
  console.log('✓ код русскими буквами подходит, неполный объясняет, что не так'); const [A1, B1, C1, D1] = ph, st = () => tv.evaluate(() => ({ ph: TV.E.S.ph, k: TV.E.S.k })), until = x => tv.waitForFunction(x => TV.E.S.ph === x, x, { timeout: 9000 });
  await tv.evaluate(() => act('next')); await until('rules'); for (const p of ph) await p.click('[data-a=ok]'); await until('r1.write');
  await B1.waitForSelector('#app textarea'); const fill = async (p, t) => { const a = await p.$$('#app textarea'); for (let i = 0; i < t.length; i++) await a[i].fill(t[i]); };
  await fill(B1, ['Черновик раз', 'Черновик два', 'Черновик три']); await tv.evaluate(() => act('pause')); await B1.waitForSelector('.pau'); await tv.evaluate(() => act('resume')); await B1.waitForSelector('#app textarea'); assert.equal(await B1.inputValue('#app textarea'), 'Черновик раз', 'пауза стёрла текст');
  await A1.click('[data-v=cap]'); await A1.click('.sh [data-v="c.next"]'); await until('r1.vote'); assert.deepEqual(await tv.evaluate(() => TV.E.S.D.q.map(i => TV.E.nm(i))), ['Боря'], 'черновик Бори не дошёл'); console.log('✓ капитан нажал «Дальше», а недописанный черновик всё равно попал в игру');
  await C1.waitForSelector('.ops .ab'); await shot(C1, 'vote'); // пауза в момент ответа: телефон не врёт, что ответ принят
  await tv.evaluate(() => { TV.E.pause(true); }); await C1.evaluate(() => { A.opt[key(view())] = 0; send({ a: 'vote', v: 0 }); }); await C1.waitForFunction(() => A.opt[key(view())] === undefined, null, { timeout: 5000 }); await tv.evaluate(() => { TV.E.pause(false); }); await C1.waitForSelector('.ops button:not(.on)'); await C1.click('.ops button'); await tv.waitForFunction(() => Object.keys(TV.E.S.D.cur.votes).length === 1); console.log('✓ ответ, попавший в паузу, можно дать заново');
  // экран сменился сам, а рука уже жмёт «Дальше»
  await tv.mouse.move(300, 300); await tv.waitForTimeout(800); const k = (await st()).k; await tv.evaluate(() => { const b = document.querySelector('#bar [data-act=next]'); b.click(); document.querySelector('#bar [data-act=next]').click(); }); assert.equal((await st()).k, k + 1, 'двойное нажатие перескочило экран'); console.log('✓ двойное «Дальше» не перескакивает через ответ');
  // раунд 2: составы команд
  await tv.evaluate(() => { TV.E.S.round = 2; TV.E.startRound(); TV.E.dirty = true; }); await tv.waitForSelector('.tms'); await B1.waitForFunction(() => /Твоя команда/.test(document.body.innerText)); await shot(tv, 'teams'); for (const [i, p] of ph.entries()) await shot(p, 'team' + i); console.log('✓ в раунде 2 видно, кто с кем в команде');
  await tv.evaluate(() => { const E = TV.E; HOST.on = (o => function (m) { return window._mute ? 0 : o.call(this, m); })(HOST.on); window._mute = 1; E.S.round = 4; E.startRound(); E.S.ord.forEach(i => E.p(i).seen -= 600000); }); await tv.waitForSelector('#net p'); await tv.waitForTimeout(900); await tv.mouse.move(310, 320); const kk = (await st()).k; await tv.click('#bar [data-act=next]'); assert.equal((await st()).k, kk + 1, '«Дальше» не работает без телефонов'); await tv.evaluate(() => { window._mute = 0; }); console.log('✓ телефоны пропали, а «Дальше» на телевизоре работает');
  // замок «Вместе»: после открытия телефоны замолкают
  await tv.evaluate(() => { const E = TV.E; E.S.round = 5; E.startRound(); E.S.D.li = E.S.D.locks.length - 2; PH['f.open'].next(E); E.dirty = true; }); for (const p of ph) { await p.waitForSelector('#hold'); } await shot(D1, 'hold'); await tv.evaluate(() => { window._soft = 0; const o = HOST.on; HOST.on = function (m) { if (m.t === 'soft') window._soft++; return o.call(this, m); }; });
  for (const p of ph) await p.evaluate(() => document.querySelector('#hold').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }))); await until('f.open'); await tv.waitForTimeout(500); await tv.evaluate(() => { window._soft = 0; }); await tv.waitForTimeout(1500); assert.equal(await tv.evaluate(() => window._soft), 0, 'кнопка «держи» продолжает слать сигналы'); console.log('✓ после замка «Вместе» телефоны молчат');
  // интернет пропал
  await tv.evaluate(() => { TV.E.S.round = 1; TV.E.startRound(); BROKERS.push({ url: 'x' }); downAt = Date.now() - 9000; net(); }); assert.match(await tv.textContent('#net'), /Нет интернета/); await shot(tv, 'net'); await tv.evaluate(() => { TV.up = 1; net(); }); assert.equal(await tv.textContent('#net'), ''); console.log('✓ телевизор говорит, что нет интернета');
  await b.close(); if (errs.length) { console.log('ОШИБКИ', errs.slice(0, 8)); process.exit(1); } console.log('Готово'); process.exit(0);
})().catch(e => { console.log('СБОЙ', e.message.slice(0, 500), (e.stack || '').split('\n').find(l => l.includes('people.js'))); process.exit(2); });
