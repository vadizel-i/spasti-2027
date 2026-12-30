// Полные вечера на виртуальных часах: node tests/sim.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = ['util', 'content', 'engine', 'views', 'bots'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n;');
const ctx = vm.createContext({ URLSearchParams, crypto, console, Math, module: {} });
vm.runInContext(src + ';Object.assign(globalThis,{Engine,Bots,viewFor,PH,QUIZ,GL,OFFLINE_MS})', ctx);
const { Engine, Bots, viewFor } = ctx;

function evening({ n, pairs = 0, demo = false, len = 'normal', rounds = [1, 2, 3, 4], start = '2026-12-31T21:30:00', leave, reload, silent, stopCap, name, onPhase, noise }) {
  let t = new Date(start).getTime(); const now = () => t, mid = new Date('2027-01-01T00:00:00').getTime();
  let E = new Engine({ room: 'TEST', demo, cfg: { len, rounds }, midnight: mid, now }), B = new Bots(E); const log = [], problems = [];
  for (let i = 0; i < n; i++) E.join('d' + i, 'Игрок' + i, null, true);
  for (let i = 0; i < pairs; i++) E.setPair('p' + (2 * i + 1), 'p' + (2 * i + 2));
  const inPh = {}; let last = '', lastT = t, steps = 0, vsize = 0;
  const secrets = () => { // ни один вид не содержит чужих секретов
    for (const id of E.S.ord) {
      const v = viewFor(E, id), s = JSON.stringify(v), S = E.S, d = S.D, c = d.cur; vsize = Math.max(vsize, s.length);
      if (S.ph === 'r1.vote') assert(!/"lie"/.test(s), 'ложь видна');
      if ((S.ph === 'r2.clue' || S.ph === 'r2.guess' || S.ph === 'r2.bet') && id !== c.pid) assert(!/target/.test(s), 'цель видна');
      if (S.ph === 'r4.q') assert(!('ok' in v.scr) && !v.scr.right, 'ответ виден');
      if (S.ph === 'r3.vote') assert(!JSON.stringify(v.scr).match(/"p\d+"/), 'автор виден');
      if (S.ph === 'f.lock' && d.L.type === 1 && v.scr.clue && S.ord.length >= 3 && d.L.seq.length >= 3) assert(!v.scr.clue.includes(v.scr.g), 'подсказка про свой рычаг');
      if (S.ph === 'f.lock' && d.L.type === 2) assert(d.L.code.every(x => x >= 0 && x <= 9), 'цифра вне 0–9');
      for (const m of v.ms) assert(E.p(id).ms.some(x => x.m === m.m));
    }
  };
  while (E.S.ph !== 'title' && steps++ < 400000) {
    t += 200; E.tick(); if (!silent) B.tick();
    if (E.S.ph === 'lobby') E.do('TV', { a: 'c.start', k: E.S.k });
    if (E.S.ph === 'inter' && t - E.S.T.start > (noise ? 90000 : 60000)) E.do('TV', { a: 'c.next', k: E.S.k });
    if (Math.random() < .0008 && E.S.started) { const p = E.S.P[ctx.pick ? ctx.pick(E.S.ord) : E.S.ord[0]]; const m = p.ms.find(x => !x.st), w = E.S.ord.find(i => i !== p.id && i !== p.pair); if (m) E.do(p.id, { a: 'm.done', m: m.m, who: w }); }
    if (E.S.k + E.S.ph !== last) {
      inPh[E.S.ph] = (inPh[E.S.ph] || 0) + 1; last = E.S.k + E.S.ph; log.push([E.S.ph, E.S.round, t]); secrets();
      if (leave && leave.ph === E.S.ph && !leave.done) { leave.done = true; leave.at = t + 1500; }
      if (reload) { const saved = JSON.stringify(E.S), at = t; t += 4000; E = new Engine({ state: JSON.parse(saved), now }); E.wake(at); B = new Bots(E); secrets(); }
      onPhase && onPhase(E);
    } else if (steps % 25 === 0) secrets();
    if (leave && leave.at && t >= leave.at) { E.S.P[leave.id].bot = false; E.S.P[leave.id].seen = t - 99999; E.dirty = true; leave.at = 0; }
  }
  assert.equal(E.S.ph, 'title', name + ': вечер не дошёл до конца, застрял в ' + E.S.ph);
  const f = ph => (log.find(x => x[0] === ph) || [])[2]; const S = E.S;
  const r = [1, 2, 3, 4, 5].map(k => { const a = log.filter(x => x[1] === k && !['inter', 'count', 'strike', 'title'].includes(x[0])); if (!a.length) return '-'; const e = log[log.indexOf(a[a.length - 1]) + 1]; return ((e[2] - a[0][2]) / 60000).toFixed(1); });
  const hm = x => x ? new Date(x).toTimeString().slice(0, 8) : '-';
  console.log(`✓ ${name}: раунды ${r.join(' / ')} мин; отсчёт ${hm(f('count'))}, бой ${hm(f('strike'))}; искры ${S.ord.map(i => S.P[i].score).join(' ')}; номинаций ${S.titles.noms.length}; вид ≤ ${vsize} Б`);
  if (!demo) assert.equal(f('strike') - mid < 1000 && f('strike') >= mid, true, 'бой не в полночь');
  return { E, log, inPh, f, mid };
}
const T = {
  base() { evening({ name: '8 игроков, 3 пары', n: 8, pairs: 3 }); evening({ name: '3 игрока, пара', n: 3, pairs: 1 }); evening({ name: '7 игроков', n: 7, pairs: 2 }); evening({ name: '10 игроков, 5 пар', n: 10, pairs: 5 }); evening({ name: '4 игрока, 2 пары, короткие', n: 4, pairs: 2, len: 'short' }); evening({ name: 'репетиция', n: 8, demo: true, start: '2026-12-30T16:00:00' }); },
  leave() { for (const ph of ['r1.write', 'r1.vote', 'r2.clue', 'r2.guess', 'r3.write', 'r3.vote', 'r4.q', 'r4.hide', 'r4.b', 'f.lock']) for (const n of [7, 3]) evening({ name: `${n} игроков, уход в ${ph}`, n, pairs: 1, leave: { ph, id: 'p2' } }); },
  reload() { evening({ name: 'перезагрузка ТВ в каждой фазе', n: 7, pairs: 2, reload: true }); evening({ name: 'перезагрузка, 3 игрока', n: 3, reload: true }); },
  silent() { const r = evening({ name: 'все молчат', n: 8, silent: true }); assert(r.inPh['f.lock'] >= 3); },
  late() {
    const a = evening({ name: 'поздний старт 23:46', n: 8, start: '2026-12-31T23:46:00' }); assert(a.mid - a.f('count') <= 75500 && a.mid - a.f('count') > 70000, 'отсчёт не за 75 секунд');
    const b = evening({ name: 'только финал в 23:47, молчат', n: 8, rounds: [], start: '2026-12-31T23:47:00', silent: true }); const left = (b.mid - b.f('f.won')) / 60000; console.log('  финал кончился за', left.toFixed(1), 'мин до полуночи'); assert(left > 3.5, 'финал не ужался');
    evening({ name: 'только финал', n: 5, rounds: [], start: '2026-12-31T23:00:00' });
  },
  many() { for (let i = 0; i < 40; i++) { const n = 3 + i % 8; evening({ name: `случайный №${i}, ${n} чел.`, n, pairs: i % (1 + (n >> 1)), len: i % 2 ? 'short' : 'normal', rounds: [1, 2, 3, 4].filter(() => Math.random() < .8), reload: i % 5 === 0 }); } }
};
const w = process.argv.slice(2); for (const k of w.length ? w : Object.keys(T)) { console.log('— ' + k); T[k](); }
console.log('Готово');
